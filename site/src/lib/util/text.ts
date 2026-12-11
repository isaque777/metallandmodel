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

/** Display text and `tel:` link of a phone number. */
export interface SitePhone {
  display: string;
  href: string;
}

/**
 * Formats a phone stored in E.164 (`+15145551234`, Dashboard > Tenant > Contacts) for display:
 * NANP `+1 514-555-1234`, Brazil `+55 31 91234-5678`, France `+33 1 23 45 67 89`, others `+CC 123 456 789`.
 * Numbers without `+` are prefixed with the country calling code of `country` when known (CA/US/BR/FR/PT).
 * Returns null for an empty value; a value that is not a phone number is shown as typed.
 */
export function formatPhone(phone: string | null | undefined, country?: string | null): SitePhone | null {
  const raw = (phone || '').trim();
  if (!raw) {
    return null;
  }
  let digits = raw.replace(/[^\d]/g, '');
  if (!digits) {
    return null;
  }
  if (!raw.startsWith('+')) {
    if (raw.startsWith('00')) {
      digits = digits.slice(2);
    } else {
      const prefix = COUNTRY_CALLING_CODES[(country || '').trim().toUpperCase()];
      if (!prefix) {
        return { display: raw, href: `tel:${digits}` };
      }
      digits = (prefix === '1' && digits.length === 11 && digits.startsWith('1') ? '' : prefix) + digits.replace(/^0+/, '');
    }
  }
  return { display: groupDigits(digits), href: `tel:+${digits}` };
}

const COUNTRY_CALLING_CODES: Record<string, string> = { CA: '1', US: '1', BR: '55', FR: '33', PT: '351' };

function groupDigits(digits: string): string {
  if (digits.startsWith('1') && digits.length === 11) {
    return `+1 ${digits.slice(1, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    const area = digits.slice(2, 4);
    const local = digits.slice(4);
    const split = local.length - 4;
    return `+55 ${area} ${local.slice(0, split)}-${local.slice(split)}`;
  }
  if (digits.startsWith('33') && digits.length === 11) {
    const local = digits.slice(2);
    return `+33 ${local.charAt(0)} ${local.slice(1).replace(/(\d{2})(?=\d)/g, '$1 ')}`;
  }
  const codeLength = digits.length > 11 ? 3 : 2;
  const code = digits.slice(0, codeLength);
  const rest = digits.slice(codeLength).replace(/(\d{3})(?=\d{3,})/g, '$1 ');
  return `+${code} ${rest}`;
}
