import { useRef, useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import api, { getError } from '../api/axios';
import { auth, firebaseError } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';

function Message({ msg }) {
  if (!msg) return null;
  return (
    <p className={`${msg.type === 'ok' ? 'alert-ok' : 'alert-error'}`}>
      {msg.text}
    </p>
  );
}

// a photo the user picked -> a 256 x 256 JPEG cut from its middle, small enough to keep with the account
async function squarePicture(file, size = 256) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('That file is not a picture this browser can open.'));
      i.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; // a see-through PNG gets a white background
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
    return canvas.toDataURL('image/jpeg', 0.86);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const PROVIDER_NAMES = { password: 'Email and password', 'google.com': 'Google', 'facebook.com': 'Facebook', phone: 'Phone (SMS code)' };

export default function Profile() {
  const { user, setUser } = useAuth();
  const [profile, setProfile] = useState({
    name: user.name || '',
    phone: user.phone || '',
    bio: user.bio || '',
  });
  const [profileMsg, setProfileMsg] = useState(null); // { type, text }
  const [pwMsg, setPwMsg] = useState(null);
  const usesPassword = user.authProviders?.includes('password');
  const [picMsg, setPicMsg] = useState(null);
  const [picBusy, setPicBusy] = useState(false);
  const fileRef = useRef(null);
  const initials = (user.name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  const savePicture = async (avatar) => {
    setPicBusy(true);
    setPicMsg(null);
    try {
      const { data } = await api.put('/auth/profile', { avatar });
      setUser(data.user);
      setPicMsg({ type: 'ok', text: avatar ? 'Profile picture saved' : 'Profile picture removed' });
    } catch (err) {
      setPicMsg({ type: 'error', text: getError(err) });
    } finally {
      setPicBusy(false);
    }
  };

  const pickPicture = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // so the same file can be picked again
    if (!file) return;
    if (!file.type.startsWith('image/')) return setPicMsg({ type: 'error', text: 'Choose a picture (JPEG, PNG, WebP, HEIC...).' });
    if (file.size > 15 * 1024 * 1024) return setPicMsg({ type: 'error', text: 'That picture is over 15 MB. Choose a smaller one.' });
    try {
      await savePicture(await squarePicture(file));
    } catch (err) {
      setPicMsg({ type: 'error', text: err.message });
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/profile', profile);
      setUser(data.user);
      setProfileMsg({ type: 'ok', text: 'Profile updated' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: getError(err) });
    }
  };

  // the password belongs to Firebase, so it is changed through a secure link sent by email
  const sendResetLink = async () => {
    setPwMsg(null);
    try {
      await sendPasswordResetEmail(auth, user.email, { url: `${window.location.origin}/login` });
      setPwMsg({ type: 'ok', text: `A link to choose a new password was sent to ${user.email}.` });
    } catch (err) {
      setPwMsg({ type: 'error', text: firebaseError(err) });
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="page-title">My profile</h1>

      <div className="card">
        <h3 className="mb-4 heading text-32">Profile picture</h3>
        <div className="flex flex-wrap items-center gap-5">
          {user.avatar ? (
            <img src={user.avatar} alt="Your profile picture" className="h-24 w-24 rounded-full object-cover ring-2 ring-brass ring-offset-4 ring-offset-[var(--color-night)]" />
          ) : (
            <span className="flex h-24 w-24 items-center justify-center rounded-full bg-brass font-mono text-3xl font-bold text-night ring-2 ring-brass/40 ring-offset-4 ring-offset-[var(--color-night)]" aria-hidden="true">{initials}</span>
          )}
          <div className="space-y-3">
            <p className="text-sm text-muted">Shown at the top right of every page. A square from the middle of the photo is used.</p>
            <div className="flex flex-wrap gap-3">
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickPicture} />
              <button type="button" className="btn-primary" disabled={picBusy} onClick={() => fileRef.current?.click()}>
                {picBusy ? 'Saving...' : user.avatar ? 'Change picture' : 'Upload a picture'}
              </button>
              {user.avatar && (
                <button type="button" className="btn-ghost" disabled={picBusy} onClick={() => savePicture('')}>Remove</button>
              )}
            </div>
            <Message msg={picMsg} />
          </div>
        </div>
      </div>

      <div className="card text-sm">
        <h3 className="mb-3 heading text-32">Account information</h3>
        <p>
          <span className="text-muted">Email:</span> {user.email || 'none (phone sign-in)'}
          {user.emailVerified && <span className="ml-2 text-xs text-sage">verified</span>}
        </p>
        <p>
          <span className="text-muted">Phone:</span> {user.phone || 'not added'}
          {user.phoneVerified && <span className="ml-2 text-xs text-sage">verified by SMS</span>}
        </p>
        <p>
          <span className="text-muted">Signs in with:</span>{' '}
          {(user.authProviders || []).map((p) => PROVIDER_NAMES[p] || p).join(', ') || 'Email and password'}
        </p>
        <p><span className="text-muted">Member since:</span> {new Date(user.createdAt).toLocaleDateString()}</p>
      </div>

      <form onSubmit={saveProfile} className="card space-y-4">
        <h3 className="heading text-32">Edit profile</h3>
        <Message msg={profileMsg} />
        <div>
          <label className="label">Name</label>
          <input className="input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required />
        </div>
        <div>
          <label className="label">Phone</label>
          <input
            className="input" type="tel" placeholder="01712345678" value={profile.phone} disabled={user.phoneVerified}
            onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
          />
          <p className="mt-1 text-xs text-faint">
            {user.phoneVerified
              ? 'This number was verified by SMS and is used to log in, so it cannot be changed here.'
              : 'A Bangladeshi mobile (01XXXXXXXXX) or an international number starting with +.'}
          </p>
        </div>
        <div>
          <label className="label">Bio</label>
          <textarea className="input" rows="3" value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} />
        </div>
        <button className="btn-primary">Save profile</button>
      </form>

      <div className="card space-y-4">
        <h3 className="heading text-32">Password</h3>
        <Message msg={pwMsg} />
        {usesPassword ? (
          <>
            <p className="text-sm text-muted">For your safety the new password is chosen on a secure page. We email you the link.</p>
            <button type="button" className="btn-primary" onClick={sendResetLink}>Email me a password change link</button>
          </>
        ) : (
          <p className="text-sm text-muted">You sign in with Google, Facebook or your phone, so this account has no password to change.</p>
        )}
      </div>
    </div>
  );
}
