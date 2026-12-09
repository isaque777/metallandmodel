import { DOCUMENT } from '@angular/common';
import { Inject, Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { distinctUntilChanged } from 'rxjs/operators';

import { LocalizedText, ResolvedSiteConfig, SITE_CONFIG, SiteLanguage } from '../config';
import { SITE_LOCALES, SITE_MESSAGES, SiteMessages } from '../i18n/messages';
import { interpolate, pickLanguage, resolveLocalizedText } from '../util/i18n';

/** localStorage key holding the language picked in the header switcher. */
export const SITE_LANGUAGE_STORAGE_KEY = 'ml-site-language';

/**
 * Current language of the public site and the interface translations.
 *
 * The initial language is, in order: the visitor's previous choice (localStorage), the first browser
 * language offered by the site (`navigator.languages`), then `SiteConfig.language`.
 */
@Injectable({ providedIn: 'root' })
export class SiteI18nService {
  readonly languages: readonly SiteLanguage[];
  readonly language$: Observable<SiteLanguage>;

  private readonly subject: BehaviorSubject<SiteLanguage>;
  private readonly messages: Record<SiteLanguage, SiteMessages>;
  private readonly dateFormats = new Map<string, Intl.DateTimeFormat>();

  constructor(@Inject(SITE_CONFIG) private readonly config: ResolvedSiteConfig, @Inject(DOCUMENT) private readonly document: Document) {
    this.languages = config.languages;
    this.messages = {
      en: { ...SITE_MESSAGES.en, ...(config.messages?.en || {}) },
      pt: { ...SITE_MESSAGES.pt, ...(config.messages?.pt || {}) },
      fr: { ...SITE_MESSAGES.fr, ...(config.messages?.fr || {}) },
    };
    this.subject = new BehaviorSubject<SiteLanguage>(this.initialLanguage());
    this.language$ = this.subject.pipe(distinctUntilChanged());
    this.applyDocumentLanguage(this.subject.value);
  }

  get language(): SiteLanguage {
    return this.subject.value;
  }

  /** Locale used for dates (`pt-BR`, `fr-CA`, `en-US`). */
  get locale(): string {
    return SITE_LOCALES[this.language];
  }

  setLanguage(language: SiteLanguage): void {
    if (!this.languages.includes(language) || language === this.language) {
      return;
    }
    try {
      this.document.defaultView?.localStorage?.setItem(SITE_LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Storage can be blocked (private mode, cookies disabled): the choice then lasts for the visit only.
    }
    this.applyDocumentLanguage(language);
    this.subject.next(language);
  }

  /** Translates `key`, replacing `{param}` placeholders. Unknown keys are returned as is. */
  t(key: string, params?: Record<string, string | number | null | undefined>): string {
    return interpolate(this.lookup(key) ?? key, params);
  }

  /** True when `key` is a translation key (built-in or added through `SiteConfig.messages`). */
  has(key: string): boolean {
    return this.lookup(key) !== undefined;
  }

  /** Resolves a `LocalizedText`: translation key, plain string or `{ en, pt, fr }`. */
  text(value: LocalizedText | null | undefined): string {
    return resolveLocalizedText(value, this.language, (key) => this.lookup(key));
  }

  /** Formats a date in the current language (`medium`: "Mar 12, 2025", `long`: "March 12, 2025"). */
  formatDate(value: Date | string | number | null | undefined, style: 'medium' | 'long' = 'medium'): string {
    if (value === null || value === undefined || value === '') {
      return '';
    }
    const date = value instanceof Date ? value : new Date(value);
    if (isNaN(date.getTime())) {
      return '';
    }
    const cacheKey = `${this.locale}|${style}`;
    let format = this.dateFormats.get(cacheKey);
    if (!format) {
      format = new Intl.DateTimeFormat(this.locale, { year: 'numeric', month: style === 'long' ? 'long' : 'short', day: 'numeric' });
      this.dateFormats.set(cacheKey, format);
    }
    return format.format(date);
  }

  private lookup(key: string): string | undefined {
    return this.messages[this.language][key] ?? this.messages.en[key];
  }

  private initialLanguage(): SiteLanguage {
    const view = this.document.defaultView;
    try {
      const stored = view?.localStorage?.getItem(SITE_LANGUAGE_STORAGE_KEY) as SiteLanguage | null;
      if (stored && this.languages.includes(stored)) {
        return stored;
      }
    } catch {
      // Ignore blocked storage.
    }
    const navigator = view?.navigator;
    const browser = navigator ? (navigator.languages?.length ? navigator.languages : [navigator.language]) : [];
    return pickLanguage(browser, this.languages) || this.config.language;
  }

  private applyDocumentLanguage(language: SiteLanguage): void {
    this.document.documentElement?.setAttribute('lang', SITE_LOCALES[language]);
  }
}
