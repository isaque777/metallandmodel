import { NgIf } from '@angular/common';

import { LocalizedTextPipe } from '../pipes/i18n.pipes';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'ml-loading',
  standalone: true,
  imports: [NgIf, LocalizedTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="ml-loading" role="status"><div class="ml-spinner"></div><span class="ml-sr-only">{{ label | mlText }}</span></div>`,
})
export class LoadingComponent {
  @Input() label = 'common.loading';
}

@Component({
  selector: 'ml-empty',
  standalone: true,
  imports: [NgIf, LocalizedTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="ml-empty"><i [class]="icon" aria-hidden="true"></i><p>{{ message | mlText }}</p><ng-content></ng-content></div>`,
})
export class EmptyStateComponent {
  @Input() message = 'Nothing here yet.';
  @Input() icon = 'fa-regular fa-folder-open';
}
