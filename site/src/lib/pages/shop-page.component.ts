import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';

import { LoadingComponent } from '../components/loading.component';
import { SitePageComponent } from '../components/site-page.component';
import { LocalizedText, ResolvedSiteConfig, SITE_CONFIG, SiteLinkGroup } from '../config';
import { LocalizedTextPipe, TranslatePipe } from '../pipes/i18n.pipes';
import { SiteApiService } from '../services/site-api.service';
import { SiteI18nService } from '../services/site-i18n.service';
import { toSiteLinkGroups } from '../util/site-data';
import { isExternalUrl } from '../util/text';

/**
 * Merch / store page: the tenant links of the shop types (Dashboard > Tenant > Links: SHOP_PHYSICAL, SHOP_DIGITAL,
 * DONATE...), falling back to `SiteConfig.shopGroups` while the tenant has none.
 */
@Component({
  selector: 'ml-shop-page',
  standalone: true,
  imports: [AsyncPipe, NgFor, NgIf, LoadingComponent, SitePageComponent, LocalizedTextPipe, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ml-site-page title="nav.shop" eyebrow="shop.eyebrow" [intro]="intro">
      <div class="ml-link-groups" *ngIf="groups$ | async as groups; else loading">
        <section *ngFor="let group of groups">
          <h2 style="font-size: 22px; text-transform: uppercase">{{ group.title | mlText }}</h2>
          <ul class="ml-link-list">
            <li *ngFor="let link of group.links">
              <a [href]="link.url" [attr.target]="isExternal(link.url) ? '_blank' : null" rel="noopener noreferrer"
                ><i [class]="link.icon || 'fa-solid fa-bag-shopping'" aria-hidden="true"></i><span>{{ link.label | mlText }}</span
                ><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i
              ></a>
            </li>
          </ul>
        </section>
        <div class="ml-empty" *ngIf="!groups.length"><i class="fa-solid fa-bag-shopping" aria-hidden="true"></i><p>{{ 'shop.empty' | mlT }}</p></div>
      </div>
      <ng-template #loading><ml-loading></ml-loading></ng-template>
    </ml-site-page>
  `,
})
export class ShopPageComponent {
  readonly groups$: Observable<SiteLinkGroup[]>;
  readonly intro: LocalizedText;

  constructor(api: SiteApiService, i18n: SiteI18nService, @Inject(SITE_CONFIG) config: ResolvedSiteConfig) {
    const fallback = (config.shopGroups || []).filter((group) => group.links?.length);
    // Requested again when the visitor switches language (group titles and labels).
    this.groups$ = i18n.language$.pipe(
      switchMap(() =>
        api.getSiteLinks().pipe(
          map((groups) => toSiteLinkGroups(groups, true)),
          catchError(() => of([] as SiteLinkGroup[])),
        ),
      ),
      map((groups) => (groups.length ? groups : fallback)),
    );
    this.intro = config.shopIntro || 'shop.intro';
  }

  isExternal(url: string): boolean {
    return isExternalUrl(url);
  }
}
