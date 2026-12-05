import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getError } from '../api/axios';

// "Continue as guest": a temporary account that is deleted, with everything in it, at logout
export default function GuestButton({ className = 'btn-ghost w-full', children = 'Continue as guest', onError }) {
  const { loginAsGuest } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const start = async () => {
    setBusy(true);
    try {
      await loginAsGuest();
      navigate('/');
    } catch (err) {
      if (onError) onError(getError(err));
      else window.alert(getError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button type="button" className={className} onClick={start} disabled={busy}>
      {busy ? 'Opening the planner...' : children}
    </button>
  );
}
