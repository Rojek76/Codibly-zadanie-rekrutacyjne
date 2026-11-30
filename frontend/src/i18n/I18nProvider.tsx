import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { setFormatLocale } from '../lib/format';
import { readStorage, writeStorage } from '../lib/storage';
import { en, pl, type MessageKey, type Messages } from './messages';

export type Lang = 'en' | 'pl';

const DICTIONARIES: Record<Lang, Messages> = { en, pl };
const LOCALES: Record<Lang, string> = { en: 'en-GB', pl: 'pl-PL' };
const STORAGE_KEY = 'greencharge.lang';

type Params = Record<string, string | number>;

interface I18nContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: MessageKey, params?: Params) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function initialLang(): Lang {
  const stored = readStorage(STORAGE_KEY);
  if (stored === 'en' || stored === 'pl') {
    return stored;
  }
  return navigator.language?.toLowerCase().startsWith('pl') ? 'pl' : 'en';
}

export function translate(dictionary: Messages, key: MessageKey, params?: Params): string {
  const text = dictionary[key] ?? key;
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}

export function I18nProvider({ children, lang: forcedLang }: { children: ReactNode; lang?: Lang }) {
  const [lang, setLangState] = useState<Lang>(() => forcedLang ?? initialLang());

  // dates and numbers follow the UI language; set before children render
  setFormatLocale(LOCALES[lang]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    writeStorage(STORAGE_KEY, next);
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({ lang, setLang, t: (key, params) => translate(DICTIONARIES[lang], key, params) }),
    [lang, setLang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used inside I18nProvider');
  }
  return context;
}
