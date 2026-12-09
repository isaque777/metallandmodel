import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LocalizedDatePipe, TranslatePipe } from '../pipes/i18n.pipes';
import { NewsCard } from '../services/site-content.service';

@Component({
  selector: 'ml-news-card',
  standalone: true,
  imports: [NgIf, RouterLink, LocalizedDatePipe, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <a class="ml-card ml-news-card" [class.ml-news-card--featured]="featured" [routerLink]="card.link">
      <div class="ml-news-card__media">
        <img *ngIf="card.imageUrl && !imageFailed; else placeholder" [src]="card.imageUrl" [alt]="card.title" loading="lazy" (error)="onImageError()" />
        <ng-template #placeholder>
          <div class="ml-news-card__placeholder" aria-hidden="true"><i class="fa-solid fa-newspaper"></i></div>
        </ng-template>
      </div>
      <div class="ml-news-card__body">
        <span class="ml-news-card__meta" *ngIf="card.date">{{ card.date | mlDate }}</span>
        <h3 class="ml-news-card__title">{{ card.title }}</h3>
        <p class="ml-news-card__excerpt" *ngIf="card.excerpt">{{ card.excerpt }}</p>
        <span class="ml-link-more" *ngIf="featured">{{ 'common.readStory' | mlT }} <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span>
      </div>
    </a>
  `,
})
export class NewsCardComponent {
  @Input() card!: NewsCard;
  @Input() featured = false;

  imageFailed = false;

  constructor(private readonly cdr: ChangeDetectorRef) {}

  onImageError(): void {
    this.imageFailed = true;
    this.cdr.markForCheck();
  }
}
