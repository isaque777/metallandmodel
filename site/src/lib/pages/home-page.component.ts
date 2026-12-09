import { AsyncPipe, NgFor, NgIf, SlicePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, of } from 'rxjs';
import { catchError, map, shareReplay, switchMap } from 'rxjs/operators';

import { NewsCardComponent } from '../components/news-card.component';
import { ReleaseCardComponent } from '../components/release-card.component';
import { SocialLinksComponent } from '../components/social-links.component';
import { ResolvedSiteConfig, SITE_CONFIG } from '../config';
import { TranslatePipe } from '../pipes/i18n.pipes';
import { LineupEntry, LineupService } from '../services/lineup.service';
import { SiteApiService } from '../services/site-api.service';
import { NewsCard, ReleaseCard, SiteContentService } from '../services/site-content.service';
import { SiteI18nService } from '../services/site-i18n.service';
import { SiteSettingsService } from '../services/site-settings.service';

@Component({
  selector: 'ml-home-page',
  standalone: true,
  imports: [AsyncPipe, NgFor, NgIf, SlicePipe, RouterLink, NewsCardComponent, ReleaseCardComponent, SocialLinksComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *ngIf="settings.state$ | async as state">
      <section class="ml-hero" [class.ml-hero--solo]="!state.heroImageUrl">
        <div class="ml-container ml-hero__grid">
          <div class="ml-hero__media" *ngIf="state.heroImageUrl">
            <img [src]="state.heroImageUrl" [alt]="state.name" />
          </div>
          <div>
            <span class="ml-eyebrow">{{ (isLabel ? 'home.eyebrowLabel' : 'home.eyebrowArtist') | mlT }}</span>
            <h1>{{ state.name }}</h1>
            <p class="ml-hero__motto" *ngIf="state.motto">{{ state.motto }}</p>
            <div class="ml-hero__actions">
              <a class="ml-btn ml-btn--primary" routerLink="/disco" *ngIf="hasReleases"
                ><i class="fa-solid fa-play" aria-hidden="true"></i>{{ (isLabel ? 'home.ourReleases' : 'home.listen') | mlT }}</a
              >
              <a class="ml-btn ml-btn--ghost" routerLink="/news">{{ 'home.latestNews' | mlT }}</a>
            </div>
            <ml-social-links [links]="state.social" size="lg"></ml-social-links>
          </div>
        </div>
      </section>
    </ng-container>

    <section class="ml-section">
      <div class="ml-container">
        <div class="ml-section__head">
          <div>
            <span class="ml-eyebrow">{{ 'home.whatsNew' | mlT }}</span>
            <h2>{{ 'home.latestNews' | mlT }}</h2>
          </div>
          <a class="ml-link-more" routerLink="/news">{{ 'footer.allNews' | mlT }}<i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
        </div>
        <ng-container *ngIf="news$ | async as news; else newsLoading">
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

    <section class="ml-section" *ngIf="releases$ | async as releases">
      <div class="ml-container" *ngIf="releases.length">
        <div class="ml-section__head">
          <div>
            <span class="ml-eyebrow">{{ (isLabel ? 'home.catalog' : 'home.music') | mlT }}</span>
            <h2>{{ (isLabel ? 'home.latestReleases' : 'nav.discography') | mlT }}</h2>
          </div>
          <a class="ml-link-more" routerLink="/disco">{{ (isLabel ? 'home.allReleases' : 'home.fullDiscography') | mlT }}<i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
        </div>
        <div class="ml-release-grid">
          <ml-release-card *ngFor="let release of releases" [release]="release" [showArtist]="isLabel"></ml-release-card>
        </div>
      </div>
    </section>

    <section class="ml-section" *ngIf="isLabel && (roster$ | async) as roster">
      <div class="ml-container" *ngIf="roster.length">
        <div class="ml-section__head">
          <div>
            <span class="ml-eyebrow">{{ 'home.roster' | mlT }}</span>
            <h2>{{ 'home.ourArtists' | mlT }}</h2>
          </div>
          <a class="ml-link-more" routerLink="/lineup">{{ 'home.allArtists' | mlT }}<i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
        </div>
        <div class="ml-people">
          <a
            class="ml-card ml-person"
            *ngFor="let artist of roster | slice: 0 : 8"
            [href]="artist.url"
            target="_blank"
            rel="noopener"
            style="color: inherit"
          >
            <div class="ml-person__avatar">
              <img *ngIf="artist.image; else initials" [src]="artist.image" [alt]="artist.name" loading="lazy" />
              <ng-template #initials>{{ artist.initials }}</ng-template>
            </div>
            <h3>{{ artist.name }}</h3>
            <span class="ml-person__meta" *ngIf="artist.genre">{{ artist.genre }}</span>
          </a>
        </div>
      </div>
    </section>
  `,
})
export class HomePageComponent implements OnInit {
  readonly isLabel: boolean;
  readonly hasReleases: boolean;

  news$!: Observable<NewsCard[]>;
  releases$!: Observable<ReleaseCard[]>;
  roster$!: Observable<LineupEntry[]>;

  constructor(
    readonly settings: SiteSettingsService,
    private readonly api: SiteApiService,
    private readonly content: SiteContentService,
    private readonly lineup: LineupService,
    private readonly i18n: SiteI18nService,
    @Inject(SITE_CONFIG) private readonly config: ResolvedSiteConfig,
  ) {
    this.isLabel = config.kind === 'label';
    this.hasReleases = config.bandIds.length > 0;
  }

  ngOnInit(): void {
    this.settings.setPageTitle(null);
    // Requested again when the visitor switches language (the API returns the translated texts).
    this.news$ = this.i18n.language$.pipe(
      switchMap(() =>
        this.api.getLatestNews(7).pipe(
          map((items) => (items || []).map((item) => this.content.newsCard(item, 520))),
          catchError(() => of([] as NewsCard[])),
        ),
      ),
      shareReplay(1),
    );
    this.releases$ = this.hasReleases
      ? this.i18n.language$.pipe(
          switchMap(() =>
            this.api.getAlbumsByBands(this.config.bandIds).pipe(
              map((wrapper) =>
                (wrapper?.items || [])
                  .map((album) => this.content.releaseCard(album, 400))
                  .sort(SiteContentService.byYearDesc)
                  .slice(0, 6),
              ),
              catchError(() => of([] as ReleaseCard[])),
            ),
          ),
        )
      : of([]);
    this.roster$ = this.isLabel ? this.lineup.current() : of([]);
  }
}
