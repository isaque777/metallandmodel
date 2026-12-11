import { Inject, Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map, shareReplay, switchMap } from 'rxjs/operators';

import { ResolvedSiteConfig, SITE_CONFIG } from '../config';
import { SiteApiMember, initialsOf } from '../util/site-data';
import { SiteApiService } from './site-api.service';
import { SiteI18nService } from './site-i18n.service';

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
  /** Band of the member (DB lineup of a site with several bands). */
  band?: string;
}

/** Width of the member pictures requested from the API. */
const PHOTO_WIDTH = 400;

/**
 * Lineup of the artist sites: the members of the tenant bands (`GET /public/site/{code}/lineup`, Dashboard > Bands >
 * Members), falling back to `config.lineupUrl` (`assets/lineup.json`) while the database has none.
 * Label sites (artist roster) always read the JSON file.
 */
@Injectable({ providedIn: 'root' })
export class LineupService {
  private all$?: Observable<LineupEntry[]>;
  private json$?: Observable<LineupEntry[]>;

  constructor(
    private readonly api: SiteApiService,
    private readonly i18n: SiteI18nService,
    @Inject(SITE_CONFIG) private readonly config: ResolvedSiteConfig,
  ) {}

  entries(): Observable<LineupEntry[]> {
    if (!this.all$) {
      this.all$ =
        this.config.kind === 'label'
          ? this.fromJson()
          : // Requested again when the visitor switches language (instrument names, picture URLs).
            this.i18n.language$.pipe(
              switchMap(() =>
                this.api.getLineup().pipe(
                  map((members) => this.fromApi(members)),
                  catchError(() => of([] as LineupEntry[])),
                ),
              ),
              switchMap((entries) => (entries.length ? of(entries) : this.fromJson())),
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

  private fromJson(): Observable<LineupEntry[]> {
    if (!this.json$) {
      this.json$ = this.api.getJson<LineupJsonEntry[]>(this.config.lineupUrl).pipe(
        map((items) => (Array.isArray(items) ? items : []).filter((item) => !!item?.name).map(toEntry)),
        catchError(() => of([] as LineupEntry[])),
        shareReplay(1),
      );
    }
    return this.json$;
  }

  private fromApi(members: SiteApiMember[] | null | undefined): LineupEntry[] {
    const list = (Array.isArray(members) ? members : []).filter((member) => !!member?.name?.trim());
    const bands = new Set(list.map((member) => member.bandId).filter((id) => id != null));
    return list.map((member) => ({
      name: member.name.trim(),
      initials: initialsOf(member.name),
      url: null,
      image: member.photoFileId ? this.api.fileWidth(member.photoFileId, PHOTO_WIDTH) : null,
      role: member.role || '',
      occupation: bands.size > 1 ? member.bandName || '' : '',
      since: member.yearBegin ? String(member.yearBegin) : '',
      until: member.yearEnd ? String(member.yearEnd) : '',
      genre: '',
      country: '',
      current: !!member.current,
      band: member.bandName || undefined,
    }));
  }
}

function toEntry(item: LineupJsonEntry): LineupEntry {
  const name = item.name.trim();
  const image = item.image && !/--\.(jpg|png)$/i.test(item.image) ? item.image : null;
  return {
    name,
    initials: initialsOf(name),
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
