import {
  ANALYTICS_SCRIPT_ATTRIBUTE,
  analyticsKind,
  injectAnalytics,
  normalizeAnalyticsId,
  trackPageView,
} from '../util/analytics';

interface FakeScript {
  async?: boolean;
  src?: string;
  attributes: Record<string, string>;
  setAttribute(name: string, value: string): void;
}

interface FakeWindow {
  location?: { origin: string };
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
}

/** Just enough of Document/Window for the analytics helpers (jest runs in node). */
function fakeDocument(withWindow = true) {
  const scripts: FakeScript[] = [];
  const win: FakeWindow = { location: { origin: 'https://band.example' } };
  const doc = {
    title: 'News · Band',
    defaultView: withWindow ? win : null,
    head: { appendChild: (script: FakeScript) => scripts.push(script) },
    createElement: (): FakeScript => ({
      attributes: {},
      setAttribute(name: string, value: string) {
        this.attributes[name] = value;
      },
    }),
    querySelector: (selector: string) =>
      selector === `script[${ANALYTICS_SCRIPT_ATTRIBUTE}]`
        ? scripts.find((script) => ANALYTICS_SCRIPT_ATTRIBUTE in script.attributes) || null
        : null,
  };
  return { doc: doc as unknown as Document, win, scripts };
}

const args = (entry: unknown) => Array.from(entry as ArrayLike<unknown>);

describe('normalizeAnalyticsId', () => {
  it('accepts the Google id kinds, upper case', () => {
    expect(normalizeAnalyticsId(' g-abc123 ')).toBe('G-ABC123');
    expect(normalizeAnalyticsId('GTM-K7X9Q2')).toBe('GTM-K7X9Q2');
    expect(normalizeAnalyticsId('ua-1234-5')).toBe('UA-1234-5');
    expect(normalizeAnalyticsId('gt-abcd')).toBe('GT-ABCD');
    expect(normalizeAnalyticsId('aw-123456')).toBe('AW-123456');
    expect(analyticsKind('GTM-K7X9Q2')).toBe('gtm');
    expect(analyticsKind('AW-123456')).toBe('gtag');
  });

  it('rejects blank, short and unsafe values', () => {
    for (const value of [null, undefined, '', '  ', 'G-12', 'FB-123456', 'G-AB"><script>', 'G-' + 'A'.repeat(63)]) {
      expect(normalizeAnalyticsId(value)).toBeNull();
    }
  });
});

describe('injectAnalytics', () => {
  it('adds gtag.js once, without the automatic page view', () => {
    const { doc, win, scripts } = fakeDocument();
    expect(injectAnalytics(doc, 'g-abc123')).toBe(true);
    expect(injectAnalytics(doc, 'G-ABC123')).toBe(true);
    expect(scripts).toHaveLength(1);
    expect(scripts[0].src).toBe('https://www.googletagmanager.com/gtag/js?id=G-ABC123');
    expect(scripts[0].async).toBe(true);
    expect(scripts[0].attributes[ANALYTICS_SCRIPT_ATTRIBUTE]).toBe('G-ABC123');
    const calls = (win.dataLayer || []).map(args);
    expect(calls).toHaveLength(2);
    expect(calls[0][0]).toBe('js');
    expect(calls[1]).toEqual(['config', 'G-ABC123', { send_page_view: false }]);
  });

  it('uses the GTM container for GTM ids', () => {
    const { doc, win, scripts } = fakeDocument();
    expect(injectAnalytics(doc, 'GTM-K7X9Q2')).toBe(true);
    expect(scripts[0].src).toBe('https://www.googletagmanager.com/gtm.js?id=GTM-K7X9Q2');
    expect(win.gtag).toBeUndefined();
    expect(win.dataLayer?.[0]).toEqual(expect.objectContaining({ event: 'gtm.js' }));
  });

  it('does nothing for an invalid id or without a window (server rendering)', () => {
    const { doc, scripts } = fakeDocument();
    expect(injectAnalytics(doc, 'nope')).toBe(false);
    expect(trackPageView(doc, 'nope', '/')).toBe(false);
    expect(scripts).toHaveLength(0);
    const server = fakeDocument(false);
    expect(injectAnalytics(server.doc, 'G-ABC123')).toBe(false);
    expect(trackPageView(server.doc, 'G-ABC123', '/news')).toBe(false);
    expect(server.scripts).toHaveLength(0);
  });
});

describe('trackPageView', () => {
  it('sends a gtag page_view for the path', () => {
    const { doc, win } = fakeDocument();
    injectAnalytics(doc, 'G-ABC123');
    expect(trackPageView(doc, 'G-ABC123', '/news/7')).toBe(true);
    expect(args(win.dataLayer![win.dataLayer!.length - 1])).toEqual([
      'event',
      'page_view',
      {
        page_path: '/news/7',
        page_location: 'https://band.example/news/7',
        page_title: 'News · Band',
        send_to: 'G-ABC123',
      },
    ]);
  });

  it('pushes a page_view event to the GTM data layer', () => {
    const { doc, win } = fakeDocument();
    injectAnalytics(doc, 'GTM-K7X9Q2');
    expect(trackPageView(doc, 'GTM-K7X9Q2', '/bio')).toBe(true);
    expect(win.dataLayer![win.dataLayer!.length - 1]).toEqual(
      expect.objectContaining({ event: 'page_view', page_path: '/bio' }),
    );
  });

  it('needs gtag.js to be injected first', () => {
    const { doc } = fakeDocument();
    expect(trackPageView(doc, 'G-ABC123', '/')).toBe(false);
  });
});
