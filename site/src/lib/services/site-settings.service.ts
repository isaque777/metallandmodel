import { DOCUMENT } from '@angular/common';
import { Inject, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { TenantMenuItem, TenantSettings } from '@isaque777/metallandmodel';
import { BehaviorSubject, Observable, forkJoin, of } from 'rxjs';
import { catchError, distinctUntilChanged, map, skip } from 'rxjs/operators';

import { ResolvedSiteConfig, SITE_CONFIG, SiteNavItem } from '../config';
import { hexToRgbTriplet, isExternalUrl, localized, socialIconFor } from '../util/text';
import { THEME_KEYS, ThemeKey, resolveTheme, themeFromSiteDefaults } from '../util/theme';
import { SiteAnalyticsService } from './site-analytics.service';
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

/**
 * Variables of the previous version, still set for one version so host-app CSS that reads them keeps working.
 * @deprecated use the `--ml-<theme key>` variables.
 */
export const LEGACY_THEME_VARIABLES: Record<string, ThemeKey> = {
  bg: 'background',
  accent: 'primary',
  'on-accent': 'on-primary',
  muted: 'text-muted',
  'header-bg': 'header-background',
  'card-heading': 'heading',
  'card-text': 'text',
  'card-border': 'border',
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
  private readonly analytics = inject(SiteAnalyticsService);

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
        // Dashboard > Tenant > Configuration > Analytics id (browser only, loaded once).
        this.analytics.start(tenant?.analyticsId);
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

  /**
   * Dashboard > Tenant > Preferences > Colors: the 10 theme keys (old keys are mapped on read, see util/theme.ts)
   * become `--ml-<key>` and `--ml-<key>-rgb` on <html>; hover/focus/link/footer colors derive from them in SITE_STYLES.
   */
  private applyTheme(settings: TenantSettings | null): void {
    const dark = this.config.colorScheme === 'dark';
    const scheme = dark ? 'dark' : 'light';
    const theme = resolveTheme(
      dark ? settings?.darkTheme : settings?.lightTheme,
      dark ? settings?.lightTheme : settings?.darkTheme,
      scheme,
      themeFromSiteDefaults(this.config.theme),
    );

    const root = this.document.documentElement;
    const set = (name: string, value: string) => {
      root.style.setProperty(`--ml-${name}`, value);
      const rgb = hexToRgbTriplet(value);
      if (rgb) {
        root.style.setProperty(`--ml-${name}-rgb`, rgb);
      }
    };
    THEME_KEYS.forEach((key) => set(key, theme[key]));
    Object.keys(LEGACY_THEME_VARIABLES).forEach((name) => set(name, theme[LEGACY_THEME_VARIABLES[name]]));
    root.style.setProperty('color-scheme', scheme);
    this.meta.updateTag({ name: 'theme-color', content: theme['header-background'] });
  }
}
