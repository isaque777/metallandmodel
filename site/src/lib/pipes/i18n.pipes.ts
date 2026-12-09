import { ChangeDetectorRef, Directive, OnDestroy, Pipe, PipeTransform } from '@angular/core';
import { Subscription } from 'rxjs';
import { skip } from 'rxjs/operators';

import { LocalizedText } from '../config';
import { SiteI18nService } from '../services/site-i18n.service';

/**
 * Base of the language-aware pipes: they are impure (cheap lookups) and mark their view for check
 * when the visitor switches language, so OnPush components update without reloading.
 */
@Directive()
abstract class LanguageAwarePipe implements OnDestroy {
  private readonly subscription: Subscription;

  protected constructor(protected readonly i18n: SiteI18nService, cdr: ChangeDetectorRef) {
    this.subscription = i18n.language$.pipe(skip(1)).subscribe(() => cdr.markForCheck());
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}

/** `{{ 'nav.news' | mlT }}`, `{{ 'article.views' | mlT: { count: 12 } }}` */
@Pipe({ name: 'mlT', standalone: true, pure: false })
export class TranslatePipe extends LanguageAwarePipe implements PipeTransform {
  constructor(i18n: SiteI18nService, cdr: ChangeDetectorRef) {
    super(i18n, cdr);
  }

  transform(key: string, params?: Record<string, string | number | null | undefined>): string {
    return this.i18n.t(key, params);
  }
}

/** Resolves a `LocalizedText` (key, plain string or `{ en, pt, fr }`): `{{ item.label | mlText }}` */
@Pipe({ name: 'mlText', standalone: true, pure: false })
export class LocalizedTextPipe extends LanguageAwarePipe implements PipeTransform {
  constructor(i18n: SiteI18nService, cdr: ChangeDetectorRef) {
    super(i18n, cdr);
  }

  transform(value: LocalizedText | null | undefined): string {
    return this.i18n.text(value);
  }
}

/** Date in the current language: `{{ card.date | mlDate }}`, `{{ article.date | mlDate: 'long' }}` */
@Pipe({ name: 'mlDate', standalone: true, pure: false })
export class LocalizedDatePipe extends LanguageAwarePipe implements PipeTransform {
  constructor(i18n: SiteI18nService, cdr: ChangeDetectorRef) {
    super(i18n, cdr);
  }

  transform(value: Date | string | number | null | undefined, style: 'medium' | 'long' = 'medium'): string {
    return this.i18n.formatDate(value, style);
  }
}

/** Every i18n pipe, for the `imports` of standalone components. */
export const SITE_I18N_PIPES = [TranslatePipe, LocalizedTextPipe, LocalizedDatePipe] as const;
