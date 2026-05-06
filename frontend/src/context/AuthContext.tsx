import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface User {
  id: string;
  email: string;
  name: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<string | null>;
  register: (email: string, password: string, name: string) => Promise<string | null>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem('auth_token').then(async (stored) => {
      if (stored) {
        try {
          const resp = await fetch(`${BACKEND_URL}/api/auth/me`, { headers: { Authorization: `Bearer ${stored}` } });
          if (resp.ok) {
            const data = await resp.json();
            setUser({ id: data.id, email: data.email, name: data.name || '' });
            setToken(stored);
          } else {
            await AsyncStorage.removeItem('auth_token');
          }
        } catch {
          // Token invalid or network error
        }
      }
      setLoading(false);
    });
  }, []);

  const login = async (email: string, password: string): Promise<string | null> => {
    try {
      const resp = await fetch(`${BACKEND_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await resp.json();
      if (resp.ok && data.token) {
        setToken(data.token);
        setUser(data.user);
        await AsyncStorage.setItem('auth_token', data.token);
        return null;
      }
      return data.detail || 'Login failed';
    } catch {
      return 'Network error';
    }
  };

  const register = async (email: string, password: string, name: string): Promise<string | null> => {
    try {
      const resp = await fetch(`${BACKEND_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name }),
      });
      const data = await resp.json();
      if (resp.ok && data.token) {
        setToken(data.token);
        setUser(data.user);
        await AsyncStorage.setItem('auth_token', data.token);
        return null;
      }
      return data.detail || 'Registration failed';
    } catch {
      return 'Network error';
    }
  };

  const logout = async () => {
    setUser(null);
    setToken(null);
    await AsyncStorage.removeItem('auth_token');
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
