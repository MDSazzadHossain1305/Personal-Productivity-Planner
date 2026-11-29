import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword, updateProfile, sendEmailVerification, signOut } from 'firebase/auth';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/AuthLayout';
import SocialButtons, { OrLine, MethodTabs } from '../components/SocialButtons';
import PhoneSignIn from '../components/PhoneSignIn';
import { auth, firebaseReady, firebaseError } from '../lib/firebase';

export default function Register() {
  const { loginWithFirebase } = useAuth();
  const navigate = useNavigate();
  const [method, setMethod] = useState('email');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState(''); // email that got the verification link
  const [busy, setBusy] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const finish = async (firebaseUser, name) => {
    await loginWithFirebase(firebaseUser, name);
    navigate('/');
  };

  // Email: Firebase creates the account and emails a link. Only someone who can open
  // that mailbox can verify it, so fake or mistyped addresses never get in.
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) return setError('Please enter your name.');
    if (form.password.length < 6) return setError('The password must be at least 6 characters.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, form.email.trim(), form.password);
      await updateProfile(cred.user, { displayName: form.name.trim() });
      await sendEmailVerification(cred.user, { url: `${window.location.origin}/login` });
      await signOut(auth); // no access until the email is verified
      setSentTo(cred.user.email);
    } catch (err) {
      setError(firebaseError(err));
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <AuthLayout title="Check your email" subtitle="One more step to finish your account.">
        <div className="space-y-4">
          <p className="alert-ok">We sent a verification link to {sentTo}.</p>
          <p className="text-sm text-muted">
            Open the email and click the link. Then come back and log in with your email and password.
            If you cannot find it, look in the Spam or Promotions folder.
          </p>
          <Link to="/login" className="btn-primary block w-full py-2.5 text-center">Go to log in</Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Create your account" subtitle="Start planning with Kaajkormo. It takes 30 seconds.">
      <div className="space-y-5">
        {!firebaseReady && (
          <p className="alert-error">Sign-up is not set up yet: add the VITE_FIREBASE_ values to client/.env and restart.</p>
        )}
        {error && <p className="alert-error">{error}</p>}

        <SocialButtons onUser={(u) => finish(u)} onError={setError} disabled={!firebaseReady} />
        <OrLine />
        <MethodTabs value={method} onChange={(m) => { setMethod(m); setError(''); }} />

        <div>
          <label className="label" htmlFor="name">Full name</label>
          <input id="name" className="input" name="name" autoComplete="name"
            value={form.name} onChange={handleChange} required />
        </div>

        {method === 'email' ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" className="input" type="email" name="email" autoComplete="email"
                value={form.email} onChange={handleChange} required />
            </div>
            <div>
              <label className="label" htmlFor="password">Password (min 6 characters)</label>
              <input id="password" className="input" type="password" name="password" autoComplete="new-password"
                value={form.password} onChange={handleChange} required />
            </div>
            <div>
              <label className="label" htmlFor="confirm">Confirm password</label>
              <input id="confirm" className="input" type="password" name="confirm" autoComplete="new-password"
                value={form.confirm} onChange={handleChange} required />
            </div>
            <button className="btn-primary w-full py-2.5" disabled={busy || !firebaseReady}>
              {busy ? 'Creating account...' : 'Create account'}
            </button>
          </form>
        ) : (
          <PhoneSignIn
            disabled={!firebaseReady}
            buttonText="Send verification code"
            beforeSend={() => {
              if (form.name.trim()) return true;
              setError('Please enter your name first.');
              return false;
            }}
            onSignedIn={(u) => finish(u, form.name.trim())}
          />
        )}

        <p className="text-center text-sm text-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brass hover:underline">Log in</Link>
        </p>
      </div>
    </AuthLayout>
  );
}
