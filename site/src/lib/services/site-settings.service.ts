import { DOCUMENT } from '@angular/common';
import { Inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { TenantMenuItem, TenantSettings, TenantThemeColors } from '@isaque777/metallandmodel';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, distinctUntilChanged, map, skip } from 'rxjs/operators';

import { ResolvedSiteConfig, SITE_CONFIG, SiteNavItem, SiteThemeDefaults } from '../config';
import { hexToRgbTriplet, isExternalUrl, localized, socialIconFor } from '../util/text';
import { SiteApiService } from './site-api.service';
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
    this.api
      .getSettings()
      .pipe(catchError(() => of(null)))
      .subscribe((settings) => {
        this.settings = settings;
        this.applyTheme(settings);
        this.stateSubject.next(this.buildState(settings, true));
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
    return {
      loaded,
      settings,
      name: browserTitle || this.config.siteName,
      motto: motto || this.i18n.text(this.config.motto),
      logoUrl: this.api.resolveUrl(settings?.mainImageUrl) || this.config.logoUrl || null,
      headerImageUrl: this.api.resolveUrl(settings?.headerImageUrl) || this.config.headerImageUrl || null,
      heroImageUrl: this.api.resolveUrl(settings?.heroImageUrl) || this.config.heroImageUrl || null,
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

  // ------------------------------------------------------------------ theme

  private applyTheme(settings: TenantSettings | null): void {
    const dark = this.config.colorScheme === 'dark';
    const base: SiteThemeDefaults = { ...(dark ? DARK_DEFAULTS : LIGHT_DEFAULTS), ...(this.config.theme || {}) };
    const own: TenantThemeColors = (dark ? settings?.darkTheme : settings?.lightTheme) || {};
    const other: TenantThemeColors = (dark ? settings?.lightTheme : settings?.darkTheme) || {};

    const accent = own['primary-color'] || other['primary-color'] || base.accent;
    const colors: Record<string, string | undefined> = {
      accent,
      'accent-hover': own['primary-color-hover'] || other['primary-color-hover'] || base.accentHover || accent,
      'on-accent': own['text-color-for-labels'] || base.onAccent,
      bg: (dark ? own['background-color'] : own['offwhite']) || base.background,
      surface: (dark ? own['surface-color'] || own['soft-color'] : own['soft-color']) || base.surface,
      'surface-alt': base.surfaceAlt || base.surface,
      text: own['text-color'] || base.text,
      heading: own['title-color'] || base.heading,
      muted: base.muted,
      border: own['input-border-color'] || base.border,
      'header-bg': own['black'] || base.headerBackground || base.background,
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
