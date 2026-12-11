import { AsyncPipe, DOCUMENT, NgFor, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  HostListener,
  Inject,
  Input,
  OnDestroy,
  ViewEncapsulation,
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

import { SiteSettingsService } from '../services/site-settings.service';
import { SITE_STYLES } from '../styles/site-styles';
import { TranslatePipe } from '../pipes/i18n.pipes';
import { LanguageSwitcherComponent } from './language-switcher.component';
import { NavLinkComponent } from './nav-link.component';
import { SiteFooterComponent } from './site-footer.component';
import { SocialLinksComponent } from './social-links.component';

/**
 * Complete public-site layout: sticky top bar, mobile drawer, desktop-only header picture,
 * routed content and footer. Use it as the only element of the root component template:
 * `<ml-site-shell></ml-site-shell>`.
 */
@Component({
  selector: 'ml-site-shell',
  standalone: true,
  imports: [
    AsyncPipe,
    NgFor,
    NgIf,
    RouterLink,
    RouterOutlet,
    LanguageSwitcherComponent,
    NavLinkComponent,
    SiteFooterComponent,
    SocialLinksComponent,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styles: [SITE_STYLES],
  template: `
    <div class="ml-site ml-page" *ngIf="settings.state$ | async as state">
      <a class="ml-skip" href="#ml-content">{{ 'common.skip' | mlT }}</a>

      <header class="ml-topbar ml-header">
        <div class="ml-container ml-topbar__inner">
          <a class="ml-brand" routerLink="/home" [attr.aria-label]="state.name + ' – ' + ('common.home' | mlT)">
            <img
              *ngIf="state.logoUrl && !logoFailed; else brandName"
              [src]="state.logoUrl"
              [alt]="state.name"
              (error)="onLogoError()"
            />
            <ng-template #brandName><span class="ml-brand__name">{{ state.name }}</span></ng-template>
          </a>
          <nav class="ml-nav" [attr.aria-label]="'common.mainNav' | mlT">
            <ml-nav-link *ngFor="let item of state.navigation" [item]="item"></ml-nav-link>
          </nav>
          <ml-language-switcher></ml-language-switcher>
          <button
            type="button"
            class="ml-burger"
            [attr.aria-label]="'common.openMenu' | mlT"
            aria-controls="ml-drawer"
            [attr.aria-expanded]="drawerOpen"
            (click)="toggleDrawer(true)"
          >
            <i class="fa-solid fa-bars" aria-hidden="true"></i>
          </button>
        </div>
      </header>

      <div class="ml-banner" *ngIf="showHeaderImage && state.headerImageUrl">
        <img [src]="state.headerImageUrl" [alt]="state.name" />
      </div>

      <main id="ml-content" class="ml-main" tabindex="-1">
        <router-outlet></router-outlet>
      </main>

      <ml-site-footer></ml-site-footer>

      <div class="ml-drawer-backdrop" [class.ml-open]="drawerOpen" (click)="toggleDrawer(false)"></div>
      <aside
        id="ml-drawer"
        class="ml-drawer"
        [class.ml-open]="drawerOpen"
        [attr.aria-hidden]="!drawerOpen"
        [attr.aria-label]="'common.menu' | mlT"
      >
        <div class="ml-drawer__head">
          <span class="ml-brand__name" style="color: var(--ml-heading)">{{ state.name }}</span>
          <button type="button" class="ml-drawer__close" [attr.aria-label]="'common.closeMenu' | mlT" (click)="toggleDrawer(false)">
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </div>
        <nav [attr.aria-label]="'common.mobileNav' | mlT">
          <ml-nav-link
            *ngFor="let item of state.navigation"
            [item]="item"
            [showIcon]="true"
            (navigate)="toggleDrawer(false)"
          ></ml-nav-link>
        </nav>
        <ml-social-links [links]="state.social"></ml-social-links>
      </aside>
    </div>
  `,
})
export class SiteShellComponent implements OnDestroy {
  /** Shows the dashboard header picture above the content (always hidden on mobile). */
  @Input() showHeaderImage = true;

  drawerOpen = false;
  logoFailed = false;
  private readonly subscription: Subscription;

  constructor(
    readonly settings: SiteSettingsService,
    private readonly cdr: ChangeDetectorRef,
    router: Router,
    @Inject(DOCUMENT) private readonly document: Document,
  ) {
    this.document.body.classList.add('ml-body');
    this.settings.load();
    this.subscription = router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      this.toggleDrawer(false);
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.toggleDrawer(false);
  }

  toggleDrawer(open: boolean): void {
    if (this.drawerOpen === open) {
      return;
    }
    this.drawerOpen = open;
    this.document.body.style.overflow = open ? 'hidden' : '';
    this.cdr.markForCheck();
  }

  onLogoError(): void {
    this.logoFailed = true;
    this.cdr.markForCheck();
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}
