import { AsyncPipe, NgFor, NgIf, NgSwitch, NgSwitchCase, SlicePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TenantHomeSection } from '@isaque777/metallandmodel';
import { Observable, combineLatest, of } from 'rxjs';
import { catchError, distinctUntilChanged, map, shareReplay, switchMap } from 'rxjs/operators';

import { NewsCardComponent } from '../components/news-card.component';
import { ReleaseCardComponent } from '../components/release-card.component';
import { SocialLinksComponent } from '../components/social-links.component';
import { ResolvedSiteConfig, SITE_CONFIG, SiteLanguage } from '../config';
import { TranslatePipe } from '../pipes/i18n.pipes';
import { LineupEntry, LineupService } from '../services/lineup.service';
import { SiteApiService } from '../services/site-api.service';
import { NewsCard, ReleaseCard, SiteContentService } from '../services/site-content.service';
import { SiteI18nService } from '../services/site-i18n.service';
import { SiteSettingsService } from '../services/site-settings.service';
import { localized } from '../util/text';

/** Sections of the artist / label home page, in Dashboard > Tenant > Preferences > Home (area MAIN). */
export type SiteHomeSectionKey = 'HERO' | 'LATEST_NEWS' | 'RELEASES' | 'ROSTER' | 'SOCIAL_NETWORKS';

export interface SiteHomeSection {
  key: SiteHomeSectionKey;
  /** Heading from the dashboard (in the visitor language), empty = the default heading. */
  title: string;
  maxItems: number;
  memoTypeCode: string | null;
}

const SECTION_KEYS: SiteHomeSectionKey[] = ['HERO', 'LATEST_NEWS', 'RELEASES', 'ROSTER', 'SOCIAL_NETWORKS'];
const DEFAULT_MAX: Record<SiteHomeSectionKey, number> = { HERO: 1, LATEST_NEWS: 7, RELEASES: 6, ROSTER: 8, SOCIAL_NETWORKS: 1 };

/**
 * Home sections to render: the active MAIN sections of the tenant (in order) when there are some, otherwise the
 * fixed layout (hero, latest news, releases, roster for labels).
 */
export function homeSections(
  sections: TenantHomeSection[] | null | undefined,
  language: SiteLanguage,
  isLabel: boolean,
): SiteHomeSection[] {
  const configured = (Array.isArray(sections) ? sections : [])
    .filter((section) => !!section && (section.area || 'MAIN') === 'MAIN' && section.active !== false)
    .map((section) => ({ section, key: (section.sectionKey || '').toUpperCase() as SiteHomeSectionKey }))
    .filter(({ key }) => SECTION_KEYS.includes(key))
    .map(
      ({ section, key }): SiteHomeSection => ({
        key,
        title: localized(section as unknown as Record<string, unknown>, 'title', language),
        maxItems: section.maxItems && section.maxItems > 0 ? section.maxItems : DEFAULT_MAX[key],
        memoTypeCode: (section.memoTypeCode || '').trim() || null,
      }),
    );
  if (configured.length) {
    return configured;
  }
  const fixed: SiteHomeSectionKey[] = isLabel ? ['HERO', 'LATEST_NEWS', 'RELEASES', 'ROSTER'] : ['HERO', 'LATEST_NEWS', 'RELEASES'];
  return fixed.map((key) => ({ key, title: '', maxItems: DEFAULT_MAX[key], memoTypeCode: null }));
}

interface HomeSectionView extends SiteHomeSection {
  news$?: Observable<NewsCard[] | null>;
  releases$?: Observable<ReleaseCard[]>;
  people$?: Observable<LineupEntry[]>;
}

@Component({
  selector: 'ml-home-page',
  standalone: true,
  imports: [
    AsyncPipe,
    NgFor,
    NgIf,
    NgSwitch,
    NgSwitchCase,
    SlicePipe,
    RouterLink,
    NewsCardComponent,
    ReleaseCardComponent,
    SocialLinksComponent,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *ngIf="settings.state$ | async as state">
      <ng-container *ngFor="let section of sections$ | async; trackBy: trackByKey">
        <ng-container [ngSwitch]="section.key">
          <section class="ml-hero" [class.ml-hero--solo]="!state.heroImageUrl" *ngSwitchCase="'HERO'">
            <div class="ml-container ml-hero__grid">
              <div class="ml-hero__media" *ngIf="state.heroImageUrl">
                <img [src]="state.heroImageUrl" [alt]="state.name" />
              </div>
              <div>
                <span class="ml-eyebrow">{{ (isLabel ? 'home.eyebrowLabel' : 'home.eyebrowArtist') | mlT }}</span>
                <h1>{{ section.title || state.name }}</h1>
                <p class="ml-hero__motto" *ngIf="state.motto">{{ state.motto }}</p>
                <div class="ml-hero__actions">
                  <a class="ml-btn ml-btn--primary" routerLink="/disco" *ngIf="hasReleases$ | async"
                    ><i class="fa-solid fa-play" aria-hidden="true"></i>{{ (isLabel ? 'home.ourReleases' : 'home.listen') | mlT }}</a
                  >
                  <a class="ml-btn ml-btn--ghost" routerLink="/news">{{ 'home.latestNews' | mlT }}</a>
                </div>
                <ml-social-links [links]="state.social" size="lg"></ml-social-links>
              </div>
            </div>
          </section>

          <section class="ml-section" *ngSwitchCase="'LATEST_NEWS'">
            <div class="ml-container">
              <div class="ml-section__head">
                <div>
                  <span class="ml-eyebrow">{{ 'home.whatsNew' | mlT }}</span>
                  <h2>{{ section.title || ('home.latestNews' | mlT) }}</h2>
                </div>
                <a class="ml-link-more" routerLink="/news">{{ 'footer.allNews' | mlT }}<i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
              </div>
              <ng-container *ngIf="section.news$ | async as news; else newsLoading">
                <div class="ml-news-grid" *ngIf="news.length; else noNews">
                  <ml-news-card *ngFor="let card of news; let first = first" [card]="card" [featured]="first"></ml-news-card>
                </div>
              </ng-container>
              <ng-template #newsLoading>
                <div class="ml-news-grid">
                  <div class="ml-skeleton" style="height: 320px; grid-column: 1 / -1"></div>
                  <div class="ml-skeleton" style="height: 300px"></div>
                  <div class="ml-skeleton" style="height: 300px"></div>
                  <div class="ml-skeleton" style="height: 300px"></div>
                </div>
              </ng-template>
              <ng-template #noNews>
                <div class="ml-empty"><i class="fa-regular fa-newspaper" aria-hidden="true"></i><p>{{ 'home.noNews' | mlT }}</p></div>
              </ng-template>
            </div>
          </section>

          <ng-container *ngSwitchCase="'RELEASES'">
            <section class="ml-section" *ngIf="section.releases$ | async as releases">
              <div class="ml-container" *ngIf="releases.length">
                <div class="ml-section__head">
                  <div>
                    <span class="ml-eyebrow">{{ (isLabel ? 'home.catalog' : 'home.music') | mlT }}</span>
                    <h2>{{ section.title || ((isLabel ? 'home.latestReleases' : 'nav.discography') | mlT) }}</h2>
                  </div>
                  <a class="ml-link-more" routerLink="/disco"
                    >{{ (isLabel ? 'home.allReleases' : 'home.fullDiscography') | mlT }}<i class="fa-solid fa-arrow-right" aria-hidden="true"></i
                  ></a>
                </div>
                <div class="ml-release-grid">
                  <ml-release-card *ngFor="let release of releases" [release]="release" [showArtist]="isLabel"></ml-release-card>
                </div>
              </div>
            </section>
          </ng-container>

          <ng-container *ngSwitchCase="'ROSTER'">
            <section class="ml-section" *ngIf="section.people$ | async as people">
              <div class="ml-container" *ngIf="people.length">
                <div class="ml-section__head">
                  <div>
                    <span class="ml-eyebrow">{{ (isLabel ? 'home.roster' : 'lineup.eyebrow') | mlT }}</span>
                    <h2>{{ section.title || ((isLabel ? 'home.ourArtists' : 'lineup.current') | mlT) }}</h2>
                  </div>
                  <a class="ml-link-more" routerLink="/lineup"
                    >{{ (isLabel ? 'home.allArtists' : 'nav.lineup') | mlT }}<i class="fa-solid fa-arrow-right" aria-hidden="true"></i
                  ></a>
                </div>
                <div class="ml-people">
                  <a
                    class="ml-card ml-person"
                    *ngFor="let person of people | slice: 0 : section.maxItems"
                    [attr.href]="person.url"
                    [attr.target]="person.url ? '_blank' : null"
                    rel="noopener"
                    style="color: inherit"
                  >
                    <div class="ml-person__avatar">
                      <img *ngIf="person.image; else initials" [src]="person.image" [alt]="person.name" loading="lazy" />
                      <ng-template #initials>{{ person.initials }}</ng-template>
                    </div>
                    <h3>{{ person.name }}</h3>
                    <span class="ml-person__meta" *ngIf="isLabel ? person.genre : person.role">{{ isLabel ? person.genre : person.role }}</span>
                  </a>
                </div>
              </div>
            </section>
          </ng-container>

          <section class="ml-section" *ngSwitchCase="'SOCIAL_NETWORKS'">
            <div class="ml-container" *ngIf="state.social.length">
              <div class="ml-section__head">
                <div>
                  <span class="ml-eyebrow">{{ 'contact.follow' | mlT }}</span>
                  <h2>{{ section.title || ('contact.social' | mlT) }}</h2>
                </div>
              </div>
              <ml-social-links [links]="state.social" size="lg"></ml-social-links>
            </div>
          </section>
        </ng-container>
      </ng-container>
    </ng-container>
  `,
})
export class HomePageComponent implements OnInit {
  readonly isLabel: boolean;

  sections$!: Observable<HomeSectionView[]>;
  hasReleases$!: Observable<boolean>;

  constructor(
    readonly settings: SiteSettingsService,
    private readonly api: SiteApiService,
    private readonly content: SiteContentService,
    private readonly lineup: LineupService,
    private readonly i18n: SiteI18nService,
    @Inject(SITE_CONFIG) config: ResolvedSiteConfig,
  ) {
    this.isLabel = config.kind === 'label';
  }

  ngOnInit(): void {
    this.settings.setPageTitle(null);
    const bandIds$ = this.api.getBandIds();
    this.hasReleases$ = bandIds$.pipe(map((ids) => ids.length > 0));

    // Rebuilt (and the data requested again) when the sections or the visitor language change.
    this.sections$ = combineLatest([this.settings.select((state) => state.settings?.homeSections || null), this.i18n.language$]).pipe(
      map(([sections, language]) => JSON.stringify({ language, sections: homeSections(sections, language, this.isLabel) })),
      distinctUntilChanged(),
      map((key) => (JSON.parse(key).sections as SiteHomeSection[]).map((section) => this.withData(section, bandIds$))),
      shareReplay(1),
    );
  }

  trackByKey(index: number, section: HomeSectionView): string {
    return `${index}-${section.key}`;
  }

  private withData(section: SiteHomeSection, bandIds$: Observable<number[]>): HomeSectionView {
    switch (section.key) {
      case 'LATEST_NEWS':
        return {
          ...section,
          news$: this.api.getLatestNews(section.maxItems, section.memoTypeCode).pipe(
            map((items) => (items || []).map((item) => this.content.newsCard(item, 520))),
            catchError(() => of([] as NewsCard[])),
            shareReplay(1),
          ),
        };
      case 'RELEASES':
        return {
          ...section,
          releases$: bandIds$.pipe(
            switchMap((bandIds) =>
              bandIds.length
                ? this.api.getAlbumsByBands(bandIds).pipe(
                    map((wrapper) =>
                      (wrapper?.items || [])
                        .map((album) => this.content.releaseCard(album, 400))
                        .sort(SiteContentService.byYearDesc)
                        .slice(0, section.maxItems),
                    ),
                    catchError(() => of([] as ReleaseCard[])),
                  )
                : of([] as ReleaseCard[]),
            ),
            shareReplay(1),
          ),
        };
      case 'ROSTER':
        return { ...section, people$: this.lineup.current() };
      default:
        return section;
    }
  }
}
