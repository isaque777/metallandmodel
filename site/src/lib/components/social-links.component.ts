import { NgFor } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { SiteSocialLink } from '../services/site-settings.service';

/** Round social icons (Font Awesome). */
@Component({
  selector: 'ml-social-links',
  standalone: true,
  imports: [NgFor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ml-social" [class.ml-social--lg]="size === 'lg'">
      <a
        *ngFor="let link of links; trackBy: trackByUrl"
        [href]="link.url"
        target="_blank"
        rel="noopener noreferrer"
        [attr.aria-label]="link.label"
        [title]="link.label"
        ><i [class]="link.icon" aria-hidden="true"></i
      ></a>
    </div>
  `,
})
export class SocialLinksComponent {
  @Input() links: SiteSocialLink[] = [];
  @Input() size: 'md' | 'lg' = 'md';

  trackByUrl(_: number, link: SiteSocialLink): string {
    return link.url;
  }
}
