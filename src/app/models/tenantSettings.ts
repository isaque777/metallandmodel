/**
 * Tenant public-site settings, as returned by `GET /public/tenant/{code3Digits}/settings`
 * and edited in Dashboard > Tenant > Site customization.
 */
export type TenantLayout = 'DEFAULT' | 'PORTAL' | 'MAGAZINE';

export type TenantMenuItemType = 'INTERNAL' | 'EXTERNAL' | 'DROPDOWN' | 'GROUP' | 'MEMO_TYPES';

export type TenantHomeArea = 'MAIN' | 'SIDEBAR';

/**
 * Theme colors (hex), keyed by the 10 standard tokens published as `--ml-<key>` by every Metal Land site:
 * background, surface, text, text-muted, heading, primary, on-primary, border, header-background, header-text.
 * Older keys (primary-color, text-color, card-background-color...) may still be stored and are mapped on read.
 */
export type TenantThemeColors = Record<string, string>;

export interface TenantMenuItem {
  id?: number | null;
  title: string;
  titleEn?: string | null;
  titleFr?: string | null;
  translationKey?: string | null;
  url?: string | null;
  itemType: TenantMenuItemType;
  icon?: string | null;
  targetBlank: boolean;
  active: boolean;
  children: TenantMenuItem[];
}

export interface TenantHomeSection {
  id?: number | null;
  area: TenantHomeArea;
  /**
   * Portal keys: CAROUSEL, LATEST_NEWS, POPULAR_POSTS, REVIEWS, MEMO_FEED, AD_BANNER, RADIO_PLAYER, REFLECTION,
   * FEATURED_TODAY, MATERIALS, MOST_POPULAR, SOCIAL_NETWORKS.
   * Artist/label site home (MAIN area, in order): HERO, LATEST_NEWS, RELEASES, ROSTER (labels), SOCIAL_NETWORKS.
   */
  sectionKey: string;
  title?: string | null;
  titleEn?: string | null;
  titleFr?: string | null;
  memoTypeCode?: string | null;
  maxItems?: number | null;
  active: boolean;
}

export interface TenantSocialLink {
  url: string;
  description?: string | null;
  typeCode?: string | null;
  icon?: string | null;
}

export interface TenantSettings {
  tenantId?: number | null;
  layout: TenantLayout;
  /** Logo. May contain the `{apiBaseUrl}` placeholder. */
  mainImageUrl?: string | null;
  /** Wide header picture, shown on desktop only. May contain `{apiBaseUrl}`. */
  headerImageUrl?: string | null;
  /** Main (hero) picture of the home page. May contain `{apiBaseUrl}`. */
  heroImageUrl?: string | null;
  motto?: string | null;
  mottoEn?: string | null;
  mottoFr?: string | null;
  browserTitle?: string | null;
  browserTitleEn?: string | null;
  browserTitleFr?: string | null;
  showMemoRelatedEntities?: boolean | null;
  email?: string | null;
  lightTheme?: TenantThemeColors | null;
  darkTheme?: TenantThemeColors | null;
  menu: TenantMenuItem[];
  homeSections: TenantHomeSection[];
  socialLinks?: TenantSocialLink[];
}

/** Generic page returned by the paginated public endpoints. */
export interface Pagination<T> {
  items: T[];
  countResult: number;
  pageNumber: number;
}

/** Row returned by `/public/memo/type/{code}/paginationNative`. */
export interface MemoListItem {
  id: number;
  imageId?: number | null;
  title?: string | null;
  titleEn?: string | null;
  titleFr?: string | null;
  subTitle?: string | null;
  subTitleEn?: string | null;
  subTitleFr?: string | null;
  description?: string | null;
  descriptionEn?: string | null;
  descriptionFr?: string | null;
  descriptionNonHtml?: string | null;
  date?: string | Date | null;
  dateUpdate?: string | Date | null;
  views?: number | null;
  username?: string | null;
  typeCode?: string | null;
  typeTile?: string | null;
  typeTileEn?: string | null;
  highlight?: boolean | null;
}
