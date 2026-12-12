import React, { createContext, useContext, useMemo } from 'react';
import type { ResolvedLanguage } from './types';

interface I18nContextValue {
  lang: ResolvedLanguage;
  isEn: boolean;
  tr: (zh: string, en: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'zh-CN',
  isEn: false,
  tr: (zh) => zh,
});

export const I18nProvider: React.FC<{
  lang: ResolvedLanguage;
  children: React.ReactNode;
}> = ({ lang, children }) => {
  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      isEn: lang === 'en-US',
      tr: (zh, en) => (lang === 'en-US' ? en : zh),
    }),
    [lang]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
