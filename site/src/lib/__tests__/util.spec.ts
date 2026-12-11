import { buildSlots } from '../util/pagination';
import { initialsOf, toSiteLinkGroups } from '../util/site-data';
import { formatPhone, hexToRgbTriplet, isExternalUrl, localized, socialIconFor, stripHtml, truncate } from '../util/text';

describe('localized', () => {
  const memo = { title: 'Título', titleEn: 'Title', titleFr: '' };

  it('prefers the site language and falls back to the others', () => {
    expect(localized(memo, 'title', 'en')).toBe('Title');
    expect(localized(memo, 'title', 'pt')).toBe('Título');
    expect(localized(memo, 'title', 'fr')).toBe('Title');
    expect(localized({ title: 'Only PT' }, 'title', 'en')).toBe('Only PT');
    expect(localized(null, 'title', 'en')).toBe('');
  });
});

describe('stripHtml / truncate', () => {
  it('removes tags, scripts and entities', () => {
    expect(stripHtml('<p>Hello&nbsp;<b>metal</b></p><script>alert(1)</script> &amp; friends')).toBe('Hello metal & friends');
    expect(stripHtml(undefined)).toBe('');
  });

  it('cuts on a word boundary', () => {
    expect(truncate('short', 10)).toBe('short');
    expect(truncate('The quick brown fox jumps', 18)).toBe('The quick brown…');
    expect(truncate(null, 5)).toBe('');
  });
});

describe('socialIconFor', () => {
  it('detects common platforms', () => {
    expect(socialIconFor('https://cavenoire.bandcamp.com/').icon).toBe('fa-brands fa-bandcamp');
    expect(socialIconFor('https://open.spotify.com/artist/1').label).toBe('Spotify');
    expect(socialIconFor('mailto:band@example.com').icon).toBe('fa-solid fa-envelope');
  });

  it('keeps the icon configured in the link type', () => {
    expect(socialIconFor('https://www.facebook.com/x', 'FACEBOOK', 'fa-brands fa-facebook').icon).toBe('fa-brands fa-facebook');
  });

  it('falls back to a globe and a readable type label', () => {
    expect(socialIconFor('https://example.org', 'OFFICIAL_SITE')).toEqual({ icon: 'fa-solid fa-globe', label: 'Official site' });
  });
});

describe('misc', () => {
  it('converts hex colors', () => {
    expect(hexToRgbTriplet('#a13232')).toBe('161, 50, 50');
    expect(hexToRgbTriplet('#fff')).toBe('255, 255, 255');
    expect(hexToRgbTriplet('red')).toBeNull();
  });

  it('detects external urls', () => {
    expect(isExternalUrl('https://x.com')).toBe(true);
    expect(isExternalUrl('/bio')).toBe(false);
  });
});

describe('buildSlots', () => {
  it('lists every page when there are few', () => {
    expect(buildSlots(1, 0)).toEqual([]);
    expect(buildSlots(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it('collapses distant pages', () => {
    expect(buildSlots(1, 20)).toEqual([1, 2, 'gap', 20]);
    expect(buildSlots(10, 20)).toEqual([1, 'gap', 9, 10, 11, 'gap', 20]);
    expect(buildSlots(20, 20)).toEqual([1, 'gap', 19, 20]);
    expect(buildSlots(99, 20)).toEqual([1, 'gap', 19, 20]);
  });
});

describe('formatPhone', () => {
  it('formats E.164 numbers and builds the tel: link', () => {
    expect(formatPhone('+15145551234')).toEqual({ display: '+1 514-555-1234', href: 'tel:+15145551234' });
    expect(formatPhone('+5531912345678')).toEqual({ display: '+55 31 91234-5678', href: 'tel:+5531912345678' });
    expect(formatPhone('+553112345678')?.display).toBe('+55 31 1234-5678');
    expect(formatPhone('+33123456789')?.display).toBe('+33 1 23 45 67 89');
  });

  it('uses the phone country for local numbers and keeps unknown formats', () => {
    expect(formatPhone('(514) 555-1234', 'CA')).toEqual({ display: '+1 514-555-1234', href: 'tel:+15145551234' });
    expect(formatPhone('(31) 91234-5678', 'BR')?.href).toBe('tel:+5531912345678');
    expect(formatPhone('555 1234')).toEqual({ display: '555 1234', href: 'tel:5551234' });
    expect(formatPhone('  ')).toBeNull();
    expect(formatPhone(null)).toBeNull();
  });
});

describe('site data', () => {
  const groups = [
    { typeCode: 'RELATED', title: 'Related', shop: false, links: [{ label: 'Krig', url: 'https://krig.fi8.xyz/' }, { label: 'x', url: '' }] },
    { typeCode: 'SHOP_DIGITAL', title: 'Digital', shop: true, links: [{ label: 'Bandcamp', url: 'https://x.bandcamp.com', icon: 'fa-brands fa-bandcamp' }] },
    { typeCode: 'FRIENDS', title: 'Friends', shop: false, links: [] },
  ];

  it('splits the groups between the Links and the Merch pages', () => {
    const links = toSiteLinkGroups(groups, false);
    expect(links).toHaveLength(1);
    expect(links[0].links).toEqual([{ label: 'Krig', url: 'https://krig.fi8.xyz/', icon: 'fa-solid fa-globe', external: true }]);
    expect(toSiteLinkGroups(groups, true)[0].links[0].icon).toBe('fa-brands fa-bandcamp');
    expect(toSiteLinkGroups(null, true)).toEqual([]);
  });

  it('computes initials', () => {
    expect(initialsOf('Isaque Soares Silva')).toBe('IS');
    expect(initialsOf('  krig ')).toBe('K');
    expect(initialsOf(undefined)).toBe('');
  });
});
