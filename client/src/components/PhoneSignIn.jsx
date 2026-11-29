import { useEffect, useRef, useState } from 'react';
import { RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { auth, firebaseError } from '../lib/firebase';

// 01712345678, 8801712345678 or +8801712345678 -> +8801712345678; other countries must start with +
export function toE164(value) {
  const v = String(value || '').replace(/[\s()-]/g, '');
  if (/^(?:\+?88)?01[3-9]\d{8}$/.test(v)) return `+880${v.slice(-10)}`;
  if (/^\+[1-9]\d{7,14}$/.test(v)) return v;
  return null;
}

// Two steps: 1) type the mobile number and get an SMS code, 2) type the code.
// Firebase sends the SMS and checks the code. onSignedIn(firebaseUser) is called when the code is right.
// beforeSend() can stop step 1 (for example when the name box is still empty).
export default function PhoneSignIn({ onSignedIn, beforeSend, disabled, buttonText = 'Send code' }) {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [wait, setWait] = useState(0); // seconds until "Send again" is allowed
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const box = useRef(null); // the invisible reCAPTCHA lives here
  const verifier = useRef(null);
  const confirmation = useRef(null);

  // remove the reCAPTCHA when the page closes
  useEffect(() => () => verifier.current?.clear(), []);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const id = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const sendCode = async (e) => {
    e?.preventDefault();
    setError('');
    if (beforeSend && !beforeSend()) return;
    const number = toE164(phone);
    if (!number) return setError('Enter a real mobile number, for example 01712345678 (or +country code for other countries).');
    setBusy(true);
    try {
      // a new, invisible "I am not a robot" check for every SMS, so the button cannot be used to spam numbers
      verifier.current?.clear();
      box.current.innerHTML = '';
      const holder = document.createElement('div');
      box.current.appendChild(holder);
      verifier.current = new RecaptchaVerifier(auth, holder, { size: 'invisible' });
      confirmation.current = await signInWithPhoneNumber(auth, number, verifier.current);
      setSentTo(number);
      setCode('');
      setWait(60);
    } catch (err) {
      setError(firebaseError(err));
      verifier.current?.clear();
      verifier.current = null;
    } finally {
      setBusy(false);
    }
  };

  const checkCode = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(code.trim())) return setError('Enter the 6-digit code from the SMS.');
    setBusy(true);
    try {
      const result = await confirmation.current.confirm(code.trim());
      await onSignedIn(result.user);
    } catch (err) {
      setError(firebaseError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && <p className="alert-error">{error}</p>}

      {!sentTo ? (
        <form onSubmit={sendCode} className="space-y-4">
          <div>
            <label className="label" htmlFor="phone">Mobile number</label>
            <input
              id="phone" className="input" type="tel" inputMode="tel" autoComplete="tel" placeholder="01712345678"
              value={phone} onChange={(e) => setPhone(e.target.value)} required
            />
            <p className="mt-1 text-xs text-faint">We send a 6-digit code by SMS to prove the number is yours.</p>
          </div>
          <button className="btn-primary w-full py-2.5" disabled={busy || disabled}>
            {busy ? 'Sending...' : buttonText}
          </button>
        </form>
      ) : (
        <form onSubmit={checkCode} className="space-y-4">
          <p className="text-sm text-muted">
            Code sent to <span className="text-paper">{sentTo}</span>.{' '}
            <button type="button" className="text-brass hover:underline" onClick={() => setSentTo('')}>Change number</button>
          </p>
          <div>
            <label className="label" htmlFor="code">6-digit code</label>
            <input
              id="code" className="input tracking-[0.4em]" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} required autoFocus
            />
          </div>
          <button className="btn-primary w-full py-2.5" disabled={busy}>{busy ? 'Checking...' : 'Verify and continue'}</button>
          <button type="button" className="btn-ghost w-full" onClick={sendCode} disabled={busy || wait > 0}>
            {wait > 0 ? `Send again in ${wait}s` : 'Send the code again'}
          </button>
        </form>
      )}
      <div ref={box} />
    </div>
  );
}
