import { DOCUMENT } from '@angular/common';
import { Inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { TenantMenuItem, TenantSettings, TenantThemeColors } from '@isaque777/metallandmodel';
import { BehaviorSubject, Observable, forkJoin, of } from 'rxjs';
import { catchError, distinctUntilChanged, map, skip } from 'rxjs/operators';

import { ResolvedSiteConfig, SITE_CONFIG, SiteNavItem, SiteThemeDefaults } from '../config';
import { hexToRgbTriplet, isExternalUrl, localized, socialIconFor } from '../util/text';
import { SiteApiService, SiteTenantInfo } from './site-api.service';
import { SiteI18nService } from './site-i18n.service';

export interface SiteSocialLink {
  url: string;
  label: string;
  icon: string;
}

/** Everything the layout needs, merged from the dashboard settings and the app defaults. */
export interface SiteState {
  loaded: boolean;
  name: string;
  motto: string;
  logoUrl: string | null;
  /** Browser icon (tenant icon file, then the app fallback). */
  iconUrl: string | null;
  /** Picture shown in the footer (tenant icon file, then the app fallbacks, then the logo). */
  footerLogoUrl: string | null;
  headerImageUrl: string | null;
  heroImageUrl: string | null;
  email: string | null;
  navigation: SiteNavItem[];
  social: SiteSocialLink[];
  settings: TenantSettings | null;
}

const DARK_DEFAULTS: SiteThemeDefaults = {
  accent: '#c0392b',
  onAccent: '#ffffff',
  background: '#0d0d0f',
  surface: '#16161a',
  surfaceAlt: '#1e1e23',
  text: '#c9c9d1',
  heading: '#ffffff',
  muted: '#8a8a95',
  border: '#2a2a31',
  headerBackground: '#09090b',
};

const LIGHT_DEFAULTS: SiteThemeDefaults = {
  accent: '#a13232',
  onAccent: '#ffffff',
  background: '#f6f6f8',
  surface: '#ffffff',
  surfaceAlt: '#efeff3',
  text: '#3a3a40',
  heading: '#141417',
  muted: '#6d6d78',
  border: '#e2e2e8',
  headerBackground: '#141417',
};

/**
 * Loads the tenant settings once and applies them to the page: CSS color variables,
 * browser title, navigation, social links, logo, header/main pictures and motto.
 */
@Injectable({ providedIn: 'root' })
export class SiteSettingsService {
  private readonly stateSubject: BehaviorSubject<SiteState>;
  private requested = false;
  private settings: TenantSettings | null = null;
  private tenant: SiteTenantInfo | null = null;
  private page: { title: string | null; description?: string | null } = { title: null };

  readonly state$: Observable<SiteState>;

  constructor(
    private readonly api: SiteApiService,
    private readonly i18n: SiteI18nService,
    private readonly title: Title,
    private readonly meta: Meta,
    @Inject(DOCUMENT) private readonly document: Document,
    @Inject(SITE_CONFIG) private readonly config: ResolvedSiteConfig,
  ) {
    this.stateSubject = new BehaviorSubject<SiteState>(this.buildState(null, false));
    this.state$ = this.stateSubject.asObservable();
    this.applyTheme(null);
    // Texts (title, motto, menu labels) follow the language picked in the header.
    this.i18n.language$.pipe(skip(1)).subscribe(() => {
      this.stateSubject.next(this.buildState(this.settings, this.snapshot.loaded));
      this.applyIcon();
    });
  }

  get snapshot(): SiteState {
    return this.stateSubject.value;
  }

  select<T>(project: (state: SiteState) => T): Observable<T> {
    return this.state$.pipe(map(project), distinctUntilChanged());
  }

  /** Fetches the settings (only the first call hits the API). */
  load(): void {
    if (this.requested) {
      return;
    }
    this.requested = true;
    forkJoin({
      settings: this.api.getSettings().pipe(catchError(() => of(null))),
      tenant: this.api.getTenant().pipe(catchError(() => of(null))),
    }).subscribe(({ settings, tenant }) => {
        this.settings = settings;
        this.tenant = tenant;
        this.applyTheme(settings);
        this.stateSubject.next(this.buildState(settings, true));
        this.applyIcon();
        // Re-apply the current page title with the site name from the dashboard.
        this.setPageTitle(this.page.title, this.page.description);
      });
  }

  /** Sets `Page · Site name` (or only the site name). */
  setPageTitle(page: string | null, description?: string | null): void {
    this.page = { title: page, description };
    const name = this.snapshot.name;
    this.title.setTitle(page ? `${page} · ${name}` : name);
    const text = description || this.snapshot.motto;
    if (text) {
      this.meta.updateTag({ name: 'description', content: text.slice(0, 300) });
      this.meta.updateTag({ property: 'og:description', content: text.slice(0, 300) });
    }
    this.meta.updateTag({ property: 'og:title', content: page || name });
    this.meta.updateTag({ property: 'og:site_name', content: name });
  }

  // ------------------------------------------------------------------ state

  private buildState(settings: TenantSettings | null, loaded: boolean): SiteState {
    const lang = this.i18n.language;
    const browserTitle = settings ? localized(settings as unknown as Record<string, unknown>, 'browserTitle', lang) : '';
    const motto = settings ? localized(settings as unknown as Record<string, unknown>, 'motto', lang) : '';
    const navigation = this.menuToNavigation(settings?.menu || []);
    const logoUrl = this.api.resolveImageUrl(settings?.mainImageUrl) || this.config.logoUrl || null;
    const tenantIcon = this.api.tenantIcon(this.tenant);
    return {
      loaded,
      settings,
      name: browserTitle || this.config.siteName,
      motto: motto || this.i18n.text(this.config.motto),
      logoUrl,
      iconUrl: tenantIcon || this.config.faviconUrl || null,
      footerLogoUrl: tenantIcon || this.config.footerLogoUrl || logoUrl,
      headerImageUrl: this.api.resolveImageUrl(settings?.headerImageUrl) || this.config.headerImageUrl || null,
      heroImageUrl: this.api.resolveImageUrl(settings?.heroImageUrl) || this.config.heroImageUrl || null,
      email: settings?.email || this.config.email || null,
      navigation: navigation.length ? navigation : this.config.navigation,
      social: this.socialLinks(settings),
    };
  }

  private socialLinks(settings: TenantSettings | null): SiteSocialLink[] {
    const fromSettings = (settings?.socialLinks || [])
      .filter((link) => !!link?.url)
      .map((link) => {
        const resolved = socialIconFor(link.url, link.typeCode, link.icon);
        return { url: link.url, icon: resolved.icon, label: link.description || resolved.label };
      });
    if (fromSettings.length) {
      return fromSettings;
    }
    return (this.config.socialLinks || [])
      .filter((link) => !!link?.url)
      .map((link) => {
        const resolved = socialIconFor(link.url, null, link.icon);
        return { url: link.url, icon: resolved.icon, label: link.label || resolved.label };
      });
  }

  private menuToNavigation(items: TenantMenuItem[]): SiteNavItem[] {
    const lang = this.i18n.language;
    const result: SiteNavItem[] = [];
    for (const item of items) {
      if (!item || item.active === false) {
        continue;
      }
      if (item.itemType === 'DROPDOWN' || item.itemType === 'GROUP') {
        result.push(...this.menuToNavigation(item.children || []));
        continue;
      }
      if ((item.itemType !== 'INTERNAL' && item.itemType !== 'EXTERNAL') || !item.url) {
        continue;
      }
      const url = this.api.resolveUrl(item.url) || item.url;
      result.push({
        label: localized(item as unknown as Record<string, unknown>, 'title', lang) || item.title,
        url,
        icon: item.icon || undefined,
        external: item.itemType === 'EXTERNAL' || item.targetBlank || isExternalUrl(url),
      });
    }
    return result;
  }

  // ------------------------------------------------------------------ icon

  /** Points the browser icon (and the touch icon) at the tenant icon, or the app fallback. */
  private applyIcon(): void {
    const href = this.snapshot.iconUrl;
    if (!href) {
      return;
    }
    const head = this.document.head;
    const rels = ['icon', 'apple-touch-icon'];
    rels.forEach((rel) => {
      const links = Array.from(head.querySelectorAll<HTMLLinkElement>(`link[rel="${rel}"], link[rel="shortcut ${rel}"]`));
      if (!links.length) {
        const link = this.document.createElement('link');
        link.rel = rel;
        head.appendChild(link);
        links.push(link);
      }
      links.forEach((link) => {
        if (link.getAttribute('href') !== href) {
          link.removeAttribute('type');
          link.setAttribute('href', href);
        }
      });
    });
  }

  // ------------------------------------------------------------------ theme

  private applyTheme(settings: TenantSettings | null): void {
    const dark = this.config.colorScheme === 'dark';
    const base: SiteThemeDefaults = { ...(dark ? DARK_DEFAULTS : LIGHT_DEFAULTS), ...(this.config.theme || {}) };
    const own: TenantThemeColors = (dark ? settings?.darkTheme : settings?.lightTheme) || {};
    const other: TenantThemeColors = (dark ? settings?.lightTheme : settings?.darkTheme) || {};

    const accent = own['primary-color'] || other['primary-color'] || base.accent;
    const text = own['text-color'] || base.text;
    const heading = own['title-color'] || base.heading;
    const border = own['input-border-color'] || base.border;
    // Dashboard > Tenant > Preferences > Colors: page, header and card colors (older keys stay as fallbacks).
    const surface =
      own['card-background-color'] || (dark ? own['surface-color'] || own['soft-color'] : own['soft-color']) || base.surface;
    const colors: Record<string, string | undefined> = {
      accent,
      'accent-hover': own['primary-color-hover'] || other['primary-color-hover'] || base.accentHover || accent,
      'on-accent': own['text-color-for-labels'] || base.onAccent,
      bg: own['background-color'] || (dark ? undefined : own['offwhite']) || base.background,
      surface,
      'surface-alt': base.surfaceAlt || surface,
      text,
      heading,
      muted: base.muted,
      border,
      'header-bg': own['header-background-color'] || own['black'] || base.headerBackground || base.background,
      'card-heading': own['card-title-color'] || heading,
      'card-text': own['card-text-color'] || text,
      'card-border': own['card-border-color'] || border,
    };

    const root = this.document.documentElement;
    Object.keys(colors).forEach((key) => {
      const value = colors[key];
      if (!value) {
        return;
      }
      root.style.setProperty(`--ml-${key}`, value);
      const rgb = hexToRgbTriplet(value);
      if (rgb) {
        root.style.setProperty(`--ml-${key}-rgb`, rgb);
      }
    });
    root.style.setProperty('color-scheme', dark ? 'dark' : 'light');
    this.meta.updateTag({ name: 'theme-color', content: colors['header-bg'] || accent });
  }
}
