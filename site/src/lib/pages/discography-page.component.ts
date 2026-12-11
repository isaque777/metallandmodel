import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Album } from '@isaque777/metallandmodel';
import { BehaviorSubject, Observable, combineLatest, of } from 'rxjs';
import { catchError, map, shareReplay, startWith, switchMap } from 'rxjs/operators';

import { ReleaseCardComponent } from '../components/release-card.component';
import { SitePageComponent } from '../components/site-page.component';
import { LocalizedText, ResolvedSiteConfig, SITE_CONFIG } from '../config';
import { TranslatePipe } from '../pipes/i18n.pipes';
import { SiteApiService } from '../services/site-api.service';
import { ReleaseCard, SiteContentService } from '../services/site-content.service';
import { SiteI18nService } from '../services/site-i18n.service';

interface DiscographyView {
  loading: boolean;
  main: ReleaseCard[];
  other: ReleaseCard[];
  artists: string[];
  filtered: ReleaseCard[];
  artist: string;
}

/**
 * Releases of `config.bandIds` (or of the tenant bands when the config has none). Artist sites show "Albums & EPs" + "Other releases";
 * label sites show every release with an artist filter.
 */
@Component({
  selector: 'ml-discography-page',
  standalone: true,
  imports: [AsyncPipe, NgFor, NgIf, ReleaseCardComponent, SitePageComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ml-site-page [title]="title" [eyebrow]="isLabel ? 'home.catalog' : 'home.music'" [intro]="intro">
      <ng-container *ngIf="view$ | async as view">
        <div class="ml-release-grid" *ngIf="view.loading">
          <div class="ml-skeleton" *ngFor="let s of skeletons" style="aspect-ratio: 1"></div>
        </div>

        <ng-container *ngIf="!view.loading">
          <div class="ml-empty" *ngIf="!view.main.length && !view.other.length">
            <i class="fa-solid fa-compact-disc" aria-hidden="true"></i>
            <p>{{ 'disco.empty' | mlT }}</p>
          </div>

          <ng-container *ngIf="isLabel; else artistLayout">
            <div class="ml-chips" *ngIf="view.artists.length > 1" role="group" [attr.aria-label]="'disco.filter' | mlT">
              <button type="button" class="ml-chip" [class.ml-active]="!view.artist" (click)="filter('')">{{ 'home.allArtists' | mlT }}</button>
              <button type="button" class="ml-chip" *ngFor="let artist of view.artists" [class.ml-active]="view.artist === artist" (click)="filter(artist)">
                {{ artist }}
              </button>
            </div>
            <div class="ml-release-grid">
              <ml-release-card *ngFor="let release of view.filtered; trackBy: trackById" [release]="release" [showArtist]="true"></ml-release-card>
            </div>
          </ng-container>

          <ng-template #artistLayout>
            <section class="ml-section" style="padding-top: 0" *ngIf="view.main.length">
              <div class="ml-section__head"><h2>{{ 'disco.main' | mlT }}</h2></div>
              <div class="ml-release-grid">
                <ml-release-card *ngFor="let release of view.main; trackBy: trackById" [release]="release" [showArtist]="multiArtist"></ml-release-card>
              </div>
            </section>
            <section class="ml-section" *ngIf="view.other.length">
              <div class="ml-section__head"><h2>{{ 'disco.other' | mlT }}</h2></div>
              <div class="ml-release-grid">
                <ml-release-card *ngFor="let release of view.other; trackBy: trackById" [release]="release" [showArtist]="multiArtist"></ml-release-card>
              </div>
            </section>
          </ng-template>
        </ng-container>
      </ng-container>
    </ml-site-page>
  `,
})
export class DiscographyPageComponent implements OnInit {
  readonly isLabel: boolean;
  multiArtist: boolean;
  readonly skeletons = Array.from({ length: 8 });
  title: LocalizedText;
  intro: LocalizedText;
  view$!: Observable<DiscographyView>;
  private readonly artistFilter = new BehaviorSubject<string>('');

  constructor(
    private readonly api: SiteApiService,
    private readonly content: SiteContentService,
    private readonly i18n: SiteI18nService,
    route: ActivatedRoute,
    @Inject(SITE_CONFIG) private readonly config: ResolvedSiteConfig,
  ) {
    this.isLabel = config.kind === 'label';
    this.multiArtist = this.isLabel || config.bandIds.length > 1;
    const data = route.snapshot.data || {};
    this.title = data['title'] || (this.isLabel ? 'nav.releases' : 'nav.discography');
    this.intro = data['intro'] || (this.isLabel ? 'disco.introLabel' : '');
  }

  ngOnInit(): void {
    // Bands: SiteConfig.bandIds, otherwise the tenant bands (GET /public/tenant/{code}/bandIds).
    const source$: Observable<{ items: Album[] }> = this.api.getBandIds().pipe(
      switchMap((bandIds) => {
        this.multiArtist = this.isLabel || bandIds.length > 1;
        return bandIds.length ? this.api.getAlbumsByBands(bandIds) : of({ items: [] as Album[] });
      }),
    );
    // Requested again when the visitor switches language (translated album titles and notes).
    const releases$ = this.i18n.language$.pipe(
      switchMap(() =>
        source$.pipe(
          map((wrapper) =>
            (wrapper?.items || []).map((album) => this.content.releaseCard(album, 400)).sort(SiteContentService.byYearDesc),
          ),
          catchError(() => of([] as ReleaseCard[])),
        ),
      ),
      shareReplay(1),
    );

    this.view$ = combineLatest([releases$, this.artistFilter]).pipe(
      map(([all, artist]): DiscographyView => {
        const artists = Array.from(new Set(all.map((release) => release.artists).filter(Boolean))).sort((a, b) => a.localeCompare(b));
        return {
          loading: false,
          main: all.filter((release) => release.isMain),
          other: all.filter((release) => !release.isMain),
          artists,
          artist,
          filtered: artist ? all.filter((release) => release.artists === artist) : all,
        };
      }),
      startWith<DiscographyView>({ loading: true, main: [], other: [], artists: [], filtered: [], artist: '' }),
    );
  }

  filter(artist: string): void {
    this.artistFilter.next(artist);
  }

  trackById(_: number, release: ReleaseCard): number {
    return release.id;
  }
}
