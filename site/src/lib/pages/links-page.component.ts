import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject, OnInit } from '@angular/core';
import { Observable, combineLatest, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';

import { SitePageComponent } from '../components/site-page.component';
import { ResolvedSiteConfig, SITE_CONFIG, SiteLinkGroup } from '../config';
import { LocalizedTextPipe, TranslatePipe } from '../pipes/i18n.pipes';
import { SidebarAdItem, SiteApiService } from '../services/site-api.service';
import { SiteI18nService } from '../services/site-i18n.service';
import { SiteSettingsService } from '../services/site-settings.service';
import { toSiteLinkGroups } from '../util/site-data';
import { isExternalUrl, socialIconFor } from '../util/text';

interface LinksView {
  groups: SiteLinkGroup[];
  ad: (SidebarAdItem & { src: string }) | null;
}

const AD_HEIGHT = 420;

/**
 * Official channels (dashboard social links) + the site links by type (Dashboard > Tenant > Links, falling back to
 * `SiteConfig.linkGroups` while the tenant has none) + a random Metal Land ad.
 */
@Component({
  selector: 'ml-links-page',
  standalone: true,
  imports: [AsyncPipe, NgFor, NgIf, SitePageComponent, LocalizedTextPipe, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ml-site-page title="nav.links" eyebrow="links.eyebrow" intro="links.intro">
      <div class="ml-links-layout" *ngIf="view$ | async as view">
        <div class="ml-link-groups">
          <section *ngFor="let group of view.groups">
            <h2 style="font-size: 22px; text-transform: uppercase">{{ group.title | mlText }}</h2>
            <ul class="ml-link-list">
              <li *ngFor="let link of group.links">
                <a [href]="link.url" [attr.target]="isExternal(link.url) ? '_blank' : null" rel="noopener noreferrer"
                  ><i [class]="link.icon || 'fa-solid fa-link'" aria-hidden="true"></i><span>{{ link.label | mlText }}</span
                  ><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i
                ></a>
              </li>
            </ul>
          </section>
          <div class="ml-empty" *ngIf="!view.groups.length"><i class="fa-solid fa-link" aria-hidden="true"></i><p>{{ 'links.empty' | mlT }}</p></div>
        </div>
        <aside class="ml-ad" *ngIf="view.ad">
          <small>{{ 'links.sponsored' | mlT }}</small>
          <a [href]="view.ad.url" target="_blank" rel="noopener sponsored"><img [src]="view.ad.src" [alt]="view.ad.name || ('links.ad' | mlT)" loading="lazy" /></a>
        </aside>
      </div>
    </ml-site-page>
  `,
})
export class LinksPageComponent implements OnInit {
  view$!: Observable<LinksView>;

  constructor(
    private readonly api: SiteApiService,
    private readonly settings: SiteSettingsService,
    private readonly i18n: SiteI18nService,
    @Inject(SITE_CONFIG) private readonly config: ResolvedSiteConfig,
  ) {}

  ngOnInit(): void {
    const ad$ = this.config.showAds
      ? this.api.getSidebarAds(AD_HEIGHT).pipe(
          map((items) => {
            const list = (Array.isArray(items) ? items : []).filter((item) => !!item?.url);
            const item = list.length ? list[Math.floor(Math.random() * list.length)] : null;
            const src = item ? (item.imageId ? this.api.fileHeight(item.imageId, AD_HEIGHT) : this.api.resolveImageUrl(item.imageUrl) || '') : '';
            return item && src ? { ...item, src } : null;
          }),
          catchError(() => of(null)),
        )
      : of(null);

    // Requested again when the visitor switches language (group titles and labels).
    const groups$ = this.i18n.language$.pipe(
      switchMap(() =>
        this.api.getSiteLinks().pipe(
          map((groups) => toSiteLinkGroups(groups, false)),
          catchError(() => of([] as SiteLinkGroup[])),
        ),
      ),
    );

    this.view$ = combineLatest([this.settings.state$, ad$, groups$]).pipe(
      map(([state, ad, dbGroups]) => {
        const official: SiteLinkGroup = {
          title: 'links.official',
          links: state.social.map((link) => ({ label: link.label, url: link.url, icon: link.icon, external: true })),
        };
        if (state.email) {
          official.links.push({ label: state.email, url: `mailto:${state.email}`, icon: 'fa-solid fa-envelope' });
        }
        const fallback = (this.config.linkGroups || []).map((group) => ({
          ...group,
          links: group.links.map((link) => ({ ...link, icon: link.icon || socialIconFor(link.url).icon })),
        }));
        const extra = dbGroups.length ? dbGroups : fallback;
        return { groups: [official, ...extra].filter((group) => group.links.length), ad };
      }),
    );
  }

  isExternal(url: string): boolean {
    return isExternalUrl(url);
  }
}
