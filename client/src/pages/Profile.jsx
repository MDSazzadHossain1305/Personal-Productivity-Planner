import { useState } from 'react';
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
