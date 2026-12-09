import { SiteLanguage } from '../config';

type Localized = Record<string, unknown> | null | undefined;

/** Picks `field` in the site language (`titleEn`, `titleFr`...) falling back to the other languages. */
export function localized(source: Localized, field: string, language: SiteLanguage): string {
  if (!source) {
    return '';
  }
  const value = (key: string): string => {
    const raw = source[key];
    return typeof raw === 'string' ? raw.trim() : '';
  };
  const base = value(field);
  const en = value(field + 'En');
  const fr = value(field + 'Fr');
  switch (language) {
    case 'fr':
      return fr || en || base;
    case 'pt':
      return base || en || fr;
    default:
      return en || base || fr;
  }
}

/** Removes HTML tags and collapses whitespace (for excerpts and meta descriptions). */
export function stripHtml(html: string | null | undefined): string {
  if (!html) {
    return '';
  }
  return html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function truncate(text: string | null | undefined, max: number): string {
  if (!text) {
    return '';
  }
  if (text.length <= max) {
    return text;
  }
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd() + '…';
}

export function isExternalUrl(url: string | null | undefined): boolean {
  return !!url && /^(https?:)?\/\//i.test(url);
}

const SOCIAL_ICONS: Array<[RegExp, string, string]> = [
  [/facebook\.com|fb\.me/i, 'fa-brands fa-facebook-f', 'Facebook'],
  [/instagram\.com/i, 'fa-brands fa-instagram', 'Instagram'],
  [/youtube\.com|youtu\.be/i, 'fa-brands fa-youtube', 'YouTube'],
  [/spotify\.com/i, 'fa-brands fa-spotify', 'Spotify'],
  [/bandcamp\.com/i, 'fa-brands fa-bandcamp', 'Bandcamp'],
  [/soundcloud\.com/i, 'fa-brands fa-soundcloud', 'SoundCloud'],
  [/deezer\.com/i, 'fa-brands fa-deezer', 'Deezer'],
  [/music\.apple\.com|itunes\.apple\.com/i, 'fa-brands fa-apple', 'Apple Music'],
  [/music\.amazon|amazon\./i, 'fa-brands fa-amazon', 'Amazon Music'],
  [/twitter\.com|x\.com/i, 'fa-brands fa-x-twitter', 'X'],
  [/tiktok\.com/i, 'fa-brands fa-tiktok', 'TikTok'],
  [/linkedin\.com/i, 'fa-brands fa-linkedin-in', 'LinkedIn'],
  [/metal-archives\.com/i, 'fa-solid fa-skull', 'Metal Archives'],
  [/paypal\./i, 'fa-brands fa-paypal', 'PayPal'],
  [/^mailto:/i, 'fa-solid fa-envelope', 'E-mail'],
];

/** Font Awesome icon + human label for a social URL (used when the link type has no icon). */
export function socialIconFor(url: string, typeCode?: string | null, icon?: string | null): { icon: string; label: string } {
  for (const [pattern, faIcon, label] of SOCIAL_ICONS) {
    if (pattern.test(url)) {
      return { icon: icon || faIcon, label };
    }
  }
  const label = typeCode ? typeCode.charAt(0) + typeCode.slice(1).toLowerCase().replace(/_/g, ' ') : 'Website';
  return { icon: icon || 'fa-solid fa-globe', label };
}

/** Reads `#rgb`/`#rrggbb` and returns `r, g, b` for use in `rgba(var(--x-rgb), .5)`. */
export function hexToRgbTriplet(hex: string): string | null {
  const match = /^#?([a-f\d]{3}|[a-f\d]{6})$/i.exec(hex.trim());
  if (!match) {
    return null;
  }
  let value = match[1];
  if (value.length === 3) {
    value = value
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const n = parseInt(value, 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}
