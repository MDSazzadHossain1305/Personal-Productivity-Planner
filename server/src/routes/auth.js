import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models.js';
import { requireAuth } from '../auth.js';
import { firebaseReady, verifyFirebaseToken } from '../firebase.js';
import { GUEST_HOURS, deleteGuest, guestAllowed } from '../guest.js';

const router = Router();

const signToken = (user) =>
  jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '12h' });

// Bangladesh mobile (01XXXXXXXXX, 8801..., +8801...) or any international number in +country format
const BD_MOBILE = /^(?:\+?88)?01[3-9]\d{8}$/;
const INTERNATIONAL = /^\+[1-9]\d{7,14}$/;
export function cleanPhone(value) {
  const v = String(value || '').replace(/[\s()-]/g, '');
  if (!v) return '';
  if (BD_MOBILE.test(v)) return `+880${v.slice(-10)}`;
  if (INTERNATIONAL.test(v)) return v;
  return null; // not a real phone number
}

// POST /api/auth/firebase  { idToken, name? }
// The browser signs in with Firebase (Google, Facebook, phone code or email + password),
// then sends the Firebase ID token here. We check it and answer with our own JWT.
router.post('/firebase', async (req, res) => {
  if (!firebaseReady) {
    return res.status(503).json({ message: 'Sign-in is not set up on the server (FIREBASE_PROJECT_ID is missing)' });
  }
  const { idToken, name } = req.body;
  if (!idToken) return res.status(400).json({ message: 'Missing sign-in token' });

  let t;
  try {
    t = await verifyFirebaseToken(idToken);
  } catch {
    return res.status(401).json({ message: 'Sign-in could not be verified. Please try again.' });
  }

  const provider = t.firebase?.sign_in_provider; // 'password' | 'google.com' | 'facebook.com' | 'phone'
  const email = t.email ? t.email.toLowerCase() : undefined;
  const phone = t.phone_number || '';

  // an email + password account may only log in after the link in the verification email was opened
  if (provider === 'password' && !t.email_verified) {
    return res.status(403).json({ message: `Please verify your email first. Open the link we sent to ${email}.`, code: 'email-not-verified' });
  }
  if (!email && !phone) return res.status(400).json({ message: 'This account has no email address or phone number' });

  // 1. the same Firebase account signed in before
  let user = await User.findOne({ firebaseUid: t.uid });

  // 2. an existing Kaajkormo account with the same, verified email: link it, so its data is kept
  if (!user && email && t.email_verified) {
    user = await User.findOne({ email });
    if (user) user.firebaseUid = t.uid;
  }

  // 3. a new account
  if (!user) {
    if (email && (await User.exists({ email }))) {
      return res.status(409).json({ message: 'An account with this email already exists. Log in with the method you used before.' });
    }
    const fallback = email ? email.split('@')[0] : 'Kaajkormo user';
    user = new User({
      firebaseUid: t.uid,
      name: String(name || t.name || fallback).trim().slice(0, 80) || fallback,
      email,
    });
  }

  if (email && t.email_verified) user.emailVerified = true;
  if (phone) {
    user.phone = phone;
    user.phoneVerified = true;
  }
  if (provider && !user.authProviders.includes(provider)) user.authProviders.push(provider);
  await user.save();

  res.json({ token: signToken(user), user });
});

// POST /api/auth/guest -> a temporary account to try the planner without signing up.
// Nothing about the visitor is stored; the account and everything in it is deleted at logout
// (or after GUEST_HOURS if the tab is simply closed).
router.post('/guest', async (req, res) => {
  const ip = String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim();
  if (!guestAllowed(ip)) {
    return res.status(429).json({ message: 'Too many guest sessions from this network. Please try again later.' });
  }
  const user = await User.create({
    name: 'Guest',
    isGuest: true,
    guestExpiresAt: new Date(Date.now() + GUEST_HOURS * 60 * 60 * 1000),
    authProviders: ['guest'],
  });
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: `${GUEST_HOURS}h` });
  res.status(201).json({ token, user });
});

// Everything below needs a valid token
router.use(requireAuth);

// POST /api/auth/logout (the client deletes its token and signs out of Firebase).
// A guest's account and all of its records are deleted here.
router.post('/logout', async (req, res) => {
  if (req.user.isGuest) {
    await deleteGuest(req.user._id);
    return res.json({ message: 'Logged out. Your guest data has been deleted.', deleted: true });
  }
  res.json({ message: 'Logged out' });
});

// GET /api/auth/me -> account information
router.get('/me', (req, res) => res.json({ user: req.user }));

// a profile picture: a JPEG, PNG or WebP data URL of at most about 300 KB (the browser makes it 256 x 256)
const AVATAR = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const AVATAR_MAX = 400_000;

// PUT /api/auth/profile -> update name, phone, bio, picture (avatar: '' takes the picture away)
router.put('/profile', async (req, res) => {
  const { name, phone, bio, avatar } = req.body;
  if (name !== undefined && !name.trim()) return res.status(400).json({ message: 'Name cannot be empty' });
  if (name !== undefined) req.user.name = name.trim();

  if (phone !== undefined && phone !== req.user.phone) {
    // a number confirmed with an SMS code is the login of the account and cannot be typed over
    if (req.user.phoneVerified) {
      return res.status(400).json({ message: 'Your phone number was verified by SMS and cannot be changed here' });
    }
    const clean = cleanPhone(phone);
    if (clean === null) {
      return res.status(400).json({ message: 'Enter a real phone number, for example 01712345678 or +8801712345678' });
    }
    req.user.phone = clean;
  }

  if (bio !== undefined) req.user.bio = bio;
  if (avatar !== undefined) {
    if (avatar !== '' && (typeof avatar !== 'string' || avatar.length > AVATAR_MAX || !AVATAR.test(avatar))) {
      return res.status(400).json({ message: 'That picture could not be used. Choose a JPEG, PNG or WebP image.' });
    }
    req.user.avatar = avatar;
  }
  await req.user.save();
  res.json({ user: req.user });
});

export default router;
