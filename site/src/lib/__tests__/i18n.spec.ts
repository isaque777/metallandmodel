import { SITE_MESSAGES } from '../i18n/messages';
import { interpolate, pickLanguage, resolveLocalizedText } from '../util/i18n';

describe('pickLanguage', () => {
  it('matches the first offered browser language by its base tag', () => {
    expect(pickLanguage(['pt-BR', 'en-US'], ['en', 'pt', 'fr'])).toBe('pt');
    expect(pickLanguage(['de-DE', 'fr_CA'], ['en', 'pt', 'fr'])).toBe('fr');
    expect(pickLanguage(['EN'], ['en', 'pt', 'fr'])).toBe('en');
  });

  it('ignores languages the site does not offer', () => {
    expect(pickLanguage(['fr-FR'], ['en', 'pt'])).toBeNull();
    expect(pickLanguage(['', null, undefined], ['en'])).toBeNull();
    expect(pickLanguage([], ['en'])).toBeNull();
  });
});

describe('interpolate', () => {
  it('replaces placeholders and blanks missing values', () => {
    expect(interpolate('{count} stories', { count: 3 })).toBe('3 stories');
    expect(interpolate('Share on {name}{x}', { name: 'X', x: null })).toBe('Share on X');
    expect(interpolate('No params')).toBe('No params');
  });
});

describe('resolveLocalizedText', () => {
  const translate = (key: string): string | undefined => ({ 'nav.news': 'Notícias' } as Record<string, string>)[key];

  it('translates known keys and keeps plain strings', () => {
    expect(resolveLocalizedText('nav.news', 'pt', translate)).toBe('Notícias');
    expect(resolveLocalizedText('Bandcamp', 'pt', translate)).toBe('Bandcamp');
  });

  it('picks the language from objects, falling back to en, pt then fr', () => {
    const text = { en: 'Physical', pt: 'Físico', fr: 'Physique' };
    expect(resolveLocalizedText(text, 'fr')).toBe('Physique');
    expect(resolveLocalizedText({ en: 'Only English' }, 'pt')).toBe('Only English');
    expect(resolveLocalizedText({ pt: 'Só português' }, 'fr')).toBe('Só português');
    expect(resolveLocalizedText(null, 'en')).toBe('');
  });
});

describe('SITE_MESSAGES', () => {
  const placeholders = (text: string): string[] => (text.match(/\{\w+\}/g) || []).sort();

  it('translates every English key to Portuguese and French with the same placeholders', () => {
    const englishKeys = Object.keys(SITE_MESSAGES.en).filter((key) => !key.startsWith('lang.'));
    for (const lang of ['pt', 'fr'] as const) {
      const missing = englishKeys.filter((key) => !(key in SITE_MESSAGES[lang]));
      expect({ lang, missing }).toEqual({ lang, missing: [] });
      for (const key of englishKeys) {
        expect({ key, lang, placeholders: placeholders(SITE_MESSAGES[lang][key]) }).toEqual({
          key,
          lang,
          placeholders: placeholders(SITE_MESSAGES.en[key]),
        });
      }
    }
  });

  it('has no key outside the English reference', () => {
    for (const lang of ['pt', 'fr'] as const) {
      const extra = Object.keys(SITE_MESSAGES[lang]).filter((key) => !(key in SITE_MESSAGES.en));
      expect({ lang, extra }).toEqual({ lang, extra: [] });
    }
  });
});
