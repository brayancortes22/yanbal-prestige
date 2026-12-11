import { useContext } from 'react';
import { ThemeContext, type ThemeContextValue } from '../context/themeContextCore';

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme debe usarse dentro de ThemeProvider');
  return ctx;
}
