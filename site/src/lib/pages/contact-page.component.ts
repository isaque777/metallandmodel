import { AsyncPipe, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { SitePageComponent } from '../components/site-page.component';
import { SocialLinksComponent } from '../components/social-links.component';
import { TranslatePipe } from '../pipes/i18n.pipes';
import { SiteApiService } from '../services/site-api.service';
import { SiteSettingsService } from '../services/site-settings.service';
import { SitePhone, formatPhone } from '../util/text';

/** Contact page: tenant e-mail (dashboard, falling back to `SiteConfig.email`), phone and social channels. */
@Component({
  selector: 'ml-contact-page',
  standalone: true,
  imports: [AsyncPipe, NgIf, SitePageComponent, SocialLinksComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ml-site-page title="nav.contact" eyebrow="footer.contact" intro="contact.intro">
      <ng-container *ngIf="settings.state$ | async as state">
        <ng-container *ngIf="{ phone: phone$ | async } as contact">
        <div class="ml-contact-grid">
          <div class="ml-card ml-contact-card" *ngIf="state.email">
            <i class="fa-solid fa-envelope" aria-hidden="true"></i>
            <div>
              <h3>{{ 'contact.email' | mlT }}</h3>
              <p><a [href]="'mailto:' + state.email">{{ state.email }}</a></p>
            </div>
          </div>
          <div class="ml-card ml-contact-card" *ngIf="contact.phone as phone">
            <i class="fa-solid fa-phone" aria-hidden="true"></i>
            <div>
              <h3 class="ml-card__title">{{ 'contact.phone' | mlT }}</h3>
              <p class="ml-card__text"><a class="ml-link" [href]="phone.href">{{ phone.display }}</a></p>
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
        <div class="ml-empty" *ngIf="!state.email && !contact.phone && !state.social.length">
          <i class="fa-solid fa-envelope" aria-hidden="true"></i>
          <p>{{ 'contact.soon' | mlT }}</p>
        </div>
        </ng-container>
      </ng-container>
    </ml-site-page>
  `,
})
export class ContactPageComponent {
  /** Tenant phone (Dashboard > Tenant > Contacts), formatted, with its tel: link. */
  readonly phone$: Observable<SitePhone | null>;

  constructor(readonly settings: SiteSettingsService, api: SiteApiService) {
    this.phone$ = api.getTenant().pipe(
      map((tenant) => formatPhone(tenant?.phoneNumber, tenant?.phoneCountry)),
      catchError(() => of(null)),
    );
  }
}
