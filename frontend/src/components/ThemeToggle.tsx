import { useEffect, useState } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import { readStorage, writeStorage } from '../lib/storage';

type Theme = 'light' | 'dark';
export const THEME_STORAGE_KEY = 'greencharge.theme';

function systemTheme(): Theme {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Starts from the saved choice or the system setting. The saved choice is applied before React loads
 * (inline script in index.html), so there's no flash of the wrong theme.
 */
export function ThemeToggle() {
  const { t } = useI18n();
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = readStorage(THEME_STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : systemTheme();
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function toggle() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    writeStorage(THEME_STORAGE_KEY, next);
  }

  const label = theme === 'dark' ? t('theme.toLight') : t('theme.toDark');
  return (
    <button type="button" className="btn btn--ghost btn--small btn--icon" onClick={toggle} aria-label={label} title={label}>
      <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span>
    </button>
  );
}
