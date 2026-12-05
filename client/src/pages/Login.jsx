import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signOut } from 'firebase/auth';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/AuthLayout';
import SocialButtons, { OrLine, MethodTabs } from '../components/SocialButtons';
import PhoneSignIn from '../components/PhoneSignIn';
import GuestButton from '../components/GuestButton';
import { auth, firebaseReady, firebaseError } from '../lib/firebase';

// where the links in Firebase emails send the user back to
const backToLogin = () => ({ url: `${window.location.origin}/login` });

export default function Login() {
  const { loginWithFirebase } = useAuth();
  const navigate = useNavigate();
  const [method, setMethod] = useState('email');
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [unverified, setUnverified] = useState(null); // Firebase user whose email is not verified yet
  const [busy, setBusy] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Firebase said who the user is: get the Kaajkormo session and open the app
  const finish = async (firebaseUser) => {
    await loginWithFirebase(firebaseUser);
    navigate('/');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setUnverified(null);
    setBusy(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, form.email.trim(), form.password);
      if (!cred.user.emailVerified) {
        setUnverified(cred.user);
        setError(`Your email is not verified yet. Open the link we sent to ${cred.user.email}, then log in again.`);
        return;
      }
      await finish(cred.user);
    } catch (err) {
      setError(firebaseError(err));
    } finally {
      setBusy(false);
    }
  };

  const resendLink = async () => {
    try {
      await sendEmailVerification(unverified, backToLogin());
      setInfo(`A new verification link was sent to ${unverified.email}. Check the inbox and the spam folder.`);
      setError('');
    } catch (err) {
      setError(firebaseError(err));
    } finally {
      await signOut(auth);
      setUnverified(null);
    }
  };

  const forgotPassword = async () => {
    setError('');
    setInfo('');
    const email = form.email.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Type your email above first, then click "Forgot password?".');
    try {
      await sendPasswordResetEmail(auth, email, backToLogin());
    } catch (err) {
      if (err.code !== 'auth/user-not-found') return setError(firebaseError(err));
    }
    // the same answer either way, so nobody can find out which emails have an account
    return setInfo(`If ${email} has a Kaajkormo account, a link to choose a new password is on its way.`);
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to continue to Kaajkormo.">
      <div className="space-y-5">
        {!firebaseReady && (
          <p className="alert-error">Sign-in is not set up yet: add the VITE_FIREBASE_ values to client/.env and restart.</p>
        )}
        {error && <p className="alert-error">{error}</p>}
        {info && <p className="alert-ok">{info}</p>}
        {unverified && (
          <button type="button" className="btn-ghost w-full" onClick={resendLink}>Send the verification link again</button>
        )}

        <SocialButtons onUser={finish} onError={setError} disabled={!firebaseReady} />
        <OrLine />
        <MethodTabs value={method} onChange={(m) => { setMethod(m); setError(''); setInfo(''); }} />

        {method === 'email' ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" className="input" type="email" name="email" autoComplete="email"
                value={form.email} onChange={handleChange} required />
            </div>
            <div>
              <div className="flex items-baseline justify-between">
                <label className="label" htmlFor="password">Password</label>
                <button type="button" className="text-xs text-brass hover:underline" onClick={forgotPassword}>Forgot password?</button>
              </div>
              <input id="password" className="input" type="password" name="password" autoComplete="current-password"
                value={form.password} onChange={handleChange} required />
            </div>
            <button className="btn-primary w-full py-2.5" disabled={busy || !firebaseReady}>
              {busy ? 'Logging in...' : 'Log in'}
            </button>
          </form>
        ) : (
          <PhoneSignIn onSignedIn={finish} disabled={!firebaseReady} buttonText="Send login code" />
        )}

        <p className="text-center text-sm text-muted">
          New to Kaajkormo?{' '}
          <Link to="/register" className="font-medium text-brass hover:underline">Create an account</Link>
        </p>

        <div className="space-y-2 border-t border-line pt-5">
          <GuestButton onError={setError} />
          <p className="text-center text-xs text-muted">
            Try every feature without an account. Everything you add as a guest is deleted when you log out.
          </p>
        </div>
      </div>
    </AuthLayout>
  );
}
