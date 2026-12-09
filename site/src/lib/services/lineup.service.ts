import { Inject, Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map, shareReplay } from 'rxjs/operators';

import { ResolvedSiteConfig, SITE_CONFIG } from '../config';
import { SiteApiService } from './site-api.service';

/** Raw entry of `assets/lineup.json`. */
export interface LineupJsonEntry {
  name: string;
  url?: string;
  image?: string;
  instrument?: string;
  profession?: string;
  yearstart?: string;
  yearend?: string;
  /** Optional, label roster only. */
  genre?: string;
  country?: string;
}

export interface LineupEntry {
  name: string;
  initials: string;
  url: string | null;
  image: string | null;
  role: string;
  occupation: string;
  since: string;
  until: string;
  genre: string;
  country: string;
  current: boolean;
}

/** Reads the lineup (artist sites) or the artist roster (label sites) from the configured JSON file. */
@Injectable({ providedIn: 'root' })
export class LineupService {
  private all$?: Observable<LineupEntry[]>;

  constructor(private readonly api: SiteApiService, @Inject(SITE_CONFIG) private readonly config: ResolvedSiteConfig) {}

  entries(): Observable<LineupEntry[]> {
    if (!this.all$) {
      this.all$ = this.api.getJson<LineupJsonEntry[]>(this.config.lineupUrl).pipe(
        map((items) => (Array.isArray(items) ? items : []).filter((item) => !!item?.name).map(toEntry)),
        catchError(() => of([] as LineupEntry[])),
        shareReplay(1),
      );
    }
    return this.all$;
  }

  current(): Observable<LineupEntry[]> {
    return this.entries().pipe(map((items) => items.filter((item) => item.current)));
  }

  former(): Observable<LineupEntry[]> {
    return this.entries().pipe(map((items) => items.filter((item) => !item.current)));
  }
}

function toEntry(item: LineupJsonEntry): LineupEntry {
  const name = item.name.trim();
  const image = item.image && !/--\.(jpg|png)$/i.test(item.image) ? item.image : null;
  return {
    name,
    initials: name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join(''),
    url: item.url || null,
    image,
    role: item.instrument || '',
    occupation: item.profession || '',
    since: item.yearstart || '',
    until: item.yearend || '',
    genre: item.genre || '',
    country: item.country || '',
    current: !item.yearend,
  };
}
