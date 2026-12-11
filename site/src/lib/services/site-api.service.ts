import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Inject, Injectable } from '@angular/core';
import { Album, Memo, MemoListItem, Pagination, TenantSettings, Wrapper } from '@isaque777/metallandmodel';
import { Observable, of } from 'rxjs';
import { catchError, map, shareReplay } from 'rxjs/operators';

import { ResolvedSiteConfig, SITE_CONFIG } from '../config';
import { SiteApiLinkGroup, SiteApiMember } from '../util/site-data';
import { SiteI18nService } from './site-i18n.service';

/** Public fields of the tenant used by the site (Dashboard > Tenant > About us). */
export interface SiteTenantInfo {
  id?: number;
  title?: string;
  /** About us, Portuguese (HTML). */
  memo?: string | null;
  memoEn?: string | null;
  memoFr?: string | null;
  email?: string | null;
  /** Single phone of the tenant, E.164 (`+15145551234`), Dashboard > Tenant > Contacts. */
  phoneNumber?: string | null;
  /** ISO 3166-1 alpha-2 country of the phone (`CA`). */
  phoneCountry?: string | null;
  /** Files uploaded in Dashboard > Tenant > Files (logo, icon, banner...). */
  tenantFile?: SiteTenantFile[] | null;
  /** Google Analytics / Tag Manager id (G-, GT-, AW-, UA-, GTM-), Dashboard > Tenant > Configuration. */
  analyticsId?: string | null;
}

export interface SiteTenantFile {
  id?: number;
  file?: { id?: number | null } | null;
  type?: { code?: string | null; description?: string | null } | null;
}

/** Tenant file types used as the browser icon and the footer icon, in order of preference. */
export const TENANT_ICON_FILE_TYPES = ['favicon', 'icon', 'logo'];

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
  private bandIds$?: Observable<number[]>;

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

  /** Latest news that have a picture (home page). `typeCode` defaults to `SiteConfig.newsTypeCode`. */
  getLatestNews(maxResults: number, typeCode?: string | null): Observable<Memo[]> {
    const params = new HttpParams()
      .set('code', typeCode || this.config.newsTypeCode)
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

  /**
   * Bands of the site: `SiteConfig.bandIds` when set, otherwise the tenant bands
   * (`GET /public/tenant/{code}/bandIds`, Dashboard > Bands). Requested once per visit; `[]` on error.
   */
  getBandIds(): Observable<number[]> {
    if (!this.bandIds$) {
      this.bandIds$ = (
        this.config.bandIds.length
          ? of(this.config.bandIds)
          : this.http
              .get<number[]>(`${this.base}/public/tenant/${encodeURIComponent(this.config.tenantCode)}/bandIds`, { headers: this.headers })
              .pipe(
                map((ids) => (Array.isArray(ids) ? ids.filter((id) => Number.isFinite(id)) : [])),
                catchError(() => of(this.config.bandIds)),
              )
      ).pipe(shareReplay({ bufferSize: 1, refCount: false }));
    }
    return this.bandIds$;
  }

  /** Site links grouped by type (Dashboard > Tenant > Links), in the visitor language. */
  getSiteLinks(): Observable<SiteApiLinkGroup[]> {
    const params = new HttpParams().set('language', this.i18n.language);
    return this.http.get<SiteApiLinkGroup[]>(`${this.base}/public/site/${encodeURIComponent(this.config.tenantCode)}/links`, {
      headers: this.headers,
      params,
    });
  }

  /** Members of the tenant bands (current lineup first), roles in the visitor language. */
  getLineup(): Observable<SiteApiMember[]> {
    const params = new HttpParams().set('language', this.i18n.language);
    return this.http.get<SiteApiMember[]>(`${this.base}/public/site/${encodeURIComponent(this.config.tenantCode)}/lineup`, {
      headers: this.headers,
      params,
    });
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
    return this.withLanguage(`${this.base}/file/${fileId}/resizeWidth?scaledWidth=${width}`);
  }

  fileHeight(fileId: number | string, height: number): string {
    return this.withLanguage(`${this.base}/file/${fileId}/resizeHeight?scaledHeight=${height}`);
  }

  memoImage(memo: { id: number; imageId?: number | null }, height: number): string {
    if (memo.imageId) {
      return this.fileHeight(memo.imageId, height);
    }
    return this.withLanguage(`${this.base}/file/resizeHeight?scaledHeight=${height}&memo=${memo.id}&memoFactory=false`);
  }

  /** Picture of the tenant (Dashboard > Tenant > Files) used as the browser icon and the footer icon. */
  tenantIcon(tenant: SiteTenantInfo | null | undefined, height = 192): string | null {
    const files = (tenant?.tenantFile || []).filter((item) => !!item?.file?.id);
    for (const wanted of TENANT_ICON_FILE_TYPES) {
      const match = files.find((item) => (item.type?.code || '').trim().toLowerCase() === wanted);
      if (match?.file?.id) {
        return this.fileHeight(match.file.id, height);
      }
    }
    return null;
  }

  /** Images served by the API (any URL on `apiBaseUrl`) always carry the visitor language. */
  withLanguage(url: string): string;
  withLanguage(url: string | null | undefined): string | null;
  withLanguage(url: string | null | undefined): string | null {
    if (!url) {
      return null;
    }
    if (!url.startsWith(this.base) || /[?&]language=/.test(url)) {
      return url;
    }
    const [path, hash] = url.split('#');
    const joined = `${path}${path.includes('?') ? '&' : '?'}language=${encodeURIComponent(this.i18n.language)}`;
    return hash !== undefined ? `${joined}#${hash}` : joined;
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

  /** Same as `resolveUrl`, for pictures (adds the visitor language to API images). */
  resolveImageUrl(url: string | null | undefined): string | null {
    return this.withLanguage(this.resolveUrl(url));
  }
}
