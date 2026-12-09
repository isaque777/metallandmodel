import { AsyncPipe, DOCUMENT, NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, HostListener, Inject, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Album } from '@isaque777/metallandmodel';
import { Observable, combineLatest, of } from 'rxjs';
import { catchError, map, startWith, switchMap, tap } from 'rxjs/operators';

import { LoadingComponent } from '../components/loading.component';
import { ResolvedSiteConfig, SITE_CONFIG } from '../config';
import { TranslatePipe } from '../pipes/i18n.pipes';
import { SafeHtmlPipe } from '../pipes/safe-html.pipe';
import { SiteApiService } from '../services/site-api.service';
import { ReleaseCard, SiteContentService } from '../services/site-content.service';
import { SiteI18nService } from '../services/site-i18n.service';
import { SiteSettingsService } from '../services/site-settings.service';
import { socialIconFor } from '../util/text';

interface Track {
  number: string;
  title: string;
  artist: string;
  length: string;
}

interface ReleaseView {
  card: ReleaseCard;
  largeCoverUrl: string | null;
  tracks: Track[];
  notes: string;
  label: string;
  format: string;
  links: Array<{ url: string; label: string; icon: string }>;
}

type ReleaseState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; release: ReleaseView };

@Component({
  selector: 'ml-release-detail-page',
  standalone: true,
  imports: [AsyncPipe, NgFor, NgIf, RouterLink, LoadingComponent, SafeHtmlPipe, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ml-container" *ngIf="state$ | async as state">
      <ml-loading *ngIf="state.status === 'loading'"></ml-loading>

      <div class="ml-empty" *ngIf="state.status === 'error'">
        <i class="fa-solid fa-compact-disc" aria-hidden="true"></i>
        <p>{{ 'release.notFound' | mlT }}</p>
        <a class="ml-btn ml-btn--ghost" routerLink="/disco">{{ 'release.back' | mlT: { page: (backLabel | mlT) } }}</a>
      </div>

      <ng-container *ngIf="state.status === 'ready'">
        <a class="ml-back" routerLink="/disco"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i>{{ backLabel | mlT }}</a>
        <div class="ml-album">
          <button type="button" class="ml-album__cover" style="padding: 0; border: 0" (click)="zoom(state.release.largeCoverUrl)" [disabled]="!state.release.largeCoverUrl" [attr.aria-label]="'release.enlarge' | mlT">
            <img *ngIf="state.release.card.coverUrl; else noCover" [src]="state.release.card.coverUrl" [alt]="state.release.card.title" />
            <ng-template #noCover><div class="ml-release__placeholder" style="aspect-ratio: 1"><i class="fa-solid fa-compact-disc" aria-hidden="true"></i></div></ng-template>
          </button>

          <div>
            <span class="ml-eyebrow" *ngIf="state.release.card.types">{{ state.release.card.types }}</span>
            <h1>{{ state.release.card.title }}</h1>
            <p class="ml-album__artist" *ngIf="state.release.card.artists">{{ state.release.card.artists }}</p>
            <div class="ml-album__facts">
              <span class="ml-badge" *ngIf="state.release.card.year">{{ state.release.card.year }}</span>
              <span class="ml-badge" *ngIf="state.release.format">{{ state.release.format }}</span>
              <span class="ml-badge" *ngIf="state.release.label">{{ state.release.label }}</span>
            </div>

            <div class="ml-album__actions" *ngIf="state.release.links.length">
              <a
                *ngFor="let link of state.release.links; let first = first"
                class="ml-btn"
                [class.ml-btn--primary]="first"
                [class.ml-btn--ghost]="!first"
                [href]="link.url"
                target="_blank"
                rel="noopener"
                ><i [class]="link.icon" aria-hidden="true"></i>{{ first ? ('release.listenOn' | mlT: { name: link.label }) : link.label }}</a
              >
            </div>

            <ol class="ml-tracks" *ngIf="state.release.tracks.length" [attr.aria-label]="'release.tracklist' | mlT">
              <li *ngFor="let track of state.release.tracks">
                <span>{{ track.number }}</span>
                <span>{{ track.title }}<ng-container *ngIf="track.artist && multiArtist"> — {{ track.artist }}</ng-container></span>
                <span>{{ track.length }}</span>
              </li>
            </ol>

            <div class="ml-prose" *ngIf="state.release.notes" [innerHTML]="state.release.notes | mlSafeHtml"></div>
          </div>
        </div>
      </ng-container>
    </div>

    <div class="ml-lightbox" *ngIf="zoomUrl" (click)="zoom(null)" role="dialog" [attr.aria-label]="'release.cover' | mlT">
      <img [src]="zoomUrl" [alt]="'release.cover' | mlT" (click)="$event.stopPropagation()" />
    </div>
  `,
})
export class ReleaseDetailPageComponent implements OnInit {
  readonly backLabel: string;
  readonly multiArtist: boolean;
  state$!: Observable<ReleaseState>;
  zoomUrl: string | null = null;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly api: SiteApiService,
    private readonly content: SiteContentService,
    private readonly settings: SiteSettingsService,
    private readonly cdr: ChangeDetectorRef,
    private readonly i18n: SiteI18nService,
    @Inject(SITE_CONFIG) config: ResolvedSiteConfig,
    @Inject(DOCUMENT) private readonly document: Document,
  ) {
    this.backLabel = config.kind === 'label' ? 'nav.releases' : 'nav.discography';
    this.multiArtist = config.kind === 'label';
  }

  ngOnInit(): void {
    this.state$ = combineLatest([this.route.paramMap, this.i18n.language$]).pipe(
      map(([params]) => Number(params.get('id'))),
      switchMap((id) => {
        if (!Number.isSafeInteger(id) || id <= 0) {
          return of<ReleaseState>({ status: 'error' });
        }
        return this.api.getAlbum(id).pipe(
          map((wrapper): ReleaseState => {
            const album = wrapper?.items?.[0];
            return album ? { status: 'ready', release: this.toView(album) } : { status: 'error' };
          }),
          catchError(() => of<ReleaseState>({ status: 'error' })),
          startWith<ReleaseState>({ status: 'loading' }),
        );
      }),
      tap((state) => {
        if (state.status === 'loading') {
          this.document.defaultView?.scrollTo(0, 0);
        }
        if (state.status === 'ready') {
          const card = state.release.card;
          this.settings.setPageTitle(card.artists ? `${card.title} – ${card.artists}` : card.title);
        }
      }),
    );
  }

  @HostListener('document:keydown.escape')
  closeZoom(): void {
    this.zoom(null);
  }

  zoom(url: string | null): void {
    this.zoomUrl = url;
    this.cdr.markForCheck();
  }

  private toView(album: Album): ReleaseView {
    const card = this.content.releaseCard(album, 600);
    const fileId = album.albumFiles?.[0]?.file?.id;
    const tracks = (album.albumSongs || [])
      .map(
        (song: { number?: string | number; description?: string; name?: string; artist?: string; length?: string }, index: number): Track => ({
          number: String(song?.number ?? index + 1),
          title: song?.description || song?.name || '',
          artist: song?.artist || '',
          length: song?.length || '',
        }),
      )
      .filter((track) => !!track.title)
      .sort((a, b) => (parseInt(a.number, 10) || 0) - (parseInt(b.number, 10) || 0));
    return {
      card,
      largeCoverUrl: fileId ? this.api.fileWidth(fileId, 1200) : null,
      tracks,
      notes: this.content.albumNotes(album),
      label: album.label || '',
      format: album.format || '',
      links: (album.albumLinks || [])
        .filter((link) => !!link?.url)
        .map((link) => ({ url: link.url, ...socialIconFor(link.url) })),
    };
  }
}
