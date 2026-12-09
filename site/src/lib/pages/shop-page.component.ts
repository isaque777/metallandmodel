import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';

import { SitePageComponent } from '../components/site-page.component';
import { LocalizedText, ResolvedSiteConfig, SITE_CONFIG, SiteLinkGroup } from '../config';
import { LocalizedTextPipe, TranslatePipe } from '../pipes/i18n.pipes';
import { isExternalUrl } from '../util/text';

/** Merch / store page built from `SiteConfig.shopGroups`. */
@Component({
  selector: 'ml-shop-page',
  standalone: true,
  imports: [NgFor, NgIf, SitePageComponent, LocalizedTextPipe, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ml-site-page title="nav.shop" eyebrow="shop.eyebrow" [intro]="intro">
      <div class="ml-link-groups">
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
    </ml-site-page>
  `,
})
export class ShopPageComponent {
  readonly groups: SiteLinkGroup[];
  readonly intro: LocalizedText;

  constructor(@Inject(SITE_CONFIG) config: ResolvedSiteConfig) {
    this.groups = (config.shopGroups || []).filter((group) => group.links?.length);
    this.intro = config.shopIntro || 'shop.intro';
  }

  isExternal(url: string): boolean {
    return isExternalUrl(url);
  }
}
