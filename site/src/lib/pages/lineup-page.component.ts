import { AsyncPipe, NgFor, NgIf, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { LoadingComponent } from '../components/loading.component';
import { SitePageComponent } from '../components/site-page.component';
import { LocalizedText, ResolvedSiteConfig, SITE_CONFIG } from '../config';
import { TranslatePipe } from '../pipes/i18n.pipes';
import { LineupEntry, LineupService } from '../services/lineup.service';

interface LineupView {
  current: LineupEntry[];
  former: LineupEntry[];
}

/** Band members (artist sites) or the artist roster (label sites), from `config.lineupUrl`. */
@Component({
  selector: 'ml-lineup-page',
  standalone: true,
  imports: [AsyncPipe, NgFor, NgIf, NgTemplateOutlet, LoadingComponent, SitePageComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ml-site-page [title]="title" [eyebrow]="isLabel ? 'home.roster' : 'lineup.eyebrow'" [intro]="intro">
      <ng-container *ngIf="view$ | async as view; else loading">
        <div class="ml-empty" *ngIf="!view.current.length && !view.former.length">
          <i class="fa-solid fa-users" aria-hidden="true"></i><p>{{ 'lineup.empty' | mlT }}</p>
        </div>
        <section *ngIf="view.current.length">
          <div class="ml-section__head" *ngIf="!isLabel"><h2>{{ 'lineup.current' | mlT }}</h2></div>
          <div class="ml-people">
            <ng-container *ngFor="let person of view.current">
              <ng-container *ngTemplateOutlet="card; context: { $implicit: person }"></ng-container>
            </ng-container>
          </div>
        </section>
        <section class="ml-section" *ngIf="view.former.length">
          <div class="ml-section__head"><h2>{{ (isLabel ? 'lineup.alumni' : 'lineup.former') | mlT }}</h2></div>
          <div class="ml-people">
            <ng-container *ngFor="let person of view.former">
              <ng-container *ngTemplateOutlet="card; context: { $implicit: person }"></ng-container>
            </ng-container>
          </div>
        </section>
      </ng-container>
      <ng-template #loading><ml-loading></ml-loading></ng-template>
    </ml-site-page>

    <ng-template #card let-person>
      <article class="ml-card ml-person">
        <div class="ml-person__avatar">
          <img *ngIf="person.image; else initials" [src]="person.image" [alt]="person.name" loading="lazy" />
          <ng-template #initials>{{ person.initials }}</ng-template>
        </div>
        <h3>{{ person.name }}</h3>
        <ng-container *ngIf="isLabel; else memberInfo">
          <span class="ml-person__role" *ngIf="person.genre">{{ person.genre }}</span>
          <span class="ml-person__meta" *ngIf="person.country">{{ person.country }}</span>
        </ng-container>
        <ng-template #memberInfo>
          <span class="ml-person__role" *ngIf="person.role">{{ person.role }}</span>
          <span class="ml-person__meta" *ngIf="person.since">{{ person.since }} – {{ person.until || ('lineup.present' | mlT) }}</span>
          <span class="ml-person__meta" *ngIf="person.occupation">{{ person.occupation }}</span>
        </ng-template>
        <a class="ml-link-more" *ngIf="person.url" [href]="person.url" target="_blank" rel="noopener"
          >{{ (isLabel ? 'lineup.visitArtist' : 'lineup.officialPage') | mlT }}<i class="fa-solid fa-arrow-right" aria-hidden="true"></i
        ></a>
      </article>
    </ng-template>
  `,
})
export class LineupPageComponent implements OnInit {
  readonly isLabel: boolean;
  title: LocalizedText;
  intro: LocalizedText;
  view$!: Observable<LineupView>;

  constructor(private readonly lineup: LineupService, route: ActivatedRoute, @Inject(SITE_CONFIG) config: ResolvedSiteConfig) {
    this.isLabel = config.kind === 'label';
    const data = route.snapshot.data || {};
    this.title = data['title'] || (this.isLabel ? 'nav.artists' : 'nav.lineup');
    this.intro = data['intro'] || (this.isLabel ? 'lineup.introLabel' : '');
  }

  ngOnInit(): void {
    this.view$ = this.lineup.entries().pipe(
      map((entries) => ({
        current: entries.filter((entry) => entry.current),
        former: entries.filter((entry) => !entry.current),
      })),
    );
  }
}
