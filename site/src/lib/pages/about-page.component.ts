import { AsyncPipe, NgFor, NgIf, SlicePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, Inject, Input, OnInit, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, combineLatest, of } from 'rxjs';
import { catchError, map, startWith } from 'rxjs/operators';

import { LoadingComponent } from '../components/loading.component';
import { SitePageComponent } from '../components/site-page.component';
import { LocalizedText, ResolvedSiteConfig, SITE_CONFIG } from '../config';
import { TranslatePipe } from '../pipes/i18n.pipes';
import { SafeHtmlPipe } from '../pipes/safe-html.pipe';
import { LineupEntry, LineupService } from '../services/lineup.service';
import { SiteApiService } from '../services/site-api.service';
import { SiteI18nService } from '../services/site-i18n.service';
import { localized, stripHtml } from '../util/text';

interface AboutView {
  loading: boolean;
  html: string;
}

/**
 * Biography / About page. The text comes from Dashboard > Tenant > About us, in the visitor language
 * (`memo` = Portuguese, `memoEn`, `memoFr`, each falling back to the others).
 *
 * Content projected into the element is shown only while the tenant has no About text:
 *
 * <ml-about-page><div class="ml-panel ml-prose"><p>Offline biography…</p></div></ml-about-page>
 *
 * Label sites also list the roster below the text.
 */
@Component({
  selector: 'ml-about-page',
  standalone: true,
  imports: [AsyncPipe, NgFor, NgIf, SlicePipe, RouterLink, LoadingComponent, SitePageComponent, SafeHtmlPipe, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ml-site-page [title]="title || (isLabel ? 'about.titleLabel' : 'nav.bio')" [eyebrow]="eyebrow || (isLabel ? 'about.eyebrowLabel' : 'about.eyebrowArtist')" [intro]="intro">
      <ng-container *ngIf="view$ | async as view">
        <ml-loading *ngIf="view.loading"></ml-loading>
        <article class="ml-panel ml-prose ml-about" *ngIf="!view.loading && view.html" [innerHTML]="view.html | mlSafeHtml"></article>
        <div class="ml-empty" *ngIf="!view.loading && !view.html && !hasFallback()">
          <i class="fa-regular fa-file-lines" aria-hidden="true"></i>
          <p>{{ 'about.empty' | mlT }}</p>
        </div>
        <div #fallback [hidden]="view.loading || !!view.html"><ng-content></ng-content></div>
      </ng-container>

      <section class="ml-section" *ngIf="showRoster && (roster$ | async) as roster">
        <ng-container *ngIf="roster.length">
          <div class="ml-section__head">
            <div>
              <span class="ml-eyebrow">{{ 'home.roster' | mlT }}</span>
              <h2>{{ 'home.ourArtists' | mlT }}</h2>
            </div>
            <a class="ml-link-more" routerLink="/lineup">{{ 'about.meetArtists' | mlT }}<i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
          </div>
          <div class="ml-people">
            <a
              class="ml-card ml-person"
              *ngFor="let artist of roster | slice: 0 : 12"
              [attr.href]="artist.url"
              target="_blank"
              rel="noopener"
              style="color: inherit"
            >
              <div class="ml-person__avatar">
                <img *ngIf="artist.image; else initials" [src]="artist.image" [alt]="artist.name" loading="lazy" />
                <ng-template #initials>{{ artist.initials }}</ng-template>
              </div>
              <h3>{{ artist.name }}</h3>
              <span class="ml-person__role" *ngIf="artist.genre">{{ artist.genre }}</span>
              <span class="ml-person__meta" *ngIf="artist.country">{{ artist.country }}</span>
            </a>
          </div>
        </ng-container>
      </section>
    </ml-site-page>
  `,
})
export class AboutPageComponent implements OnInit {
  /** Page title. Default: "Biography" (artist) / "About us" (label), translated. */
  @Input() title?: LocalizedText;
  @Input() eyebrow?: LocalizedText;
  @Input() intro?: LocalizedText;
  /** Lists the current roster below the text. Default: true on label sites. */
  @Input() showRoster: boolean;

  @ViewChild('fallback') private fallbackRef?: ElementRef<HTMLElement>;

  readonly isLabel: boolean;
  view$!: Observable<AboutView>;
  roster$!: Observable<LineupEntry[]>;

  constructor(
    private readonly api: SiteApiService,
    private readonly i18n: SiteI18nService,
    private readonly lineup: LineupService,
    @Inject(SITE_CONFIG) config: ResolvedSiteConfig,
  ) {
    this.isLabel = config.kind === 'label';
    this.showRoster = this.isLabel;
  }

  ngOnInit(): void {
    const tenant$ = this.api.getTenant().pipe(catchError(() => of(null)));
    this.view$ = combineLatest([tenant$, this.i18n.language$]).pipe(
      map(([tenant, language]): AboutView => {
        const html = localized(tenant as Record<string, unknown> | null, 'memo', language);
        // Editors sometimes leave an empty paragraph (<p><br></p>): treat it as no text.
        return { loading: false, html: stripHtml(html) ? html : '' };
      }),
      startWith<AboutView>({ loading: true, html: '' }),
    );
    this.roster$ = this.showRoster ? this.lineup.current() : of([]);
  }

  /** True when the page element has fallback content. */
  hasFallback(): boolean {
    return !!this.fallbackRef?.nativeElement.childElementCount;
  }
}
