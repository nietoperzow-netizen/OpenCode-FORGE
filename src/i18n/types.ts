export type RegisteredLocale = 'pl';

export type PlannedLocale = 'pl' | 'en';

export type LocalePreference = 'auto' | PlannedLocale | (string & {});

export type TranslationParams = Record<string, string | number>;
