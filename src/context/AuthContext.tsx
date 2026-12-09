import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { User, UserRole } from '../types';
import { authService, LoginPayload, RegisterPayload } from '../services/authService';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  switchDemoRole: (role: UserRole) => Promise<User>;
  updateProfile: (updates: Partial<User>) => Promise<User | null>;
  refreshProfile: () => Promise<User | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const sessionVersion = useRef(0);

  const setSession = (account: User | null) => {
    sessionVersion.current += 1;
    setUser(account);
  };

  useEffect(() => {
    let active = true;
    const initialSession = sessionVersion.current;
    authService.getCurrentSession().then((saved) => {
      if (!active) return;
      if (sessionVersion.current === initialSession) setUser(saved);
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const login = async (payload: LoginPayload): Promise<User> => {
    const res = await authService.login(payload);
    setSession(res.user);
    return res.user;
  };

  const register = async (payload: RegisterPayload): Promise<User> => {
    const res = await authService.register(payload);
    setSession(res.user);
    return res.user;
  };

  const switchDemoRole = async (role: UserRole): Promise<User> => {
    const res = await authService.demoSignIn(role);
    setSession(res.user);
    return res.user;
  };

  const updateProfile = async (updates: Partial<User>): Promise<User | null> => {
    if (!user) return null;
    const current = sessionVersion.current;
    const updated = await authService.updateProfile(updates);
    if (sessionVersion.current !== current) return null;
    setUser(updated);
    return updated;
  };

  const refreshProfile = async (): Promise<User | null> => {
    const current = sessionVersion.current;
    const saved = await authService.getCurrentSession();
    if (sessionVersion.current !== current) return null;
    setUser(saved);
    return saved;
  };

  const logout = async (): Promise<void> => {
    await authService.logout();
    setSession(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        register,
        switchDemoRole,
        updateProfile,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
