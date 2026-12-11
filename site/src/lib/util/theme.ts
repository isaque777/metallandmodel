import type { TenantThemeColors } from '@isaque777/metallandmodel';

import type { SiteThemeDefaults } from '../config';

/**
 * The 10 theme colors of every Metal Land site (artist sites, artistic, metallandfront), edited in
 * Dashboard > Tenant > Preferences > Colors and stored in `TenantSettings.lightTheme` / `darkTheme`.
 * Each key is published as the CSS variable `--ml-<key>` (plus `--ml-<key>-rgb`, an `r, g, b` triplet).
 * Hover, focus, link and footer colors are derived from them, never configured.
 */
export const THEME_KEYS = [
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
] as const;

export type ThemeKey = (typeof THEME_KEYS)[number];

export type ThemeScheme = 'dark' | 'light';

/** A complete theme: one color per key. */
export type ResolvedTheme = Record<ThemeKey, string>;

/**
 * Keys written by older dashboards, in order of preference, mapped to the new key on read
 * (same table as the dashboard and `metalland/java/src/main/resources/sql/2026-12-12-theme-colors.sql`).
 */
export const LEGACY_THEME_KEYS: Record<ThemeScheme, Partial<Record<ThemeKey, readonly string[]>>> = {
  dark: {
    background: ['background-color'],
    surface: ['card-background-color', 'surface-color', 'soft-color'],
    text: ['text-color', 'card-text-color'],
    heading: ['title-color', 'card-title-color'],
    primary: ['primary-color', 'background-color-for-labels'],
    'on-primary': ['text-color-for-labels'],
    border: ['card-border-color', 'input-border-color'],
    'header-background': ['header-background-color', 'black'],
  },
  light: {
    background: ['background-color', 'offwhite'],
    surface: ['card-background-color', 'soft-color'],
    text: ['text-color', 'card-text-color'],
    heading: ['title-color', 'card-title-color'],
    primary: ['primary-color', 'background-color-for-labels'],
    'on-primary': ['text-color-for-labels'],
    border: ['card-border-color', 'input-border-color'],
    'header-background': ['header-background-color', 'black'],
  },
};

/** Default colors of the public sites (used for every key the tenant did not set). */
export const DEFAULT_THEMES: Record<ThemeScheme, ResolvedTheme> = {
  dark: {
    background: '#0d0d0f',
    surface: '#16161a',
    text: '#c9c9d1',
    'text-muted': '#8a8a95',
    heading: '#ffffff',
    primary: '#c0392b',
    'on-primary': '#ffffff',
    border: '#2a2a31',
    'header-background': '#09090b',
    'header-text': '#ffffff',
  },
  light: {
    background: '#f6f6f8',
    surface: '#ffffff',
    text: '#3a3a40',
    'text-muted': '#6d6d78',
    heading: '#141417',
    primary: '#a13232',
    'on-primary': '#ffffff',
    border: '#e2e2e8',
    'header-background': '#141417',
    'header-text': '#ffffff',
  },
};

const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function color(value: unknown): string | null {
  return typeof value === 'string' && HEX_COLOR.test(value.trim()) ? value.trim().toLowerCase() : null;
}

/**
 * Reads a stored theme (new or old keys) and returns only the new keys that have a valid color.
 * A new key always wins over the old ones.
 */
export function normalizeThemeColors(
  theme: TenantThemeColors | null | undefined,
  scheme: ThemeScheme,
): Partial<ResolvedTheme> {
  const result: Partial<ResolvedTheme> = {};
  if (!theme || typeof theme !== 'object') {
    return result;
  }
  const legacy = LEGACY_THEME_KEYS[scheme];
  for (const key of THEME_KEYS) {
    const candidates = [key, ...(legacy[key] || [])];
    for (const candidate of candidates) {
      const value = color(theme[candidate]);
      if (value) {
        result[key] = value;
        break;
      }
    }
  }
  return result;
}

/**
 * Theme applied by a site: the tenant colors of its scheme, then the primary color of the other scheme
 * (the brand color is usually set once), then `fallback` (app defaults merged over `DEFAULT_THEMES`).
 */
export function resolveTheme(
  own: TenantThemeColors | null | undefined,
  other: TenantThemeColors | null | undefined,
  scheme: ThemeScheme,
  fallback: Partial<ResolvedTheme> = {},
): ResolvedTheme {
  const base: ResolvedTheme = { ...DEFAULT_THEMES[scheme] };
  for (const key of THEME_KEYS) {
    const value = color(fallback[key]);
    if (value) {
      base[key] = value;
    }
  }
  const mine = normalizeThemeColors(own, scheme);
  const theirs = normalizeThemeColors(other, scheme === 'dark' ? 'light' : 'dark');
  return {
    ...base,
    ...(theirs.primary ? { primary: theirs.primary } : {}),
    ...mine,
  };
}

/** `SiteConfig.theme` (camelCase, deprecated names included) as theme keys. */
export function themeFromSiteDefaults(defaults: Partial<SiteThemeDefaults> | null | undefined): Partial<ResolvedTheme> {
  const d = defaults || {};
  const entries: Array<[ThemeKey, string | undefined]> = [
    ['background', d.background],
    ['surface', d.surface],
    ['text', d.text],
    ['text-muted', d.textMuted || d.muted],
    ['heading', d.heading],
    ['primary', d.primary || d.accent],
    ['on-primary', d.onPrimary || d.onAccent],
    ['border', d.border],
    ['header-background', d.headerBackground],
    ['header-text', d.headerText],
  ];
  const result: Partial<ResolvedTheme> = {};
  for (const [key, value] of entries) {
    const valid = color(value);
    if (valid) {
      result[key] = valid;
    }
  }
  return result;
}

/** Relative luminance (WCAG 2.x) of a hex color, or null when it is not a hex color. */
export function relativeLuminance(hex: string): number | null {
  const value = color(hex);
  if (!value) {
    return null;
  }
  const full = value.length === 4 ? `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}` : value;
  const channels = [1, 3, 5].map((index) => {
    const channel = parseInt(full.slice(index, index + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

/** WCAG contrast ratio (1 to 21) of two hex colors, or null when one is not a hex color. */
export function contrastRatio(first: string, second: string): number | null {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  if (a === null || b === null) {
    return null;
  }
  const [light, dark] = a > b ? [a, b] : [b, a];
  return (light + 0.05) / (dark + 0.05);
}
