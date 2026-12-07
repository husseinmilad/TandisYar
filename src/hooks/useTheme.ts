import { useCallback, useEffect, useState } from 'react';

const THEME_STORAGE_KEY = 'salamat_hamrah_theme';

function readInitialTheme(): boolean {
  if (typeof window === 'undefined') return false;

  try {
    return (
      window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ||
      document.documentElement.classList.contains('dark')
    );
  } catch {
    return document.documentElement.classList.contains('dark');
  }
}

export function useTheme() {
  const [isDark, setIsDark] = useState<boolean>(readInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Theme still works for the current session when storage is unavailable.
    }
  }, [isDark]);

  const toggleTheme = useCallback(() => {
    setIsDark((current) => !current);
  }, []);

  return { isDark, toggleTheme };
}
