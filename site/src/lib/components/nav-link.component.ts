import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { SiteNavItem } from '../config';
import { LocalizedTextPipe } from '../pipes/i18n.pipes';

/** Renders a SiteNavItem as a router link or an external link. */
@Component({
  selector: 'ml-nav-link',
  standalone: true,
  imports: [NgIf, RouterLink, RouterLinkActive, LocalizedTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <a
      *ngIf="!item.external; else externalLink"
      [routerLink]="item.url"
      routerLinkActive="ml-active"
      [routerLinkActiveOptions]="{ exact: item.url === '/' || item.url === '/home' }"
      (click)="navigate.emit()"
      ><i *ngIf="showIcon && item.icon" [class]="item.icon" aria-hidden="true"></i>{{ item.label | mlText }}</a
    >
    <ng-template #externalLink>
      <a [href]="item.url" target="_blank" rel="noopener noreferrer" (click)="navigate.emit()"
        ><i *ngIf="showIcon && item.icon" [class]="item.icon" aria-hidden="true"></i>{{ item.label | mlText }}</a
      >
    </ng-template>
  `,
})
export class NavLinkComponent {
  @Input() item!: SiteNavItem;
  @Input() showIcon = false;
  @Output() readonly navigate = new EventEmitter<void>();
}
