import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';

import { TranslatePipe } from '../pipes/i18n.pipes';
import { PageSlot, buildSlots } from '../util/pagination';

@Component({
  selector: 'ml-pagination',
  standalone: true,
  imports: [NgFor, NgIf, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="ml-pagination" *ngIf="totalPages > 1" [attr.aria-label]="'common.pagination' | mlT">
      <button type="button" [disabled]="page <= 1" (click)="go(page - 1)" [attr.aria-label]="'common.prevPage' | mlT">
        <i class="fa-solid fa-chevron-left" aria-hidden="true"></i>
      </button>
      <ng-container *ngFor="let slot of slots">
        <span class="ml-pagination__gap" *ngIf="slot === 'gap'; else pageButton">…</span>
        <ng-template #pageButton>
          <button
            type="button"
            [class.ml-active]="slot === page"
            [attr.aria-current]="slot === page ? 'page' : null"
            (click)="go(+slot)"
          >
            {{ slot }}
          </button>
        </ng-template>
      </ng-container>
      <button type="button" [disabled]="page >= totalPages" (click)="go(page + 1)" [attr.aria-label]="'common.nextPage' | mlT">
        <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
      </button>
    </nav>
  `,
})
export class PaginationComponent implements OnChanges {
  /** Current page, starting at 1. */
  @Input() page = 1;
  @Input() pageSize = 12;
  @Input() total = 0;
  @Output() readonly pageChange = new EventEmitter<number>();

  totalPages = 0;
  slots: PageSlot[] = [];

  ngOnChanges(): void {
    this.totalPages = Math.max(0, Math.ceil(this.total / Math.max(1, this.pageSize)));
    this.slots = buildSlots(this.page, this.totalPages);
  }

  go(target: number): void {
    if (target >= 1 && target <= this.totalPages && target !== this.page) {
      this.pageChange.emit(target);
    }
  }
}
