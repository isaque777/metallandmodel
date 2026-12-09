import { Routes } from '@angular/router';

import { AboutPageComponent } from './pages/about-page.component';
import { ContactPageComponent } from './pages/contact-page.component';
import { DiscographyPageComponent } from './pages/discography-page.component';
import { HomePageComponent } from './pages/home-page.component';
import { LineupPageComponent } from './pages/lineup-page.component';
import { LinksPageComponent } from './pages/links-page.component';
import { NewsDetailPageComponent } from './pages/news-detail-page.component';
import { NewsListPageComponent } from './pages/news-list-page.component';
import { ReleaseDetailPageComponent } from './pages/release-detail-page.component';
import { ShopPageComponent } from './pages/shop-page.component';

export interface SiteRoutesOptions {
  /**
   * Adds `/bio` with the tenant About us text (`ml-about-page`). Default true. Set it to false when the site
   * registers its own `bio` page (for example one that wraps `ml-about-page` with an offline fallback text).
   */
  about?: boolean;
  /** Adds `/lineup` (members or label roster). Default true. */
  lineup?: boolean;
  /** Adds `/disco` and `/discography-details/:id`. Default true. */
  discography?: boolean;
  /** Adds `/link`. Default true. */
  links?: boolean;
  /** Adds `/contact`. Default true. */
  contact?: boolean;
  /** Adds `/shop` (driven by `SiteConfig.shopGroups`). Default true. */
  shop?: boolean;
}

/**
 * Standard routes of a public site. Add the site specific pages around them:
 *
 * RouterModule.forRoot([...metallandSiteRoutes(), { path: '**', redirectTo: 'home' }])
 *
 * Paths are kept compatible with the previous sites (`/disco`, `/link`, `/memo/:id/view`...).
 */
export function metallandSiteRoutes(options: SiteRoutesOptions = {}): Routes {
  const routes: Routes = [
    { path: '', redirectTo: 'home', pathMatch: 'full' },
    { path: 'home', component: HomePageComponent },
    { path: 'news', component: NewsListPageComponent },
    { path: 'news/:id', component: NewsDetailPageComponent },
    { path: 'memo/:id/view', component: NewsDetailPageComponent },
    { path: 'memo/:id/view/:slug', component: NewsDetailPageComponent },
  ];
  if (options.about !== false) {
    routes.push({ path: 'bio', component: AboutPageComponent });
  }
  if (options.discography !== false) {
    routes.push(
      { path: 'disco', component: DiscographyPageComponent },
      { path: 'discography-details/:id', component: ReleaseDetailPageComponent },
    );
  }
  if (options.links !== false) {
    routes.push({ path: 'link', component: LinksPageComponent });
  }
  if (options.lineup !== false) {
    routes.push({ path: 'lineup', component: LineupPageComponent });
  }
  if (options.contact !== false) {
    routes.push({ path: 'contact', component: ContactPageComponent });
  }
  if (options.shop !== false) {
    routes.push({ path: 'shop', component: ShopPageComponent });
  }
  return routes;
}
