import {
  DEFAULT_THEMES,
  THEME_KEYS,
  contrastRatio,
  normalizeThemeColors,
  relativeLuminance,
  resolveTheme,
  themeFromSiteDefaults,
} from '../util/theme';

describe('theme keys', () => {
  it('are the 10 standard tokens', () => {
    expect(THEME_KEYS).toEqual([
      'background',
      'surface',
      'text',
      'text-muted',
      'heading',
      'primary',
      'on-primary',
      'border',
      'header-background',
      'header-text',
    ]);
    expect(Object.keys(DEFAULT_THEMES.dark).sort()).toEqual([...THEME_KEYS].sort());
    expect(Object.keys(DEFAULT_THEMES.light).sort()).toEqual([...THEME_KEYS].sort());
  });
});

describe('normalizeThemeColors', () => {
  it('maps the 12 old artist (dark) tokens to the new keys', () => {
    const old = {
      'background-color': '#010101',
      'header-background-color': '#020202',
      'card-background-color': '#030303',
      'card-title-color': '#040404',
      'card-text-color': '#050505',
      'card-border-color': '#060606',
      'title-color': '#070707',
      'text-color': '#080808',
      'primary-color': '#090909',
      'primary-color-hover': '#0a0a0a',
      'text-color-for-labels': '#0b0b0b',
      'input-border-color': '#0c0c0c',
    };
    expect(normalizeThemeColors(old, 'dark')).toEqual({
      background: '#010101',
      'header-background': '#020202',
      surface: '#030303',
      heading: '#070707',
      text: '#080808',
      border: '#060606',
      primary: '#090909',
      'on-primary': '#0b0b0b',
    });
  });

  it('falls back through the older portal keys, per scheme', () => {
    expect(normalizeThemeColors({ offwhite: '#f9f9ff', 'soft-color': '#ffffff', black: '#222222' }, 'light')).toEqual({
      background: '#f9f9ff',
      surface: '#ffffff',
      'header-background': '#222222',
    });
    // offwhite is a light-only page color; surface-color is a dark-only surface.
    expect(normalizeThemeColors({ offwhite: '#1e1e1e', 'surface-color': '#1f1f1f' }, 'dark')).toEqual({ surface: '#1f1f1f' });
    expect(
      normalizeThemeColors(
        { 'card-title-color': '#111111', 'card-text-color': '#222222', 'background-color-for-labels': '#a13232', 'input-border-color': '#333333' },
        'dark',
      ),
    ).toEqual({ heading: '#111111', text: '#222222', primary: '#a13232', border: '#333333' });
  });

  it('prefers the new key and skips invalid values', () => {
    expect(
      normalizeThemeColors({ primary: '#ABCDEF', 'primary-color': '#000000', text: 'red', 'text-color': ' #123 ' }, 'dark'),
    ).toEqual({ primary: '#abcdef', text: '#123' });
    expect(normalizeThemeColors(null, 'dark')).toEqual({});
    expect(normalizeThemeColors({ 'header-text': '#fff', 'text-muted': 'url(x)' }, 'light')).toEqual({ 'header-text': '#fff' });
  });
});

describe('resolveTheme', () => {
  it('fills every key: tenant, then the other scheme primary, then the app defaults, then the library defaults', () => {
    const theme = resolveTheme({ text: '#eeeeee' }, { 'primary-color': '#ff0000' }, 'dark', {
      background: '#000000',
      primary: '#00ff00',
    });
    expect(theme.text).toBe('#eeeeee');
    expect(theme.primary).toBe('#ff0000');
    expect(theme.background).toBe('#000000');
    expect(theme.surface).toBe(DEFAULT_THEMES.dark.surface);
    expect(Object.keys(theme)).toHaveLength(10);
    expect(resolveTheme(null, null, 'light', { primary: '#00ff00' }).primary).toBe('#00ff00');
    expect(resolveTheme({ primary: '#123456' }, { primary: '#654321' }, 'light').primary).toBe('#123456');
  });

  it('reads the app config, deprecated names included', () => {
    expect(themeFromSiteDefaults({ accent: '#FA2B29', muted: '#999999', onAccent: '#000000' })).toEqual({
      primary: '#fa2b29',
      'text-muted': '#999999',
      'on-primary': '#000000',
    });
    expect(themeFromSiteDefaults({ primary: '#111111', accent: '#222222', headerText: '#333333', headerBackground: 'x' })).toEqual({
      primary: '#111111',
      'header-text': '#333333',
    });
    expect(themeFromSiteDefaults(undefined)).toEqual({});
  });
});

describe('contrastRatio', () => {
  it('follows WCAG 2.x', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#fff', '#fff')).toBeCloseTo(1, 5);
    expect(contrastRatio('#767676', '#ffffff')!).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#777777', '#ffffff')!).toBeLessThan(4.5);
    expect(contrastRatio('nope', '#ffffff')).toBeNull();
    expect(relativeLuminance('#000')).toBe(0);
  });

  it('the library defaults pass AA for text and on-primary', () => {
    for (const scheme of ['dark', 'light'] as const) {
      const t = DEFAULT_THEMES[scheme];
      expect(contrastRatio(t.text, t.background)!).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.text, t.surface)!).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t['on-primary'], t.primary)!).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t['header-text'], t['header-background'])!).toBeGreaterThanOrEqual(4.5);
    }
  });
});
