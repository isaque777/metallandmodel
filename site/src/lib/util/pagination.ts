export type PageSlot = number | 'gap';

/** Page buttons to render, e.g. `1 … 5 [6] 7 … 20`. `page` starts at 1. */
export function buildSlots(page: number, totalPages: number): PageSlot[] {
  if (totalPages <= 0) {
    return [];
  }
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const current = Math.min(Math.max(1, page), totalPages);
  const slots: PageSlot[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  if (start > 2) {
    slots.push('gap');
  }
  for (let i = start; i <= end; i++) {
    slots.push(i);
  }
  if (end < totalPages - 1) {
    slots.push('gap');
  }
  slots.push(totalPages);
  return slots;
}
