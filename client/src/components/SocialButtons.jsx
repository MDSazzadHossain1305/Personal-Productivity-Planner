import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider, facebookProvider, firebaseError } from '../lib/firebase';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path fill="#1877F2" d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07" />
      <path fill="#fff" d="M16.67 15.56l.53-3.5h-3.32V9.8c0-.96.46-1.89 1.96-1.89h1.5V4.95s-1.37-.24-2.68-.24c-2.74 0-4.54 1.68-4.54 4.7v2.66H7.08v3.49h3.04V24a12.1 12.1 0 003.76 0v-8.44h2.79z" />
    </svg>
  );
}

// "Continue with Google" and "Continue with Facebook".
// onUser(firebaseUser) is called after the pop-up sign-in worked.
export default function SocialButtons({ onUser, onError, disabled }) {
  const [busy, setBusy] = useState('');

  const signIn = async (which) => {
    onError('');
    setBusy(which);
    try {
      const result = await signInWithPopup(auth, which === 'google' ? googleProvider : facebookProvider);
      await onUser(result.user);
    } catch (err) {
      onError(firebaseError(err));
    } finally {
      setBusy('');
    }
  };

  const cls =
    'flex w-full items-center justify-center gap-3 border-2 border-paper bg-paper px-4 py-2.5 font-mono text-sm font-semibold text-night transition hover:bg-paper/85 disabled:opacity-50';

  return (
    <div className="space-y-3">
      <button type="button" className={cls} onClick={() => signIn('google')} disabled={disabled || Boolean(busy)}>
        <GoogleIcon />
        {busy === 'google' ? 'Opening Google...' : 'Continue with Google'}
      </button>
      {import.meta.env.VITE_FACEBOOK_ENABLED === 'true' && (
        <button type="button" className={cls} onClick={() => signIn('facebook')} disabled={disabled || Boolean(busy)}>
          <FacebookIcon />
          {busy === 'facebook' ? 'Opening Facebook...' : 'Continue with Facebook'}
        </button>
      )}
    </div>
  );
}

// the thin line with "or" between the sign-in choices
export function OrLine() {
  return (
    <div className="flex items-center gap-3 text-xs uppercase tracking-widest text-faint">
      <span className="h-px flex-1 bg-line" />
      or
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

// the Email / Phone switch
export function MethodTabs({ value, onChange }) {
  return (
    <div className="grid grid-cols-2 border-2 border-paper" role="tablist">
      {[
        ['email', 'Email'],
        ['phone', 'Phone number'],
      ].map(([id, label]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={value === id}
          onClick={() => onChange(id)}
          className={`py-2 font-mono text-sm ${value === id ? 'bg-paper text-night' : 'text-paper hover:bg-paper/10'}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
