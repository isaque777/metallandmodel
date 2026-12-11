import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, Inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { ResolvedSiteConfig, SITE_CONFIG } from '../config';
import { TranslatePipe } from '../pipes/i18n.pipes';
import { SiteApiService } from '../services/site-api.service';
import { SiteSettingsService, SiteState } from '../services/site-settings.service';
import { SitePhone, formatPhone } from '../util/text';
import { NavLinkComponent } from './nav-link.component';
import { SocialLinksComponent } from './social-links.component';

@Component({
  selector: 'ml-site-footer',
  standalone: true,
  imports: [AsyncPipe, NgFor, NgIf, RouterLink, NavLinkComponent, SocialLinksComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="ml-footer" *ngIf="settings.state$ | async as state">
      <div class="ml-container ml-footer__grid">
        <div class="ml-footer__brand">
          <img
            *ngIf="footerImage(state) as src; else footerName"
            class="ml-footer__icon"
            [src]="src"
            [alt]="state.name"
            loading="lazy"
            (error)="onImageError(src)"
          />
          <ng-template #footerName><div class="ml-footer__name">{{ state.name }}</div></ng-template>
          <p class="ml-footer__motto" *ngIf="state.motto">{{ state.motto }}</p>
          <ml-social-links [links]="state.social"></ml-social-links>
        </div>
        <div>
          <h4>{{ 'footer.explore' | mlT }}</h4>
          <ul>
            <li *ngFor="let item of state.navigation"><ml-nav-link [item]="item"></ml-nav-link></li>
          </ul>
        </div>
        <div>
          <h4>{{ 'footer.contact' | mlT }}</h4>
          <ul>
            <li *ngIf="state.email">
              <a [href]="'mailto:' + state.email"><i class="fa-solid fa-envelope" aria-hidden="true"></i>{{ state.email }}</a>
            </li>
            <li *ngIf="phone$ | async as phone">
              <a [href]="phone.href"><i class="fa-solid fa-phone" aria-hidden="true"></i>{{ phone.display }}</a>
            </li>
            <li><a routerLink="/news"><i class="fa-solid fa-newspaper" aria-hidden="true"></i>{{ 'footer.allNews' | mlT }}</a></li>
            <li *ngIf="config.rssUrl">
              <a [href]="config.rssUrl" target="_blank" rel="noopener"><i class="fa-solid fa-rss" aria-hidden="true"></i>{{ 'footer.rss' | mlT }}</a>
            </li>
          </ul>
        </div>
      </div>
      <div class="ml-footer__bottom">
        <div class="ml-container">
          <span
            >© {{ year }}
            <a *ngIf="config.copyrightUrl; else ownerText" [href]="config.copyrightUrl" target="_blank" rel="noopener">{{
              config.copyrightOwner || state.name
            }}</a>
            <ng-template #ownerText>{{ config.copyrightOwner || state.name }}</ng-template>. {{ 'footer.rights' | mlT }}</span
          >
          <span>{{ 'footer.poweredBy' | mlT }} <a [href]="poweredByUrl" target="_blank" rel="noopener">Swishy</a></span>
        </div>
      </div>
    </footer>
  `,
})
export class SiteFooterComponent {
  readonly year = new Date().getFullYear();
  readonly poweredByUrl = 'https://swishy.fi8.xyz/';
  private readonly failed = new Set<string>();
  /** Tenant phone (Dashboard > Tenant > Contacts), formatted, with its tel: link. */
  readonly phone$: Observable<SitePhone | null>;

  constructor(
    readonly settings: SiteSettingsService,
    @Inject(SITE_CONFIG) readonly config: ResolvedSiteConfig,
    private readonly cdr: ChangeDetectorRef,
    api: SiteApiService,
  ) {
    this.phone$ = api.getTenant().pipe(
      map((tenant) => formatPhone(tenant?.phoneNumber, tenant?.phoneCountry)),
      catchError(() => of(null)),
    );
  }

  /** Tenant icon, then the app footer picture, then the logo; a picture that fails to load falls back to the next one. */
  footerImage(state: SiteState): string | null {
    const candidates = [state.footerLogoUrl, this.config.footerLogoUrl, state.logoUrl, this.config.logoUrl];
    return candidates.find((url): url is string => !!url && !this.failed.has(url)) || null;
  }

  onImageError(src: string): void {
    this.failed.add(src);
    this.cdr.markForCheck();
  }
}
