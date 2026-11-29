import { createContext, useContext, useEffect, useState } from 'react';
import { signOut } from 'firebase/auth';
import api from '../api/axios';
import { auth } from '../lib/firebase';
import { getToken, setToken, clearToken } from '../lib/session';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // on first load, if a token exists, ask the server who we are
  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  const saveSession = ({ token, user }) => {
    setToken(token);
    setUser(user);
  };

  // after Firebase has signed the user in (Google, Facebook, phone code or verified email),
  // send its ID token to our server, which answers with the Kaajkormo token and the user
  const loginWithFirebase = async (firebaseUser, name) => {
    const idToken = await firebaseUser.getIdToken(true);
    const { data } = await api.post('/auth/firebase', { idToken, name });
    saveSession(data);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      /* token may already be invalid, ignore */
    }
    try {
      if (auth) await signOut(auth);
    } catch {
      /* ignore */
    }
    clearToken();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginWithFirebase, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
