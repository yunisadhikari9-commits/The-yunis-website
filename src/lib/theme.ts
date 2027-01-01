import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';

export function useTheme(defaultTheme: ThemeMode = 'light') {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const stored = localStorage.getItem('the-yunis-theme');
      if (stored === 'dark' || stored === 'light') return stored;
    } catch {
      // ignore storage errors
    }
    return document.documentElement.classList.contains('dark') ? 'dark' : defaultTheme;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('the-yunis-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return { theme, setTheme, toggleTheme };
}
