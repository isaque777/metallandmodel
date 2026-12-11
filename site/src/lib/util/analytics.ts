/**
 * Google Analytics / Tag Manager for the public sites, driven by `Tenant.analyticsId`
 * (Dashboard > Tenant > Configuration). Plain functions over `Document`, so they are testable without a browser.
 */

/** Same rule as the API (AnalyticsIdNormalizer) and the dashboard field. */
export const ANALYTICS_ID = /^(G|GT|AW|UA|GTM)-[A-Z0-9-]{4,}$/;

export type AnalyticsKind = 'gtag' | 'gtm';

/** Upper-case id, or null when blank or invalid (an invalid id never reaches a script URL). */
export function normalizeAnalyticsId(id: string | null | undefined): string | null {
  const value = (id || '').trim().toUpperCase();
  return value && value.length <= 64 && ANALYTICS_ID.test(value) ? value : null;
}

export function analyticsKind(id: string): AnalyticsKind {
  return id.startsWith('GTM-') ? 'gtm' : 'gtag';
}

/** Marker on the injected script, so a second call (or a second app on the page) does nothing. */
export const ANALYTICS_SCRIPT_ATTRIBUTE = 'data-ml-analytics';

interface AnalyticsWindow {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
}

function analyticsWindow(doc: Document): (Window & AnalyticsWindow) | null {
  return (doc.defaultView as (Window & AnalyticsWindow) | null) || null;
}

/**
 * Adds gtag.js (or the GTM container for `GTM-` ids) once. The automatic page_view of gtag is turned off:
 * page views are sent by `trackPageView` on every router navigation, the first one included.
 * Returns true when the script is (now) on the page.
 */
export function injectAnalytics(doc: Document, rawId: string | null | undefined): boolean {
  const id = normalizeAnalyticsId(rawId);
  const win = analyticsWindow(doc);
  if (!id || !win) {
    return false;
  }
  if (doc.querySelector(`script[${ANALYTICS_SCRIPT_ATTRIBUTE}]`)) {
    return true;
  }
  const dataLayer = (win.dataLayer = win.dataLayer || []);
  const script = doc.createElement('script');
  script.async = true;
  script.setAttribute(ANALYTICS_SCRIPT_ATTRIBUTE, id);
  if (analyticsKind(id) === 'gtm') {
    dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
  } else {
    if (!win.gtag) {
      win.gtag = function gtag() {
        // gtag.js reads the `arguments` object itself, not an array.
        // eslint-disable-next-line prefer-rest-params
        dataLayer.push(arguments);
      };
    }
    win.gtag('js', new Date());
    win.gtag('config', id, { send_page_view: false });
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  }
  doc.head.appendChild(script);
  return true;
}

/** Sends one page view (gtag `page_view` event, or a `page_view` dataLayer event for GTM). */
export function trackPageView(doc: Document, rawId: string | null | undefined, path: string): boolean {
  const id = normalizeAnalyticsId(rawId);
  const win = analyticsWindow(doc);
  if (!id || !win) {
    return false;
  }
  const page = {
    page_path: path,
    page_location: win.location ? `${win.location.origin}${path}` : path,
    page_title: doc.title,
  };
  if (analyticsKind(id) === 'gtm') {
    (win.dataLayer = win.dataLayer || []).push({ event: 'page_view', ...page });
  } else if (win.gtag) {
    win.gtag('event', 'page_view', { ...page, send_to: id });
  } else {
    return false;
  }
  return true;
}
