import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';

import { SiteLanguage } from '../config';
import { TranslatePipe } from '../pipes/i18n.pipes';
import { SiteI18nService } from '../services/site-i18n.service';

/** EN / PT / FR switch (top bar, right). Hidden when the site offers a single language. */
@Component({
  selector: 'ml-language-switcher',
  standalone: true,
  imports: [AsyncPipe, NgFor, NgIf, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div class="ml-lang" role="group" [attr.aria-label]="'common.language' | mlT" *ngIf="i18n.languages.length > 1">
      <button
        *ngFor="let lang of i18n.languages"
        type="button"
        class="ml-lang__option"
        [class.ml-active]="lang === (i18n.language$ | async)"
        [attr.aria-pressed]="lang === (i18n.language$ | async)"
        [attr.lang]="lang"
        [title]="'lang.' + lang | mlT"
        (click)="select(lang)"
      >
        {{ lang }}
      </button>
    </div>
  `,
})
export class LanguageSwitcherComponent {
  constructor(readonly i18n: SiteI18nService) {}

  select(language: SiteLanguage): void {
    this.i18n.setLanguage(language);
  }
}
