import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { setOnboardingComplete } from "../services/api";
import {
  loginRequest,
  registerRequest,
  setSession,
  clearSession,
  getToken,
  getStoredUser,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true); // restoring session on launch

  // Restore session from AsyncStorage on app launch (SplashScreen shows meanwhile)
  useEffect(() => {
    let mounted = true;

    async function restoreSession() {
      try {
        const token = await getToken();
        if (token) {
          const storedUser = await getStoredUser();
          if (mounted && storedUser) setUser(storedUser);
        }
      } catch (e) {
        console.log('[v0] Failed to restore session:', e.message);
      } finally {
        // Keep splash visible briefly so it doesn't flash
        setTimeout(() => {
          if (mounted) setIsLoading(false);
        }, 1200);
      }
    }

    restoreSession();
    return () => {
      mounted = false;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await loginRequest(email, password);
    await setSession(data.token, data.user);
    await setOnboardingComplete(true);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const data = await registerRequest(name, email, password);
    await setSession(data.token, data.user);
    // Every new registered user should complete onboarding
    await setOnboardingComplete(false);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    await clearSession();
    setUser(null);
  }, []);


  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
