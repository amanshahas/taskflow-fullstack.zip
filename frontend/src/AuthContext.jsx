import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from './components/Toasts.jsx';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const AuthContext = createContext(null);

/**
 * The JWT lives only in React state (memory). It is never written to
 * localStorage, so injected scripts cannot read it from persistent storage.
 * Trade-off: a full page refresh signs the user out.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null); // { token, user }
  const navigate = useNavigate();
  const { notify } = useToast();

  const logout = useCallback(
    (message) => {
      setSession(null);
      if (message) notify(message, 'error');
      navigate('/login', { replace: true });
    },
    [navigate, notify]
  );

  // Single fetch wrapper: attaches Bearer token and normalises errors.
  const request = useCallback(
    async (path, { method = 'GET', body } = {}) => {
      let res;
      try {
        res = await fetch(`${API_URL}${path}`, {
          method,
          headers: {
            'Content-Type': 'application/json',
            ...(session?.token && { Authorization: `Bearer ${session.token}` }),
          },
          body: body ? JSON.stringify(body) : undefined,
        });
      } catch {
        throw new Error('Cannot reach the server. Check your connection and try again.');
      }
      if (res.status === 204) return null;
      const data = await res.json().catch(() => ({}));
      if (res.status === 401 && session) {
        logout('Your session expired. Please sign in again.');
        throw new Error('Session expired');
      }
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      return data;
    },
    [session, logout]
  );

  const authenticate = useCallback(
    async (mode, email, password) => {
      const data = await request(`/auth/${mode}`, { method: 'POST', body: { email, password } });
      setSession({ token: data.token, user: data.user });
      navigate('/', { replace: true });
    },
    [request, navigate]
  );

  const value = useMemo(
    () => ({ user: session?.user ?? null, isAuthenticated: !!session, request, authenticate, logout }),
    [session, request, authenticate, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
