import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { setToken } from '../api/client.js';

const AuthContext = createContext(null);

const USER_KEY = 'sweety.user';

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Holds the logged-in user in memory and in localStorage.
 * The token itself lives in api/client.js (same key) so request() can attach it.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);

  /** Call after a successful signup or login: { token, user }. */
  const signIn = useCallback(({ token, user: nextUser }) => {
    setToken(token);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const signOut = useCallback(() => {
    setToken(null);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, isAuthenticated: Boolean(user), signIn, signOut }),
    [user, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return context;
}
