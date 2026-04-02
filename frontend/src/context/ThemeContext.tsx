import React, { createContext, useContext, useState, ReactNode } from 'react';

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  accentGlow: string;
  success: string;
  warning: string;
  danger: string;
}

const DARK_BASE: Omit<ThemeColors, 'accent' | 'accentGlow'> = {
  background: '#09090B',
  surface: '#121217',
  surfaceElevated: '#1A1A22',
  border: '#272730',
  textPrimary: '#FFFFFF',
  textSecondary: '#A1A1AA',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
};

const LIGHT_BASE: Omit<ThemeColors, 'accent' | 'accentGlow'> = {
  background: '#F4F4F5',
  surface: '#FFFFFF',
  surfaceElevated: '#FAFAFA',
  border: '#E4E4E7',
  textPrimary: '#09090B',
  textSecondary: '#71717A',
  success: '#059669',
  warning: '#D97706',
  danger: '#DC2626',
};

export const ACCENT_OPTIONS = [
  { name: 'Amethyst', color: '#9D4EDD', glow: '#B072FF' },
  { name: 'Cyan', color: '#06B6D4', glow: '#22D3EE' },
  { name: 'Emerald', color: '#10B981', glow: '#34D399' },
  { name: 'Rose', color: '#F43F5E', glow: '#FB7185' },
  { name: 'Amber', color: '#F59E0B', glow: '#FBBF24' },
];

interface ThemeContextType {
  isDark: boolean;
  toggleTheme: () => void;
  colors: ThemeColors;
  accentIndex: number;
  setAccentIndex: (i: number) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [isDark, setIsDark] = useState(true);
  const [accentIndex, setAccentIndex] = useState(0);

  const accent = ACCENT_OPTIONS[accentIndex];
  const base = isDark ? DARK_BASE : LIGHT_BASE;
  const colors: ThemeColors = {
    ...base,
    accent: accent.color,
    accentGlow: accent.glow,
  };

  const toggleTheme = () => setIsDark((p) => !p);

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme, colors, accentIndex, setAccentIndex }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
