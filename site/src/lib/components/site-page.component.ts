import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, OnChanges, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { skip } from 'rxjs/operators';

import { LocalizedText } from '../config';
import { LocalizedTextPipe } from '../pipes/i18n.pipes';
import { SiteI18nService } from '../services/site-i18n.service';
import { SiteSettingsService } from '../services/site-settings.service';

/**
 * Standard page frame (eyebrow, big title, intro, content). Use it for the per-site static pages.
 * Texts accept a translation key, a plain string or `{ en, pt, fr }`:
 *
 * <ml-site-page title="nav.bio" [eyebrow]="{ en: 'The band', pt: 'A banda', fr: 'Le groupe' }">
 *   <div class="ml-prose"> ... </div>
 * </ml-site-page>
 */
@Component({
  selector: 'ml-site-page',
  standalone: true,
  imports: [NgIf, LocalizedTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ml-container">
      <header class="ml-page-head">
        <span class="ml-page-head__eyebrow" *ngIf="eyebrow | mlText as eyebrowText">{{ eyebrowText }}</span>
        <h1>{{ title | mlText }}</h1>
        <p *ngIf="intro | mlText as introText">{{ introText }}</p>
      </header>
      <ng-content></ng-content>
    </div>
  `,
})
export class SitePageComponent implements OnChanges, OnDestroy {
  @Input() title: LocalizedText = '';
  @Input() eyebrow?: LocalizedText | null;
  @Input() intro?: LocalizedText | null;
  /** Updates the browser title with the page title. Default true. */
  @Input() setBrowserTitle = true;

  private readonly subscription: Subscription;

  constructor(private readonly settings: SiteSettingsService, private readonly i18n: SiteI18nService) {
    this.subscription = this.i18n.language$.pipe(skip(1)).subscribe(() => this.updateBrowserTitle());
  }

  ngOnChanges(): void {
    this.updateBrowserTitle();
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  private updateBrowserTitle(): void {
    const title = this.i18n.text(this.title);
    if (this.setBrowserTitle && title) {
      this.settings.setPageTitle(title, this.i18n.text(this.intro));
    }
  }
}
