import { SiteLinkGroup } from '../config';
import { socialIconFor } from './text';

/** Group of site links from `GET /public/site/{code}/links` (Dashboard > Tenant > Links). */
export interface SiteApiLinkGroup {
  typeCode: string;
  title: string;
  icon?: string | null;
  /** true for the Merch page (SHOP_PHYSICAL, SHOP_DIGITAL, DONATE...), false for the Links page. */
  shop: boolean;
  links: Array<{ id?: number; label: string; url: string; icon?: string | null; networkCode?: string | null }>;
}

/** Member of a tenant band from `GET /public/site/{code}/lineup`. */
export interface SiteApiMember {
  memberId?: number;
  bandMemberId?: number;
  name: string;
  /** Instruments, comma separated, in the requested language. */
  role?: string | null;
  photoFileId?: number | null;
  bandId?: number | null;
  bandName?: string | null;
  yearBegin?: number | null;
  yearEnd?: number | null;
  current: boolean;
}

/** Turns the API link groups of one page (`shop` true = Merch page) into the page groups. */
export function toSiteLinkGroups(groups: SiteApiLinkGroup[] | null | undefined, shop: boolean): SiteLinkGroup[] {
  return (Array.isArray(groups) ? groups : [])
    .filter((group) => !!group && !!group.shop === shop)
    .map((group) => ({
      title: group.title || group.typeCode,
      links: (group.links || [])
        .filter((link) => !!link?.url)
        .map((link) => ({
          label: link.label || link.url,
          url: link.url,
          icon: link.icon || (shop ? undefined : socialIconFor(link.url, link.networkCode).icon) || undefined,
          external: true,
        })),
    }))
    .filter((group) => group.links.length);
}

/** First letters of the first two words (`Isaque Soares` => `IS`). */
export function initialsOf(name: string | null | undefined): string {
  return (name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}
