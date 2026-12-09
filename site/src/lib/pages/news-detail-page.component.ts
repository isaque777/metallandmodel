import { AsyncPipe, DOCUMENT, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, Inject, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Memo } from '@isaque777/metallandmodel';
import { Observable, combineLatest, of } from 'rxjs';
import { catchError, map, startWith, switchMap, tap } from 'rxjs/operators';

import { LoadingComponent } from '../components/loading.component';
import { ResolvedSiteConfig, SITE_CONFIG } from '../config';
import { LocalizedDatePipe, TranslatePipe } from '../pipes/i18n.pipes';
import { SafeHtmlPipe } from '../pipes/safe-html.pipe';
import { SiteApiService } from '../services/site-api.service';
import { SiteContentService } from '../services/site-content.service';
import { SiteI18nService } from '../services/site-i18n.service';
import { SiteSettingsService } from '../services/site-settings.service';
import { stripHtml, truncate } from '../util/text';

interface ArticleView {
  id: number;
  title: string;
  subtitle: string;
  body: string;
  date: Date | null;
  author: string;
  views: number;
  coverUrl: string | null;
  shareUrl: string;
}

type ArticleState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; article: ArticleView };

/** A single news item. Routes: `/news/:id` and the legacy `/memo/:id/view`. */
@Component({
  selector: 'ml-news-detail-page',
  standalone: true,
  imports: [AsyncPipe, NgIf, RouterLink, LoadingComponent, LocalizedDatePipe, SafeHtmlPipe, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ml-container" *ngIf="state$ | async as state">
      <ml-loading *ngIf="state.status === 'loading'"></ml-loading>

      <div class="ml-empty" *ngIf="state.status === 'error'">
        <i class="fa-regular fa-face-frown" aria-hidden="true"></i>
        <p>{{ 'article.notFound' | mlT }}</p>
        <a class="ml-btn ml-btn--ghost" routerLink="/news">{{ 'article.back' | mlT }}</a>
      </div>

      <article class="ml-article" *ngIf="state.status === 'ready'">
        <a class="ml-back" routerLink="/news"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i>{{ 'footer.allNews' | mlT }}</a>
        <header class="ml-article__head">
          <h1>{{ state.article.title }}</h1>
          <p class="ml-article__subtitle" *ngIf="state.article.subtitle">{{ state.article.subtitle }}</p>
          <div class="ml-article__meta">
            <span *ngIf="state.article.date"><i class="fa-regular fa-calendar" aria-hidden="true"></i>{{ state.article.date | mlDate: 'long' }}</span>
            <span *ngIf="state.article.author"><i class="fa-regular fa-user" aria-hidden="true"></i>{{ state.article.author }}</span>
            <span *ngIf="state.article.views"><i class="fa-regular fa-eye" aria-hidden="true"></i>{{ 'article.views' | mlT: { count: state.article.views } }}</span>
          </div>
        </header>

        <figure class="ml-article__cover" *ngIf="state.article.coverUrl && !coverFailed">
          <img [src]="state.article.coverUrl" [alt]="state.article.title" (error)="onCoverError()" />
        </figure>

        <div class="ml-prose" [innerHTML]="state.article.body | mlSafeHtml"></div>

        <div class="ml-share">
          <span>{{ 'article.share' | mlT }}</span>
          <div class="ml-social">
            <a [href]="'https://www.facebook.com/sharer/sharer.php?u=' + encode(state.article.shareUrl)" target="_blank" rel="noopener" [attr.aria-label]="'article.shareOn' | mlT: { name: 'Facebook' }"
              ><i class="fa-brands fa-facebook-f" aria-hidden="true"></i
            ></a>
            <a
              [href]="'https://twitter.com/intent/tweet?url=' + encode(state.article.shareUrl) + '&text=' + encode(state.article.title)"
              target="_blank"
              rel="noopener"
              [attr.aria-label]="'article.shareOn' | mlT: { name: 'X' }"
              ><i class="fa-brands fa-x-twitter" aria-hidden="true"></i
            ></a>
            <a [href]="'https://wa.me/?text=' + encode(state.article.title + ' ' + state.article.shareUrl)" target="_blank" rel="noopener" [attr.aria-label]="'article.shareOn' | mlT: { name: 'WhatsApp' }"
              ><i class="fa-brands fa-whatsapp" aria-hidden="true"></i
            ></a>
            <a href="#" (click)="copyLink($event, state.article.shareUrl)" [attr.aria-label]="(copied ? 'article.copied' : 'article.copy') | mlT"
              [title]="(copied ? 'article.copied' : 'article.copy') | mlT"
              ><i [class]="copied ? 'fa-solid fa-check' : 'fa-solid fa-link'" aria-hidden="true"></i
            ></a>
          </div>
        </div>
      </article>
    </div>
  `,
})
export class NewsDetailPageComponent implements OnInit {
  state$!: Observable<ArticleState>;
  coverFailed = false;
  copied = false;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly api: SiteApiService,
    private readonly content: SiteContentService,
    private readonly settings: SiteSettingsService,
    private readonly cdr: ChangeDetectorRef,
    private readonly i18n: SiteI18nService,
    @Inject(SITE_CONFIG) private readonly config: ResolvedSiteConfig,
    @Inject(DOCUMENT) private readonly document: Document,
  ) {}

  ngOnInit(): void {
    this.state$ = combineLatest([this.route.paramMap, this.i18n.language$]).pipe(
      map(([params]) => Number(params.get('id'))),
      switchMap((id) => {
        if (!Number.isSafeInteger(id) || id <= 0) {
          return of<ArticleState>({ status: 'error' });
        }
        return this.api.getMemo(id).pipe(
          map((memo): ArticleState => (memo ? { status: 'ready', article: this.toView(memo, id) } : { status: 'error' })),
          catchError(() => of<ArticleState>({ status: 'error' })),
          startWith<ArticleState>({ status: 'loading' }),
        );
      }),
      tap((state) => {
        if (state.status === 'loading') {
          this.coverFailed = false;
          this.document.defaultView?.scrollTo(0, 0);
        }
        if (state.status === 'ready') {
          this.settings.setPageTitle(state.article.title, state.article.subtitle || truncate(stripHtml(state.article.body), 200));
        }
      }),
    );
  }

  encode(value: string): string {
    return encodeURIComponent(value);
  }

  onCoverError(): void {
    this.coverFailed = true;
    this.cdr.markForCheck();
  }

  copyLink(event: Event, url: string): void {
    event.preventDefault();
    const clipboard = this.document.defaultView?.navigator?.clipboard;
    if (!clipboard) {
      return;
    }
    clipboard.writeText(url).then(() => {
      this.copied = true;
      this.cdr.markForCheck();
      setTimeout(() => {
        this.copied = false;
        this.cdr.markForCheck();
      }, 2000);
    });
  }

  private toView(memo: Memo, id: number): ArticleView {
    const user = memo.memoUserSelected as { name?: string } | undefined;
    const location = this.document.defaultView?.location;
    const shareUrl = this.config.articleShareUrl
      ? this.config.articleShareUrl.replace('{id}', String(id))
      : location
      ? `${location.origin}/news/${id}`
      : '';
    return {
      id,
      title: this.content.memoTitle(memo) || this.i18n.t('common.untitled'),
      subtitle: this.content.memoSubtitle(memo),
      body: this.content.memoBody(memo),
      date: memo.dateUpdate || memo.date ? new Date((memo.dateUpdate || memo.date) as Date) : null,
      author: user?.name || '',
      views: Number(memo.views) || 0,
      coverUrl: memo.imageId || memo.image ? this.api.memoImage({ id, imageId: memo.imageId }, 900) : null,
      shareUrl,
    };
  }
}
