import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { refreshSessionOnce, setAccessToken, setAuthFailureHandler } from '../../lib/api';
import { loginApi, logoutApi, signupApi } from './auth.api';
import type { LoginFormValues, SignupFormValues } from './auth.schema';
import type { AuthUser } from './auth.types';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (input: LoginFormValues) => Promise<void>;
  signup: (input: SignupFormValues) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: AuthUser | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // Prevents React 18 StrictMode double-mount from rotating the refresh cookie twice.
  const bootstrappedRef = useRef(false);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setAuthFailureHandler(clearSession);
    return () => setAuthFailureHandler(null);
  }, [clearSession]);

  // Restore session silently on app mount using the httpOnly Redis-backed refresh cookie.
  useEffect(() => {
    if (bootstrappedRef.current) return;
    bootstrappedRef.current = true;

    void refreshSessionOnce()
      .then((session) => {
        if (session) {
          setAccessToken(session.accessToken);
          setUser(session.user);
        } else {
          clearSession();
        }
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [clearSession]);

  const login = useCallback(async (input: LoginFormValues) => {
    const session = await loginApi(input);
    setAccessToken(session.accessToken);
    setUser(session.user);
  }, []);

  const signup = useCallback(async (input: SignupFormValues) => {
    const session = await signupApi(input);
    setAccessToken(session.accessToken);
    setUser(session.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      signup,
      logout,
      setUser,
    }),
    [user, isLoading, login, signup, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
