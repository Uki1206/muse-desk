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

/**
 * Extracts only the matching language section when release notes contain explicit
 * Chinese (`### 中文`) and English (`### English`) blocks, falling back to the
 * raw notes for single-language releases.
 */
export function pickLocalizedReleaseNotes(
  notes: string | undefined,
  lang: ResolvedLanguage
): string | undefined {
  if (!notes?.trim()) return undefined;

  let section: 'none' | 'zh' | 'en' = 'none';
  const zhLines: string[] = [];
  const enLines: string[] = [];

  for (const line of notes.split(/\r?\n/)) {
    if (/^(?:#{1,6}\s*)?(?:中文|简体中文|中文更新说明|Chinese)\s*[:：]?\s*$/i.test(line)) {
      section = 'zh';
      continue;
    }
    if (/^(?:#{1,6}\s*)?(?:English|English Release Notes|EN)\s*[:：]?\s*$/i.test(line)) {
      section = 'en';
      continue;
    }
    if (/^(?:\*\*|__)?Full Changelog(?:\*\*|__)?\s*[:：]/i.test(line) || /^-{3,}$/.test(line)) {
      section = 'none';
      continue;
    }

    if (section === 'zh') {
      zhLines.push(line);
    } else if (section === 'en') {
      enLines.push(line);
    }
  }

  const zhText = zhLines.join('\n').trim();
  const enText = enLines.join('\n').trim();
  if (zhText && enText) {
    return lang === 'en-US' ? enText : zhText;
  }
  return notes;
}
