import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';

import { injectAnalytics, normalizeAnalyticsId, trackPageView } from '../util/analytics';

/**
 * Google Analytics / Tag Manager of the tenant (`Tenant.analyticsId`, Dashboard > Tenant > Configuration).
 * Started by SiteSettingsService once the tenant is loaded: browser only, one script, one page_view per navigation.
 */
@Injectable({ providedIn: 'root' })
export class SiteAnalyticsService {
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly router = inject(Router, { optional: true });
  private id: string | null = null;
  private lastPath: string | null = null;

  /** Analytics id in use, null until started. */
  get analyticsId(): string | null {
    return this.id;
  }

  /** Loads the tag of `analyticsId` (ignored when blank, invalid, already started or not in a browser). */
  start(analyticsId: string | null | undefined): void {
    const id = normalizeAnalyticsId(analyticsId);
    if (this.id || !id || !this.browser || !injectAnalytics(this.document, id)) {
      return;
    }
    this.id = id;
    const router = this.router;
    if (router?.navigated) {
      this.track(router.url);
    } else if (!router) {
      this.track(this.document.location?.pathname || '/');
    }
    router?.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.track(event.urlAfterRedirects));
  }

  private track(path: string): void {
    if (!this.id || path === this.lastPath) {
      return;
    }
    this.lastPath = path;
    trackPageView(this.document, this.id, path);
  }
}
