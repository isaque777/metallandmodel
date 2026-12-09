import { Injectable } from '@angular/core';
import { Album, Memo, MemoListItem } from '@isaque777/metallandmodel';

import { localized, stripHtml, truncate } from '../util/text';
import { SiteApiService } from './site-api.service';
import { SiteI18nService } from './site-i18n.service';

/** View model of a news item (card in grids, lists...). */
export interface NewsCard {
  id: number;
  title: string;
  excerpt: string;
  date: Date | null;
  imageUrl: string | null;
  link: string;
}

export interface ReleaseCard {
  id: number;
  title: string;
  year: string;
  types: string;
  artists: string;
  coverUrl: string | null;
  isMain: boolean;
  album: Album;
}

const MAIN_RELEASE_TYPES = /^EP$|^Full Album \(live\)$|^Full Album$|^Full[-\s]?Length$|^Split$|^Album$|^LP$/i;

/** Turns API models into display-ready view models (language, images, excerpts). */
@Injectable({ providedIn: 'root' })
export class SiteContentService {
  constructor(private readonly api: SiteApiService, private readonly i18n: SiteI18nService) {}

  newsCard(item: Memo | MemoListItem, imageHeight = 420, requireImageId = false): NewsCard {
    const source = item as unknown as Record<string, unknown>;
    const lang = this.i18n.language;
    const subtitle = localized(source, 'subTitle', lang);
    const description = localized(source, 'description', lang);
    const excerpt = subtitle || stripHtml(description || (source['descriptionNonHtml'] as string));
    const rawDate = (item.dateUpdate || item.date) as string | Date | null | undefined;
    return {
      id: Number(item.id),
      title: stripHtml(localized(source, 'title', lang)) || this.i18n.t('common.untitled'),
      excerpt: truncate(excerpt, 170),
      date: rawDate ? new Date(rawDate) : null,
      imageUrl:
        requireImageId && !item.imageId ? null : this.api.memoImage({ id: Number(item.id), imageId: item.imageId }, imageHeight),
      link: `/news/${item.id}`,
    };
  }

  memoTitle(memo: Memo): string {
    return stripHtml(localized(memo as unknown as Record<string, unknown>, 'title', this.i18n.language));
  }

  memoSubtitle(memo: Memo): string {
    return localized(memo as unknown as Record<string, unknown>, 'subTitle', this.i18n.language);
  }

  memoBody(memo: Memo): string {
    return localized(memo as unknown as Record<string, unknown>, 'description', this.i18n.language);
  }

  releaseCard(album: Album, coverWidth = 400): ReleaseCard {
    const types = (album.albumTypes || []).map((type: { title?: string }) => type?.title).filter(Boolean) as string[];
    return {
      id: Number(album.id),
      title: localized(album as unknown as Record<string, unknown>, 'title', this.i18n.language) || album.description || '',
      year: album.ano || '',
      types: types.join(', '),
      artists: this.albumArtists(album),
      coverUrl: this.api.albumCover(album, coverWidth),
      isMain: types.some((type) => MAIN_RELEASE_TYPES.test(type)),
      album,
    };
  }

  albumArtists(album: Album): string {
    return (album.albumBands || [])
      .map((band: { description?: string; band?: { description?: string } }) => band?.description || band?.band?.description)
      .filter(Boolean)
      .join(', ');
  }

  albumNotes(album: Album): string {
    const lang = this.i18n.language;
    const memo = localized(album as unknown as Record<string, unknown>, 'memo', lang);
    return memo || album.subDescription || '';
  }

  /** Sort helper: newest year first, then title. */
  static byYearDesc(a: ReleaseCard, b: ReleaseCard): number {
    return (parseInt(b.year, 10) || 0) - (parseInt(a.year, 10) || 0) || a.title.localeCompare(b.title);
  }
}
