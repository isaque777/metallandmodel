import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ReleaseCard } from '../services/site-content.service';

@Component({
  selector: 'ml-release-card',
  standalone: true,
  imports: [NgIf, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <a class="ml-release" [routerLink]="['/discography-details', release.id]" [attr.aria-label]="release.title">
      <div class="ml-release__cover">
        <img *ngIf="release.coverUrl; else noCover" [src]="release.coverUrl" [alt]="release.title" loading="lazy" />
        <ng-template #noCover><div class="ml-release__placeholder"><i class="fa-solid fa-compact-disc" aria-hidden="true"></i></div></ng-template>
      </div>
      <div class="ml-release__title">{{ release.title }}</div>
      <div class="ml-release__meta">
        <ng-container *ngIf="showArtist && release.artists">{{ release.artists }} · </ng-container>{{ release.year }}<ng-container *ngIf="release.types">
          · {{ release.types }}</ng-container
        >
      </div>
    </a>
  `,
})
export class ReleaseCardComponent {
  @Input() release!: ReleaseCard;
  @Input() showArtist = false;
}
