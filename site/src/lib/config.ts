import { EnvironmentProviders, InjectionToken, Provider, makeEnvironmentProviders } from '@angular/core';

export type SiteKind = 'artist' | 'label';
export type SiteColorScheme = 'dark' | 'light';
export type SiteLanguage = 'en' | 'pt' | 'fr';

/** Every language the public sites are translated into. */
export const SITE_LANGUAGES: readonly SiteLanguage[] = ['en', 'pt', 'fr'];

/**
 * Text shown to visitors. Either:
 * - a translation key of the library (`'nav.news'`, see `SITE_MESSAGES`), translated automatically;
 * - a plain string, shown as is in every language;
 * - one text per language: `{ en: 'Physical', pt: 'Físico', fr: 'Physique' }` (a missing one falls back to `en`).
 */
export type LocalizedText = string | Partial<Record<SiteLanguage, string>>;

/** Navigation entry used by the header, the mobile drawer and the footer. */
export interface SiteNavItem {
  label: LocalizedText;
  /** Router path (`/bio`) or absolute URL (`https://...`). */
  url: string;
  /** Font Awesome classes, e.g. `fa-solid fa-music`. */
  icon?: string;
  external?: boolean;
}

/** Group of links shown on the Links page, below the tenant social links. */
export interface SiteLinkGroup {
  title: LocalizedText;
  links: SiteNavItem[];
}

/**
 * Colors used when the tenant has no theme configured in the dashboard (hex `#rrggbb`).
 * Same 10 tokens as the dashboard, published as `--ml-<token>` (`headerBackground` -> `--ml-header-background`).
 */
export interface SiteThemeDefaults {
  background?: string;
  surface?: string;
  text?: string;
  textMuted?: string;
  heading?: string;
  /** Brand color: buttons, links, active menu entry, focus ring. */
  primary?: string;
  /** Text on `primary`. */
  onPrimary?: string;
  border?: string;
  headerBackground?: string;
  headerText?: string;
  /** @deprecated use `primary` (kept for one version). */
  accent?: string;
  /** @deprecated derived from `primary`; ignored. */
  accentHover?: string;
  /** @deprecated use `onPrimary` (kept for one version). */
  onAccent?: string;
  /** @deprecated derived from `surface`; ignored. */
  surfaceAlt?: string;
  /** @deprecated use `textMuted` (kept for one version). */
  muted?: string;
}

export interface SiteConfig {
  /** Backend base URL, e.g. `https://api.fi8.xyz`. */
  apiBaseUrl: string;
  /** 3-letter tenant code sent in the `X-TenantCode3Digts` header (CAV, ISS, GFR...). */
  tenantCode: string;
  /** Name used until (or when) the tenant settings do not define a browser title. */
  siteName: string;
  /** `label` sites aggregate several artists (roster page, releases grouped by artist). */
  kind?: SiteKind;
  colorScheme?: SiteColorScheme;
  /**
   * Language used when the visitor has not picked one and the browser language is not offered.
   * The visitor choice (header switcher) is remembered in localStorage. Default `en`.
   */
  language?: SiteLanguage;
  /** Languages offered in the header switcher. Default `['en', 'pt', 'fr']`; a single entry hides the switcher. */
  languages?: SiteLanguage[];
  /** Overrides or adds translation keys: `{ pt: { 'nav.shop': 'Loja' } }`. */
  messages?: Partial<Record<SiteLanguage, Record<string, string>>>;
  /** Band ids whose albums feed the discography/releases pages. Empty = the tenant bands (`/public/tenant/{code}/bandIds`). */
  bandIds?: number[];
  /** Memo type used for the news feed. Default `NEWS`. */
  newsTypeCode?: string;
  /** Navigation used when the tenant has no menu configured in the dashboard. */
  navigation: SiteNavItem[];
  /** Link groups of the Links page used while the tenant has none in Dashboard > Tenant > Links. */
  linkGroups?: SiteLinkGroup[];
  /** Groups of the Merch page (`/shop`) used while the tenant has no shop link in Dashboard > Tenant > Links. */
  shopGroups?: SiteLinkGroup[];
  /** Intro text of the Merch page. */
  shopIntro?: LocalizedText;
  /** JSON file with the roster (label) or the lineup used while the tenant bands have no member (artist). Default `assets/lineup.json`. */
  lineupUrl?: string;
  /** Social links used until they are configured in Dashboard > Tenant > Site customization > Social networks. */
  socialLinks?: Array<{ url: string; label?: string; icon?: string }>;
  /** Contact e-mail used when the tenant has none. */
  email?: string;
  /** Fallback images (used when the tenant did not upload them in the dashboard). */
  logoUrl?: string;
  /** Browser icon used when the tenant has no icon/logo file (Dashboard > Tenant > Files). Default: the page's own favicon. */
  faviconUrl?: string;
  /** Footer picture used when the tenant has no icon/logo file. Default: `logoUrl`. */
  footerLogoUrl?: string;
  headerImageUrl?: string;
  heroImageUrl?: string;
  motto?: LocalizedText;
  /** Public URL used for share links of an article: `{id}` is replaced. */
  articleShareUrl?: string;
  /** Copyright line owner. Default: site name. */
  copyrightOwner?: string;
  copyrightUrl?: string;
  theme?: Partial<SiteThemeDefaults>;
  /** Show the random sidebar ad on the Links page. Default true. */
  showAds?: boolean;
  /** RSS feed link shown in the footer. */
  rssUrl?: string;
}

export type ResolvedSiteConfig = SiteConfig &
  Required<
    Pick<SiteConfig, 'kind' | 'colorScheme' | 'language' | 'languages' | 'newsTypeCode' | 'lineupUrl' | 'showAds' | 'bandIds'>
  >;

export const SITE_CONFIG = new InjectionToken<ResolvedSiteConfig>('METALLAND_SITE_CONFIG');

export function resolveSiteConfig(config: SiteConfig): ResolvedSiteConfig {
  const wanted = (config.languages || []).filter((lang) => SITE_LANGUAGES.includes(lang));
  const languages = wanted.length ? Array.from(new Set(wanted)) : [...SITE_LANGUAGES];
  const fallback: SiteLanguage = languages.includes('en') ? 'en' : languages[0];
  const language = config.language && languages.includes(config.language) ? config.language : fallback;
  return {
    kind: 'artist',
    colorScheme: 'dark',
    newsTypeCode: 'NEWS',
    lineupUrl: 'assets/lineup.json',
    showAds: true,
    bandIds: [],
    ...config,
    language,
    languages,
    apiBaseUrl: config.apiBaseUrl.replace(/\/+$/, ''),
  };
}

/**
 * Registers the public-site configuration. Use it in the `providers` of the root NgModule
 * (or `bootstrapApplication`). `HttpClient` must also be provided (HttpClientModule or provideHttpClient()).
 */
export function provideMetallandSite(config: SiteConfig): EnvironmentProviders {
  const providers: Provider[] = [{ provide: SITE_CONFIG, useValue: resolveSiteConfig(config) }];
  return makeEnvironmentProviders(providers);
}
