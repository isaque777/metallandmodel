import type { LocalizedText, SiteLanguage } from '../config';

/** First offered language matching a browser language list (`pt-BR` → `pt`). */
export function pickLanguage(
  browserLanguages: readonly (string | null | undefined)[],
  offered: readonly SiteLanguage[],
): SiteLanguage | null {
  for (const tag of browserLanguages) {
    const base = (tag || '').trim().toLowerCase().split(/[-_]/)[0] as SiteLanguage;
    if (base && offered.includes(base)) {
      return base;
    }
  }
  return null;
}

/** Replaces `{name}` placeholders; missing values become empty strings. */
export function interpolate(text: string, params?: Record<string, string | number | null | undefined>): string {
  if (!params) {
    return text;
  }
  return text.replace(/\{(\w+)\}/g, (_match, name: string) => {
    const value = params[name];
    return value === null || value === undefined ? '' : String(value);
  });
}

/**
 * Resolves a `LocalizedText` in `language`. Strings for which `translate` returns a value are treated
 * as translation keys; other strings are returned as is. Objects fall back to `en`, then `pt`, then `fr`.
 */
export function resolveLocalizedText(
  value: LocalizedText | null | undefined,
  language: SiteLanguage,
  translate?: (key: string) => string | undefined,
): string {
  if (value === null || value === undefined) {
    return '';
  }
  if (typeof value === 'string') {
    return translate?.(value) ?? value;
  }
  return value[language] || value.en || value.pt || value.fr || '';
}
