import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

// Firebase checks who the user is (Google, Facebook, phone SMS code or a verified email).
// To check a Firebase sign-in, the server only needs the Firebase project id:
// it downloads Google's public keys and verifies the signature of the ID token.
const projectId = process.env.FIREBASE_PROJECT_ID;

export const firebaseReady = Boolean(projectId);

if (firebaseReady && !getApps().length) {
  initializeApp({ projectId });
}

// returns the decoded token: uid, email, email_verified, phone_number, name, firebase.sign_in_provider
export const verifyFirebaseToken = (idToken) => getAuth().verifyIdToken(idToken);
