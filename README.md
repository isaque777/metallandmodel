# @isaque777/metallandmodel

Shared code of the Metal Land apps, built with ng-packagr (Angular Package Format, Ivy partial compilation, requires Angular 22+):

| Entry point | Content |
| --- | --- |
| `@isaque777/metallandmodel` | TypeScript models (User, Band, Album, Memo, TenantSettings, Pagination...) |
| `@isaque777/metallandmodel/site` | Standalone Angular components, pages, services and styles of the public sites (cavenoire, isaque, krig, ritchynails, sabbatariam, goodfightrecords, artistic) |

---

### **Public site in 3 steps**

The look of every public site lives here; each app only keeps a `site.config.ts` (and, optionally, an offline biography).
Title, colors, menu, social links, logo, header picture, main picture and motto come from
**Dashboard > Tenant > Preferences**, and the biography from **Dashboard > Tenant > About us** (PT / EN / FR tabs);
the config values are fallbacks.

```typescript
// site.config.ts
export const SITE: SiteConfig = {
  apiBaseUrl: environment.apiBaseUrl,
  tenantCode: 'CAV',            // X-TenantCode3Digts
  siteName: 'Cave Noire',
  kind: 'artist',               // 'label' => roster page + releases grouped/filterable by artist
  bandIds: [3531],
  navigation: [{ label: 'nav.news', url: '/news' }, { label: 'nav.bio', url: '/bio' } /* ... */],
  motto: { en: 'When punk blends with metal.', pt: 'Quando o punk se mistura ao metal.', fr: 'Quand le punk se mêle au métal.' },
  shopGroups: [/* Merch page */],
  linkGroups: [/* Links page */],
};

// app.config.ts (AppComponent: imports [SiteShellComponent], template '<ml-site-shell></ml-site-shell>')
export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideHttpClient(withFetch()),
    provideRouter([...metallandSiteRoutes(), { path: '**', redirectTo: 'home' }]),
    provideMetallandSite(SITE),
  ],
};
// main.ts
bootstrapApplication(AppComponent, appConfig);
```

The `artistic` app builds this config at runtime instead: it looks the tenant up with
`GET /public/tenant/findByUrl?url=<page origin>` (Dashboard > Tenant > URL) and its bands with
`GET /public/tenant/{code}/bandIds`, so one deployment serves any artist.

**Colors.** Dashboard > Tenant > Preferences > Colors (`darkTheme` for dark sites, `lightTheme` for light ones) holds
10 tokens, the same in every Metal Land site (artist sites, artistic, metallandfront). Each becomes `--ml-<key>` (and
`--ml-<key>-rgb`, an `r, g, b` triplet for `rgba()`) on `<html>`:

| Group | Key | Used for |
|---|---|---|
| Page | `background` | page background |
| Page | `surface` | cards, tiles, drawer, inputs |
| Page | `border` | card, input and divider borders |
| Text | `text` | body text (AA 4.5:1 on `background` and `surface`) |
| Text | `text-muted` | dates, counters, secondary text |
| Text | `heading` | titles |
| Brand | `primary` | buttons, links, active menu entry, focus ring |
| Brand | `on-primary` | text on `primary` (AA 4.5:1) |
| Header | `header-background` | top bar, banner, footer |
| Header | `header-text` | text and icons on `header-background` |

Hover, focus, link and footer colors are derived (`--ml-primary-hover` is `primary` mixed with 18% black,
`--ml-link`, `--ml-focus`, `--ml-footer-background`, `--ml-footer-text`, `--ml-surface-alt`), never configured.
`SiteConfig.theme` takes the same tokens in camelCase (`primary`, `onPrimary`, `textMuted`, `headerBackground`...).

Shared class names (the same in metallandfront): `ml-page`, `ml-header`, `ml-nav`, `ml-footer`, `ml-section`,
`ml-section__title`, `ml-card`, `ml-card__title`, `ml-card__text`, `ml-btn`, `ml-btn--primary`, `ml-link`, `ml-muted`,
`ml-avatar`.

Backward compatibility (one version): stored old keys are mapped on read (`normalizeThemeColors`; the dashboard saves
only the new keys): `background-color`/`offwhite` (light) -> `background`; `card-background-color`/`surface-color`
(dark)/`soft-color` -> `surface`; `text-color`/`card-text-color` -> `text`; `title-color`/`card-title-color` -> `heading`;
`primary-color`/`background-color-for-labels` -> `primary`; `text-color-for-labels` -> `on-primary`;
`card-border-color`/`input-border-color` -> `border`; `header-background-color`/`black` -> `header-background`.
The old CSS variables `--ml-bg`, `--ml-accent` (`-rgb`, `-hover`), `--ml-on-accent`, `--ml-muted`, `--ml-header-bg`,
`--ml-card-heading`, `--ml-card-text`, `--ml-card-border` are still set as aliases, and `SiteConfig.theme.accent`,
`onAccent`, `muted` still work; they will be removed in the next major version. The SQL
`metalland/java/src/main/resources/sql/2026-12-12-theme-colors.sql` copies the old keys to the new ones in the database.

**Analytics.** When the tenant has `analyticsId` (Dashboard > Tenant > Configuration; `G-`, `GT-`, `AW-`, `UA-` or
`GTM-`), `SiteAnalyticsService` adds gtag.js (or the Tag Manager container for `GTM-` ids) once, in the browser only,
and sends one `page_view` per router navigation (`NavigationEnd`, the automatic gtag page view is turned off).
Nothing to configure in the sites.

**Icons.** The browser icon and the footer picture are the tenant file of type `favicon`, `icon` or `logo`
(Dashboard > Tenant > Files, first match in that order). Without one they fall back to `SiteConfig.faviconUrl`
(default: the page's own `<link rel="icon">`) and `SiteConfig.footerLogoUrl`, then `logoUrl`.

**Images** requested from the API always carry `language=<visitor language>` (`SiteApiService.withLanguage`,
`resolveImageUrl`); they are re-requested when the visitor switches language.

Routes provided by `metallandSiteRoutes()`: `/home`, `/news` (paginated, searchable), `/news/:id`, `/memo/:id/view` (legacy links),
`/bio` (tenant About us), `/disco`, `/discography-details/:id`, `/lineup`, `/link`, `/shop`, `/contact`.
Pass `{ lineup: false }` (etc.) to drop a page.

**Data from the database (config values are fallbacks).**

| Page | Source | Fallback |
| --- | --- | --- |
| Menu (header, drawer, footer) | `settings.menu` (Dashboard > Tenant > Preferences > Menu) | `SiteConfig.navigation` |
| Links (`/link`) | `GET /public/site/{code}/links?language=` groups with `shop: false` (Dashboard > Tenant > Links: OFFICIAL, STREAMING, RELATED, FRIENDS...) | `SiteConfig.linkGroups` |
| Merch (`/shop`) | same endpoint, groups with `shop: true` (SHOP_PHYSICAL, SHOP_DIGITAL, DONATE) | `SiteConfig.shopGroups` |
| Lineup (`/lineup`, artist sites) | `GET /public/site/{code}/lineup?language=` (members of the tenant bands: name, instruments, photo, years, current) | `SiteConfig.lineupUrl` (`assets/lineup.json`); label rosters always use the JSON |
| Discography / home releases | albums of `SiteConfig.bandIds`, or of `GET /public/tenant/{code}/bandIds` when the config has none | — |
| Phone (contact page, footer) | tenant `phoneNumber` (E.164) + `phoneCountry`, shown with `formatPhone()` as a `tel:` link | hidden |
| Home sections | `settings.homeSections`, area `MAIN`, in order, `active !== false`: `HERO`, `LATEST_NEWS` (`maxItems` default 7, `memoTypeCode` else `newsTypeCode`), `RELEASES` (default 6), `ROSTER`, `SOCIAL_NETWORKS`; `title`/`titleEn`/`titleFr` replace the headings | hero, latest news, releases (+ roster on label sites) |

Links, lineup and home data are requested again when the visitor switches language. Every API picture URL carries `language=`.

**Languages (EN / PT / FR).** The top bar has a language switch. The first visit uses the browser language when the
site offers it, otherwise `SiteConfig.language` (default `en`); the visitor choice is kept in localStorage
(`ml-site-language`). Switching re-requests news, articles and releases in that language and updates every text
without reloading. Use `languages: ['pt']` to offer fewer languages (one language hides the switch).

Texts in the config (`label`, `title`, `motto`, `shopIntro`) are a `LocalizedText`:
a library key (`'nav.news'`, `'shop.physical'`, see `SITE_MESSAGES`), a plain string, or `{ en, pt, fr }`.
Override or add keys with `messages: { pt: { 'nav.shop': 'Lojinha' } }`. In templates use the pipes
`{{ 'nav.news' | mlT }}`, `{{ value | mlText }}` and `{{ date | mlDate }}`.

**Biography with an offline fallback.** `ml-about-page` shows the tenant About us text; whatever is projected into it
is shown only while the tenant has no text. Register your own `bio` route and drop the default one:

```typescript
// bio.component.ts — template:
// <ml-about-page><article class="ml-panel ml-prose"><p>...</p></article></ml-about-page>
provideRouter([...metallandSiteRoutes({ about: false }), { path: 'bio', component: BioComponent }, { path: '**', redirectTo: 'home' }])
```

Other site specific pages use the same frame and classes:

```html
<ml-site-page title="nav.bio" [eyebrow]="{ en: 'The band', pt: 'A banda', fr: 'Le groupe' }">
  <article class="ml-panel ml-prose">...</article>
</ml-site-page>
```

The apps need the Font Awesome **CSS** (not the JS, which replaces `<i>` tags with SVG) and the Inter/Oswald Google fonts in `index.html`.

---

### **1. Build and test locally**

```bash
npm ci
npm test          # jest (models + site utilities)
npm run build     # ng-packagr => ./dist  (the publishable package)
```

`./dist` is the package: link that folder, not the project root.

```bash
npm run build
cd dist && npm link                       # once
cd <consuming app> && npm link @isaque777/metallandmodel
```

Or, without a global link, copy `dist` into the app: `node_modules/@isaque777/metallandmodel`.
Use `npm run watch` to rebuild on every change.

---

### **2. Publish to npm**

```bash
npm login
npm version minor --no-git-tag-version   # or patch / major
npm run publish:dist                     # builds and publishes ./dist (--access public)
```

A plain `npm publish` in the project root is blocked on purpose (it would publish the sources).

---

### **3. Update Your Package**

1. Bump the version in `package.json` (or use `npm version`):
   ```bash
  npm version patch  # Bug fixes, backwards-compatible
  npm version minor  # New features, backwards-compatible
  npm version major  # Breaking changes
   ```
2. Republish:
   ```bash
   npm run publish:dist
   ```

Version update types:

- `patch`: increments `1.0.0` to `1.0.1`
- `minor`: increments `1.0.0` to `1.1.0`
- `major`: increments `1.0.0` to `2.0.0`

---

### **Key Notes**

- **Unpublishing**: Avoid unpublishing (npm restricts this after 72 hours). Use `npm unpublish --force` only if critical.
- **Private Packages**: Use `"private": true` in `package.json` or pay for private hosting.
- **`.npmignore`**: Exclude files (like `node_modules/`, `test/`) by creating this file (works like `.gitignore`).

---

### **Example Workflow**

```bash
# After changes:
npm version patch
npm run publish:dist
```

---

### **Troubleshooting**

- **Name Conflicts**: Change `name` in `package.json` if the name is taken.
- **Permissions**: Ensure you’re logged in (`npm whoami`).

Need help with **TypeScript setup**, **GitHub integration**, or **automated testing**? Let me know! 🚀
