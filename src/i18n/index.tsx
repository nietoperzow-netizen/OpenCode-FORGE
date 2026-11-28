import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  PL_TRANSLATIONS,
  type TranslationDictionary,
  type TranslationKey,
} from './locales/pl';
import type {
  LocalePreference,
  RegisteredLocale,
  TranslationParams,
} from './types';

export const LOCALE_STORAGE_KEY = 'kuznia_opencode_locale_v1';

export const REGISTERED_LOCALES: readonly RegisteredLocale[] = ['pl'] as const;

const DICTIONARIES: Record<RegisteredLocale, TranslationDictionary> = {
  pl: PL_TRANSLATIONS,
};

export function isRegisteredLocale(code: string): code is RegisteredLocale {
  return (REGISTERED_LOCALES as readonly string[]).includes(code);
}

export function normalizeLocalePreference(raw: unknown): LocalePreference {
  if (typeof raw !== 'string') return 'auto';
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned || cleaned === 'auto') return 'auto';
  if (/^[a-z]{2}(-[a-z0-9]{2,4})?$/.test(cleaned)) {
    return cleaned;
  }
  return 'auto';
}

export function detectBrowserLocale(): RegisteredLocale {
  if (typeof navigator === 'undefined') return 'pl';
  const candidates =
    Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language];

  for (const rawLang of candidates) {
    if (typeof rawLang !== 'string') continue;
    const base = rawLang.trim().toLowerCase().split(/[-_]/)[0];
    if (base && isRegisteredLocale(base)) {
      return base;
    }
  }
  return 'pl';
}

export function resolveEffectiveLocale(preference: LocalePreference): RegisteredLocale {
  if (preference === 'auto') {
    return detectBrowserLocale();
  }
  const base = preference.trim().toLowerCase().split(/[-_]/)[0];
  if (base && isRegisteredLocale(base)) {
    return base;
  }
  return detectBrowserLocale();
}

function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (full, key: string) => {
    if (Object.prototype.hasOwnProperty.call(params, key)) {
      return String(params[key]);
    }
    return full;
  });
}

export interface I18nContextValue {
  localePreference: LocalePreference;
  resolvedLocale: RegisteredLocale;
  browserLocale: RegisteredLocale;
  registeredLocales: readonly RegisteredLocale[];
  setLocalePreference: (next: LocalePreference) => void;
  t: (key: TranslationKey, params?: TranslationParams) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [localePreference, setLocalePreferenceState] = useState<LocalePreference>(() => {
    try {
      const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
      return normalizeLocalePreference(saved);
    } catch {
      return 'auto';
    }
  });

  const browserLocale = useMemo(() => detectBrowserLocale(), []);
  const resolvedLocale = useMemo(
    () => resolveEffectiveLocale(localePreference),
    [localePreference]
  );

  useEffect(() => {
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, localePreference);
    } catch {
      // ignore storage write error
    }
  }, [localePreference]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = resolvedLocale;
    }
  }, [resolvedLocale]);

  const setLocalePreference = useCallback((next: LocalePreference) => {
    setLocalePreferenceState(normalizeLocalePreference(next));
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: TranslationParams): string => {
      const dict = DICTIONARIES[resolvedLocale] ?? PL_TRANSLATIONS;
      const template = dict[key] ?? PL_TRANSLATIONS[key] ?? key;
      return interpolate(template, params);
    },
    [resolvedLocale]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      localePreference,
      resolvedLocale,
      browserLocale,
      registeredLocales: REGISTERED_LOCALES,
      setLocalePreference,
      t,
    }),
    [localePreference, resolvedLocale, browserLocale, setLocalePreference, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
