import { AsyncPipe, DOCUMENT, NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, combineLatest, of } from 'rxjs';
import { catchError, map, startWith, switchMap, tap } from 'rxjs/operators';

import { NewsCardComponent } from '../components/news-card.component';
import { PaginationComponent } from '../components/pagination.component';
import { SitePageComponent } from '../components/site-page.component';
import { TranslatePipe } from '../pipes/i18n.pipes';
import { SiteApiService } from '../services/site-api.service';
import { NewsCard, SiteContentService } from '../services/site-content.service';
import { SiteI18nService } from '../services/site-i18n.service';

interface NewsPageState {
  loading: boolean;
  error: boolean;
  page: number;
  query: string;
  total: number;
  cards: NewsCard[];
}

/** Paginated list of every news item of the tenant (`/news?page=2&q=tour`). */
@Component({
  selector: 'ml-news-list-page',
  standalone: true,
  imports: [AsyncPipe, NgFor, NgIf, NewsCardComponent, PaginationComponent, SitePageComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ml-site-page title="nav.news" eyebrow="news.eyebrow" intro="news.intro">
      <ng-container *ngIf="state$ | async as state">
        <div class="ml-toolbar">
          <form class="ml-search" role="search" (submit)="search($event, queryInput.value)">
            <label class="ml-sr-only" for="ml-news-search">{{ 'news.search' | mlT }}</label>
            <input #queryInput id="ml-news-search" type="search" [placeholder]="'news.searchPlaceholder' | mlT" [value]="state.query" maxlength="100" />
            <button type="submit" [attr.aria-label]="'news.searchButton' | mlT"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i></button>
          </form>
          <span class="ml-result-count" *ngIf="!state.loading && state.total">
            {{ (state.total === 1 ? 'news.countOne' : 'news.countOther') | mlT: { count: state.total } }}<ng-container *ngIf="state.query">
              {{ 'news.countFor' | mlT: { query: state.query } }}</ng-container
            >
          </span>
        </div>

        <div class="ml-news-grid" *ngIf="state.loading">
          <div class="ml-skeleton" *ngFor="let s of skeletons" style="height: 320px"></div>
        </div>

        <ng-container *ngIf="!state.loading">
          <div class="ml-news-grid" *ngIf="state.cards.length; else empty">
            <ml-news-card *ngFor="let card of state.cards; trackBy: trackById" [card]="card"></ml-news-card>
          </div>
          <ml-pagination [page]="state.page" [pageSize]="pageSize" [total]="state.total" (pageChange)="goToPage($event, state.query)"></ml-pagination>
        </ng-container>

        <ng-template #empty>
          <div class="ml-empty">
            <i [class]="state.error ? 'fa-solid fa-triangle-exclamation' : 'fa-regular fa-newspaper'" aria-hidden="true"></i>
            <p>{{ (state.error ? 'news.error' : state.query ? 'news.noMatch' : 'news.empty') | mlT }}</p>
            <button class="ml-btn ml-btn--ghost" type="button" *ngIf="state.query" (click)="goToPage(1, '')">{{ 'news.clear' | mlT }}</button>
          </div>
        </ng-template>
      </ng-container>
    </ml-site-page>
  `,
})
export class NewsListPageComponent implements OnInit {
  readonly pageSize = 12;
  readonly skeletons = Array.from({ length: 6 });
  state$!: Observable<NewsPageState>;

  constructor(
    private readonly api: SiteApiService,
    private readonly content: SiteContentService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly i18n: SiteI18nService,
    @Inject(DOCUMENT) private readonly document: Document,
  ) {}

  ngOnInit(): void {
    this.state$ = combineLatest([this.route.queryParamMap, this.i18n.language$]).pipe(
      map(([params]) => ({
        page: Math.max(1, parseInt(params.get('page') || '1', 10) || 1),
        query: (params.get('q') || '').slice(0, 100),
      })),
      switchMap(({ page, query }) =>
        this.api.getNewsPage(page, this.pageSize, query).pipe(
          map(
            (result): NewsPageState => ({
              loading: false,
              error: false,
              page,
              query,
              total: Number(result?.countResult) || 0,
              cards: (result?.items || []).map((item) => this.content.newsCard(item, 420, true)),
            }),
          ),
          catchError(() => of<NewsPageState>({ loading: false, error: true, page, query, total: 0, cards: [] })),
          startWith<NewsPageState>({ loading: true, error: false, page, query, total: 0, cards: [] }),
        ),
      ),
      tap((state) => {
        if (state.loading) {
          this.document.defaultView?.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }),
    );
  }

  search(event: Event, query: string): void {
    event.preventDefault();
    this.goToPage(1, query.trim());
  }

  goToPage(page: number, query: string): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: page > 1 ? page : null, q: query || null },
      queryParamsHandling: 'merge',
    });
  }

  trackById(_: number, card: NewsCard): number {
    return card.id;
  }
}
