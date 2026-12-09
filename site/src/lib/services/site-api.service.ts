import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Inject, Injectable } from '@angular/core';
import { Album, Memo, MemoListItem, Pagination, TenantSettings, Wrapper } from '@isaque777/metallandmodel';
import { Observable } from 'rxjs';
import { shareReplay } from 'rxjs/operators';

import { ResolvedSiteConfig, SITE_CONFIG } from '../config';
import { SiteI18nService } from './site-i18n.service';

/** Public fields of the tenant used by the site (Dashboard > Tenant > About us). */
export interface SiteTenantInfo {
  id?: number;
  title?: string;
  /** About us, Portuguese (HTML). */
  memo?: string | null;
  memoEn?: string | null;
  memoFr?: string | null;
}

export interface SidebarAdItem {
  id?: number;
  name?: string;
  url?: string;
  imageId?: number;
  imageUrl?: string;
}

/** Thin client for the Metal Land public API, scoped to the configured tenant. */
@Injectable({ providedIn: 'root' })
export class SiteApiService {
  private readonly headers: HttpHeaders;
  private readonly base: string;
  private tenant$?: Observable<SiteTenantInfo | null>;

  constructor(
    private readonly http: HttpClient,
    private readonly i18n: SiteI18nService,
    @Inject(SITE_CONFIG) private readonly config: ResolvedSiteConfig,
  ) {
    this.base = config.apiBaseUrl;
    this.headers = new HttpHeaders({
      'X-TenantCode3Digts': config.tenantCode,
      'Cache-Control': 'no-cache',
      Pragma: 'no-cache',
    });
  }

  getSettings(): Observable<TenantSettings> {
    return this.http.get<TenantSettings>(`${this.base}/public/tenant/${encodeURIComponent(this.config.tenantCode)}/settings`, {
      headers: this.headers,
    });
  }

  /** The tenant record (About us texts). Requested once per visit. */
  getTenant(): Observable<SiteTenantInfo | null> {
    if (!this.tenant$) {
      this.tenant$ = this.http
        .get<SiteTenantInfo>(`${this.base}/public/tenant/${encodeURIComponent(this.config.tenantCode)}/findByCode3Digits`, {
          headers: this.headers,
        })
        .pipe(shareReplay({ bufferSize: 1, refCount: false }));
    }
    return this.tenant$;
  }

  /** Latest news that have a picture (home page). */
  getLatestNews(maxResults: number): Observable<Memo[]> {
    const params = new HttpParams()
      .set('code', this.config.newsTypeCode)
      .set('cacheable', 'false')
      .set('language', this.i18n.language);
    return this.http.get<Memo[]>(`${this.base}/public/memo/maxResults/${maxResults}/latestMemoByTypeWithImage`, {
      headers: this.headers,
      params,
    });
  }

  /** Paginated news list. `pageNumber` starts at 1. */
  getNewsPage(pageNumber: number, pageSize: number, query?: string): Observable<Pagination<MemoListItem>> {
    let params = new HttpParams()
      .set('pageNumber', String(pageNumber))
      .set('pageSize', String(pageSize))
      .set('includeDescription', 'false')
      .set('language', this.i18n.language);
    if (query && query.trim()) {
      params = params.set('query', query.trim());
    }
    return this.http.get<Pagination<MemoListItem>>(
      `${this.base}/public/memo/type/${encodeURIComponent(this.config.newsTypeCode)}/paginationNative`,
      { headers: this.headers, params },
    );
  }

  getMemo(id: number): Observable<Memo> {
    const params = new HttpParams().set('factory', 'false').set('language', this.i18n.language);
    return this.http.get<Memo>(`${this.base}/public/memo/${id}/display`, { headers: this.headers, params });
  }

  getAlbumsByBands(bandIds: number[]): Observable<Wrapper<Album>> {
    let params = new HttpParams();
    bandIds.forEach((id) => (params = params.append('bandIds', String(id))));
    return this.http.get<Wrapper<Album>>(`${this.base}/public/band/albumsByBands`, { headers: this.headers, params });
  }

  getAlbum(id: number): Observable<Wrapper<Album>> {
    return this.http.get<Wrapper<Album>>(`${this.base}/public/album/${id}`, { headers: this.headers });
  }

  getSidebarAds(imageHeight: number): Observable<SidebarAdItem[]> {
    const params = new HttpParams().set('imageHeight', String(imageHeight));
    return this.http.get<SidebarAdItem[]>(`${this.base}/public/sidebar-ad/items`, { headers: this.headers, params });
  }

  getJson<T>(url: string): Observable<T> {
    return this.http.get<T>(url);
  }

  // ------------------------------------------------------------------ image URLs

  fileWidth(fileId: number | string, width: number): string {
    return `${this.base}/file/${fileId}/resizeWidth?scaledWidth=${width}`;
  }

  fileHeight(fileId: number | string, height: number): string {
    return `${this.base}/file/${fileId}/resizeHeight?scaledHeight=${height}`;
  }

  memoImage(memo: { id: number; imageId?: number | null }, height: number): string {
    if (memo.imageId) {
      return this.fileHeight(memo.imageId, height);
    }
    return `${this.base}/file/resizeHeight?scaledHeight=${height}&memo=${memo.id}&memoFactory=false`;
  }

  albumCover(album: Album | null | undefined, width: number): string | null {
    const fileId = album?.albumFiles?.[0]?.file?.id;
    return fileId ? this.fileWidth(fileId, width) : null;
  }

  /** Resolves the placeholders stored by the dashboard (`{apiBaseUrl}/file/12`). */
  resolveUrl(url: string | null | undefined): string | null {
    if (!url) {
      return null;
    }
    return url.replace('{apiBaseUrl}', this.base).replace('{tenantPath}', '').replace('{dashboardUrl}', '');
  }
}
