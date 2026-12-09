import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';

import { SitePageComponent } from '../components/site-page.component';
import { SocialLinksComponent } from '../components/social-links.component';
import { TranslatePipe } from '../pipes/i18n.pipes';
import { SiteSettingsService } from '../services/site-settings.service';

/** Contact page: tenant e-mail (dashboard, falling back to `SiteConfig.email`) and social channels. */
@Component({
  selector: 'ml-contact-page',
  standalone: true,
  imports: [AsyncPipe, NgFor, NgIf, SitePageComponent, SocialLinksComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ml-site-page title="nav.contact" eyebrow="footer.contact" intro="contact.intro">
      <ng-container *ngIf="settings.state$ | async as state">
        <div class="ml-contact-grid">
          <div class="ml-card ml-contact-card" *ngIf="state.email">
            <i class="fa-solid fa-envelope" aria-hidden="true"></i>
            <div>
              <h3>{{ 'contact.email' | mlT }}</h3>
              <p><a [href]="'mailto:' + state.email">{{ state.email }}</a></p>
            </div>
          </div>
          <div class="ml-card ml-contact-card" *ngIf="state.social.length">
            <i class="fa-solid fa-share-nodes" aria-hidden="true"></i>
            <div>
              <h3>{{ 'contact.social' | mlT }}</h3>
              <p style="margin-bottom: 12px">{{ 'contact.follow' | mlT }}</p>
              <ml-social-links [links]="state.social"></ml-social-links>
            </div>
          </div>
        </div>
        <div class="ml-empty" *ngIf="!state.email && !state.social.length">
          <i class="fa-solid fa-envelope" aria-hidden="true"></i>
          <p>{{ 'contact.soon' | mlT }}</p>
        </div>
      </ng-container>
    </ml-site-page>
  `,
})
export class ContactPageComponent {
  constructor(readonly settings: SiteSettingsService) {}
}
