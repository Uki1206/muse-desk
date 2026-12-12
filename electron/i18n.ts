import type { LanguageMode, ResolvedLanguage } from '../src/types';

export function resolveLanguage(
  mode: LanguageMode | undefined,
  systemLocale = ''
): ResolvedLanguage {
  if (mode === 'zh-CN' || mode === 'en-US') {
    return mode;
  }
  return /^zh\b/i.test(systemLocale.trim()) ? 'zh-CN' : 'en-US';
}

export function tr(lang: ResolvedLanguage, zh: string, en: string): string {
  return lang === 'en-US' ? en : zh;
}
