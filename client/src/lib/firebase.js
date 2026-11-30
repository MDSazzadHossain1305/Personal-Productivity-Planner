import { initializeApp } from 'firebase/app';
import { getAuth, setPersistence, browserSessionPersistence, GoogleAuthProvider, FacebookAuthProvider } from 'firebase/auth';

// The values come from client/.env (and from the Environment settings on Render).
// Firebase console > Project settings > General > Your apps > Web app > SDK setup and configuration.
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firebaseReady = Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);

export const auth = firebaseReady ? getAuth(initializeApp(config)) : null;
if (auth) {
  auth.useDeviceLanguage(); // SMS and emails in the browser's language
  // Firebase forgets the sign-in when the tab is closed too, like our own token (lib/session.js)
  setPersistence(auth, browserSessionPersistence).catch(() => {});
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' }); // always let the user pick the Gmail account

export const facebookProvider = new FacebookAuthProvider();
facebookProvider.addScope('email');

// Firebase error codes in plain words. An empty string means "say nothing" (the user closed the pop-up).
const MESSAGES = {
  'auth/invalid-email': 'That email address is not valid.',
  'auth/email-already-in-use': 'This email already has an account. Log in instead.',
  'auth/weak-password': 'The password must be at least 6 characters.',
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/wrong-password': 'Wrong email or password.',
  'auth/user-not-found': 'Wrong email or password.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/popup-closed-by-user': '',
  'auth/cancelled-popup-request': '',
  'auth/popup-blocked': 'The browser blocked the sign-in window. Allow pop-ups for this site and try again.',
  'auth/account-exists-with-different-credential':
    'This email is already used with another sign-in method (for example Google). Please use that one.',
  'auth/invalid-phone-number': 'Enter a real mobile number, for example 01712345678.',
  'auth/missing-phone-number': 'Enter your mobile number.',
  'auth/invalid-verification-code': 'The code is wrong. Check the SMS and try again.',
  'auth/missing-verification-code': 'Enter the 6-digit code from the SMS.',
  'auth/code-expired': 'The code has expired. Send a new one.',
  'auth/quota-exceeded': 'The SMS limit for today has been reached. Try again later.',
  'auth/billing-not-enabled': 'Real SMS needs the Firebase Blaze plan. Use a test phone number or turn on billing.',
  'auth/captcha-check-failed': 'The security check failed. Reload the page and try again.',
  'auth/unauthorized-domain': 'This website address is not allowed in Firebase (Authentication > Settings > Authorized domains).',
  'auth/operation-not-allowed': 'This sign-in method is turned off in Firebase.',
  'auth/network-request-failed': 'No internet connection. Check your network and try again.',
};

export const firebaseError = (err) =>
  err?.code in MESSAGES ? MESSAGES[err.code] : err?.response?.data?.message || err?.message || 'Something went wrong';
