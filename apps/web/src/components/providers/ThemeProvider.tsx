'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Moon, Sun } from 'lucide-react';

export type ScryTheme = 'light' | 'dark';

interface ThemeContextValue {
  theme: ScryTheme;
  isDark: boolean;
  setTheme: (next: ScryTheme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = 'scry_theme';

function applyThemeToDom(theme: ScryTheme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
    root.setAttribute('data-theme', 'dark');
  } else {
    root.classList.remove('dark');
    root.setAttribute('data-theme', 'light');
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ScryTheme>('light');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') {
        setThemeState(saved);
        applyThemeToDom(saved);
      } else {
        const current = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
        setThemeState(current);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setTheme = useCallback((next: ScryTheme) => {
    setThemeState(next);
    applyThemeToDom(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  const value = useMemo(
    () => ({ theme, isDark: theme === 'dark', setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useScryTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useScryTheme must be used inside ThemeProvider');
  }
  return ctx;
}

export function ThemeToggleButton({
  overDark = false,
  className = '',
}: {
  overDark?: boolean;
  className?: string;
}) {
  const { isDark, toggleTheme } = useScryTheme();
  const useLightIcon = isDark || overDark;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-all duration-300 cursor-pointer ${
        useLightIcon
          ? 'text-[#D6F5DD] hover:bg-white/10 hover:text-white'
          : 'text-[#182B20] hover:bg-[#F2F5F3] hover:text-[#16A34A]'
      } ${className}`}
    >
      {isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
    </button>
  );
}
