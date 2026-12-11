/**
 * Global stylesheet of the public sites. Registered once by <ml-site-shell> (ViewEncapsulation.None),
 * every rule is scoped with `ml-` classes so the host app can still override anything.
 * Colors come from CSS variables set by SiteSettingsService (dashboard theme or app defaults).
 */
export const SITE_STYLES = `
/*
 * Theme: SiteSettingsService sets the 10 tokens on <html> (--ml-background, --ml-surface, --ml-text, --ml-text-muted,
 * --ml-heading, --ml-primary, --ml-on-primary, --ml-border, --ml-header-background, --ml-header-text, each with an
 * -rgb triplet). Everything else is derived here. The old variables (--ml-bg, --ml-accent, --ml-on-accent,
 * --ml-muted, --ml-header-bg, --ml-card-*) are still set as aliases for one version: do not use them in new CSS.
 */
:root {
  --ml-primary-hover: color-mix(in srgb, var(--ml-primary) 82%, #000);
  --ml-surface-alt: color-mix(in srgb, var(--ml-surface) 90%, var(--ml-text));
  --ml-focus: var(--ml-primary);
  --ml-link: var(--ml-primary);
  --ml-link-hover: var(--ml-primary-hover);
  --ml-footer-background: var(--ml-header-background);
  --ml-footer-text: var(--ml-header-text);
  /* @deprecated aliases (one version) */
  --ml-accent-hover: var(--ml-primary-hover);
  --ml-font-body: 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --ml-font-display: 'Oswald', 'Bebas Neue', Impact, 'Arial Narrow', sans-serif;
  --ml-radius: 4px;
  --ml-radius-sm: 2px;
  --ml-container: 1180px;
  --ml-gutter: clamp(16px, 4vw, 32px);
  --ml-shadow: 0 0 0 1px rgba(0, 0, 0, .4);
  --ml-nav-height: 68px;
  --ml-ease: cubic-bezier(.2, .7, .2, 1);
}

html, body { margin: 0; padding: 0; }
body.ml-body {
  background: var(--ml-background);
  color: var(--ml-text);
  font: 400 16px/1.65 var(--ml-font-body);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}
.ml-site *, .ml-site *::before, .ml-site *::after { box-sizing: border-box; }
.ml-site, .ml-page { min-height: 100vh; display: flex; flex-direction: column; background: var(--ml-background); color: var(--ml-text); }
.ml-site a, .ml-link { color: var(--ml-link); text-decoration: none; transition: color .2s var(--ml-ease); }
.ml-site a:hover, .ml-link:hover { color: var(--ml-link-hover); }
.ml-site img { max-width: 100%; display: block; }
.ml-site h1, .ml-site h2, .ml-site h3, .ml-site h4 {
  font-family: var(--ml-font-display); color: var(--ml-heading); letter-spacing: .02em; line-height: 1.15; margin: 0 0 .5em;
}
.ml-site :focus-visible { outline: 2px solid var(--ml-focus); outline-offset: 3px; border-radius: 4px; }
.ml-container { width: 100%; max-width: var(--ml-container); margin: 0 auto; padding: 0 var(--ml-gutter); }
.ml-main { flex: 1 0 auto; }
.ml-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.ml-skip { position: absolute; left: -999px; top: 8px; z-index: 100; background: var(--ml-primary); color: var(--ml-on-primary) !important; padding: 8px 14px; border-radius: var(--ml-radius-sm); }
.ml-skip:focus { left: 8px; }

/* ---------------------------------------------------------------- top bar */
.ml-topbar, .ml-header {
  position: sticky; top: 0; z-index: 50; height: var(--ml-nav-height);
  background: var(--ml-header-background);
  color: var(--ml-header-text);
  border-bottom: 1px solid rgba(var(--ml-header-text-rgb), .06);
}
.ml-topbar__inner { height: 100%; display: flex; align-items: center; gap: 24px; }
.ml-brand { display: flex; align-items: center; gap: 12px; color: var(--ml-header-text) !important; min-width: 0; }
.ml-brand img { height: 42px; width: auto; max-width: 180px; object-fit: contain; }
.ml-brand__name { font: 600 22px/1 var(--ml-font-display); letter-spacing: .06em; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ml-nav { margin-left: auto; display: flex; align-items: center; gap: 4px; }
.ml-nav a {
  position: relative; padding: 10px 12px; color: rgba(var(--ml-header-text-rgb), .78) !important;
  font: 500 13px/1 var(--ml-font-body); text-transform: uppercase; letter-spacing: .12em;
}
.ml-nav a::after {
  content: ''; position: absolute; left: 12px; right: 12px; bottom: 2px; height: 2px; background: var(--ml-primary);
  transform: scaleX(0); transform-origin: left; transition: transform .25s var(--ml-ease);
}
.ml-nav a:hover, .ml-nav a.ml-active { color: var(--ml-header-text) !important; }
.ml-nav a:hover::after, .ml-nav a.ml-active::after { transform: scaleX(1); }
.ml-burger { display: none; margin-left: auto; background: none; border: 0; color: var(--ml-header-text); width: 44px; height: 44px; border-radius: var(--ml-radius-sm); cursor: pointer; font-size: 20px; }
.ml-burger:hover { background: rgba(var(--ml-header-text-rgb), .08); }

/* ---------------------------------------------------------------- language switch (top bar, right) */
.ml-lang { display: flex; align-items: stretch; flex: none; border: 1px solid rgba(var(--ml-header-text-rgb), .18); border-radius: var(--ml-radius-sm); overflow: hidden; }
.ml-lang__option {
  min-width: 34px; height: 30px; padding: 0 8px; border: 0; background: none; cursor: pointer;
  color: rgba(var(--ml-header-text-rgb), .72); font: 600 11px/1 var(--ml-font-body); letter-spacing: .12em; text-transform: uppercase;
  transition: background-color .2s, color .2s;
}
.ml-lang__option + .ml-lang__option { border-left: 1px solid rgba(var(--ml-header-text-rgb), .18); }
.ml-lang__option:hover { color: var(--ml-header-text); background: rgba(var(--ml-header-text-rgb), .08); }
.ml-lang__option.ml-active { background: var(--ml-primary); color: var(--ml-on-primary); }
.ml-lang__option:focus-visible { outline: 2px solid var(--ml-focus); outline-offset: -2px; }

/* ---------------------------------------------------------------- mobile drawer */
.ml-drawer-backdrop { position: fixed; inset: 0; z-index: 60; background: rgba(0, 0, 0, .55); opacity: 0; pointer-events: none; transition: opacity .25s; }
.ml-drawer-backdrop.ml-open { opacity: 1; pointer-events: auto; }
.ml-drawer {
  position: fixed; top: 0; right: 0; bottom: 0; z-index: 61; width: min(84vw, 320px);
  background: var(--ml-surface); border-left: 1px solid var(--ml-border);
  transform: translateX(100%); transition: transform .3s var(--ml-ease);
  display: flex; flex-direction: column; padding: 20px; overflow-y: auto;
}
.ml-drawer.ml-open { transform: none; }
.ml-drawer__head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; }
.ml-drawer__close { background: none; border: 0; color: var(--ml-heading); font-size: 22px; width: 40px; height: 40px; cursor: pointer; border-radius: var(--ml-radius-sm); }
.ml-drawer nav a {
  display: flex; align-items: center; gap: 14px; padding: 14px 10px; border-bottom: 1px solid var(--ml-border);
  color: var(--ml-heading) !important; font: 500 15px/1 var(--ml-font-body); letter-spacing: .06em; text-transform: uppercase;
}
.ml-drawer nav a i { width: 20px; text-align: center; color: var(--ml-primary); }
.ml-drawer nav a.ml-active { color: var(--ml-primary) !important; }
.ml-drawer .ml-social { margin-top: 24px; }

/* ---------------------------------------------------------------- header picture (desktop only) */
.ml-banner { position: relative; background: var(--ml-header-background); overflow: hidden; }
.ml-banner img { width: 100%; max-height: 440px; min-height: 180px; object-fit: cover; object-position: center; }
.ml-banner { border-bottom: 1px solid var(--ml-border); }

@media (max-width: 860px) {
  .ml-nav { display: none; }
  .ml-topbar__inner { gap: 12px; }
  .ml-lang { margin-left: auto; }
  ml-language-switcher + .ml-burger { margin-left: 0; }
  .ml-burger { display: inline-flex; align-items: center; justify-content: center; }
}
@media (max-width: 767px) {
  .ml-banner { display: none; }
  .ml-brand img { height: 36px; }
  .ml-brand__name { font-size: 19px; }
}

/* ---------------------------------------------------------------- footer */
.ml-footer { margin-top: 80px; background: var(--ml-footer-background); color: rgba(var(--ml-header-text-rgb), .7); border-top: 3px solid var(--ml-primary); }
.ml-footer__grid { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 40px; padding-top: 56px; padding-bottom: 40px; }
.ml-footer h4 { color: var(--ml-footer-text); font-size: 14px; letter-spacing: .18em; text-transform: uppercase; margin-bottom: 18px; }
.ml-footer__brand img { height: 56px; width: auto; max-width: 220px; object-fit: contain; margin-bottom: 16px; }
.ml-footer__name { font: 600 26px/1.1 var(--ml-font-display); color: var(--ml-footer-text); letter-spacing: .06em; text-transform: uppercase; margin-bottom: 10px; }
.ml-footer__motto { font-style: italic; margin: 0 0 20px; max-width: 34ch; }
.ml-footer ul { list-style: none; margin: 0; padding: 0; }
.ml-footer li { margin-bottom: 10px; }
.ml-footer li a { color: rgba(var(--ml-header-text-rgb), .7) !important; }
.ml-footer li a:hover { color: var(--ml-footer-text) !important; }
.ml-footer li i { width: 18px; margin-right: 8px; color: var(--ml-primary); }
.ml-footer__bottom { border-top: 1px solid rgba(var(--ml-header-text-rgb), .08); padding: 18px 0; font-size: 13px; }
.ml-footer__bottom .ml-container { display: flex; flex-wrap: wrap; gap: 8px 24px; justify-content: space-between; }
.ml-footer__bottom a { color: rgba(var(--ml-header-text-rgb), .8) !important; }
@media (max-width: 860px) { .ml-footer__grid { grid-template-columns: 1fr 1fr; } .ml-footer__brand { grid-column: 1 / -1; } }
@media (max-width: 520px) { .ml-footer__grid { grid-template-columns: 1fr; } }

/* ---------------------------------------------------------------- social icons */
.ml-social { display: flex; flex-wrap: wrap; gap: 10px; }
.ml-social a {
  width: 40px; height: 40px; display: inline-flex; align-items: center; justify-content: center; border-radius: var(--ml-radius-sm);
  background: rgba(var(--ml-heading-rgb), .06); border: 1px solid rgba(var(--ml-heading-rgb), .1); color: var(--ml-heading) !important; font-size: 16px;
  transition: background .2s, transform .2s var(--ml-ease), border-color .2s;
}
.ml-social a:hover { background: var(--ml-primary); border-color: var(--ml-primary); color: var(--ml-on-primary) !important; }
.ml-footer .ml-social a { background: rgba(var(--ml-header-text-rgb), .06); border-color: rgba(var(--ml-header-text-rgb), .1); color: var(--ml-footer-text) !important; }
.ml-social a:hover, .ml-footer .ml-social a:hover { background: var(--ml-primary); border-color: var(--ml-primary); color: var(--ml-on-primary) !important; }
.ml-social--lg a { width: 48px; height: 48px; font-size: 19px; }

/* ---------------------------------------------------------------- page header + sections */
.ml-page-head { padding: 56px 0 28px; }
.ml-page-head__eyebrow, .ml-eyebrow { display: inline-block; font: 600 12px/1 var(--ml-font-body); letter-spacing: .24em; text-transform: uppercase; color: var(--ml-primary); margin-bottom: 14px; }
.ml-page-head h1 { font-size: clamp(34px, 5.5vw, 58px); text-transform: uppercase; margin: 0; }
.ml-page-head p { margin: 14px 0 0; color: var(--ml-text-muted); max-width: 64ch; font-size: 17px; }
.ml-page-head::after { content: ''; display: block; width: 64px; height: 3px; margin-top: 24px; background: var(--ml-primary); }
.ml-section { padding: 48px 0; }
.ml-section__head { position: relative; display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 28px; padding-bottom: 14px; border-bottom: 1px solid var(--ml-border); }
.ml-section__head::after { content: ''; position: absolute; left: 0; bottom: -2px; width: 56px; height: 3px; background: var(--ml-primary); }
.ml-section__head h2, .ml-section__title { font-size: clamp(26px, 3.4vw, 36px); text-transform: uppercase; margin: 0; }
.ml-link-more { font: 600 13px/1 var(--ml-font-body); letter-spacing: .14em; text-transform: uppercase; white-space: nowrap; }
.ml-link-more i { margin-left: 6px; transition: transform .2s var(--ml-ease); }
.ml-link-more:hover i { transform: translateX(4px); }

.ml-card {
  background: var(--ml-surface); color: var(--ml-text); border: 1px solid var(--ml-border); border-radius: var(--ml-radius);
}
.ml-card__title { font: 600 21px/1.25 var(--ml-font-display); color: var(--ml-heading); letter-spacing: .01em; margin: 0 0 8px; }
.ml-card__text { color: var(--ml-text); margin: 0; }
.ml-muted { color: var(--ml-text-muted); }
.ml-panel { padding: 8px 0 0; }

/* rich text (bio, articles, contact...) */
.ml-prose { font-size: 17px; line-height: 1.8; color: var(--ml-text); max-width: 72ch; }
.ml-prose p { margin: 0 0 1.2em; }
.ml-prose .ql-align-center { text-align: center; } .ml-prose .ql-align-right { text-align: right; } .ml-prose .ql-align-justify { text-align: justify; }
.ml-prose .ql-indent-1 { padding-left: 2em; } .ml-prose .ql-indent-2 { padding-left: 4em; }
.ml-prose h2, .ml-prose h3 { margin-top: 1.6em; text-transform: uppercase; }
.ml-prose img, .ml-prose iframe, .ml-prose video { max-width: 100%; height: auto; border-radius: var(--ml-radius-sm); margin: 1.2em 0; }
.ml-prose iframe { aspect-ratio: 16 / 9; width: 100%; border: 0; }
.ml-prose a { text-decoration: underline; text-decoration-color: rgba(var(--ml-primary-rgb), .45); text-underline-offset: 3px; }
.ml-prose blockquote { margin: 1.5em 0; padding: 4px 0 4px 20px; border-left: 3px solid var(--ml-primary); font-style: italic; color: var(--ml-heading); }
.ml-prose ul { padding-left: 1.2em; }
.ml-prose--wide { max-width: none; }

/* ---------------------------------------------------------------- buttons, chips, inputs */
.ml-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 10px; padding: 13px 24px; border-radius: var(--ml-radius-sm); border: 1px solid transparent;
  font: 600 13px/1 var(--ml-font-body); letter-spacing: .14em; text-transform: uppercase; cursor: pointer;
  transition: background .2s, color .2s, border-color .2s, transform .2s var(--ml-ease);
}
.ml-btn--primary { background: var(--ml-primary); color: var(--ml-on-primary) !important; }
.ml-btn--primary:hover { background: var(--ml-primary-hover); }
.ml-btn--ghost { background: transparent; color: var(--ml-heading) !important; border-color: var(--ml-border); }
.ml-btn--ghost:hover { border-color: var(--ml-primary); color: var(--ml-primary) !important; }
.ml-btn[disabled] { opacity: .45; cursor: default; transform: none; }
.ml-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 28px; }
.ml-chip {
  padding: 8px 16px; border-radius: var(--ml-radius-sm); border: 1px solid var(--ml-border); background: transparent; color: var(--ml-text);
  font: 500 13px/1 var(--ml-font-body); cursor: pointer; transition: all .2s;
}
.ml-chip:hover { border-color: var(--ml-primary); color: var(--ml-heading); }
.ml-chip.ml-active { background: var(--ml-primary); border-color: var(--ml-primary); color: var(--ml-on-primary); }
.ml-search { position: relative; max-width: 420px; flex: 1 1 260px; }
.ml-search input {
  width: 100%; padding: 13px 44px 13px 18px; border-radius: var(--ml-radius-sm); border: 1px solid var(--ml-border); background: var(--ml-surface);
  color: var(--ml-heading); font: 400 15px/1 var(--ml-font-body);
}
.ml-search input:focus { outline: none; border-color: var(--ml-primary); }
.ml-search button { position: absolute; right: 6px; top: 50%; transform: translateY(-50%); width: 36px; height: 36px; border-radius: var(--ml-radius-sm); border: 0; background: none; color: var(--ml-text-muted); cursor: pointer; }
.ml-badge { display: inline-block; padding: 5px 10px; border-radius: var(--ml-radius-sm); background: rgba(var(--ml-primary-rgb), .15); color: var(--ml-primary); font: 600 11px/1 var(--ml-font-body); letter-spacing: .12em; text-transform: uppercase; }

/* ---------------------------------------------------------------- hero (home) */
.ml-hero { position: relative; padding: clamp(40px, 7vw, 88px) 0; overflow: hidden; }
.ml-hero__grid { display: grid; grid-template-columns: 1.05fr 1fr; gap: clamp(28px, 5vw, 64px); align-items: center; }
.ml-hero__media { position: relative; border-radius: var(--ml-radius-sm); overflow: hidden; aspect-ratio: 4 / 3; background: var(--ml-surface); }
.ml-hero__media img { width: 100%; height: 100%; object-fit: cover; }
.ml-hero__media::after { content: ''; position: absolute; inset: 0; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .08); border-radius: inherit; }
.ml-hero h1 { font-size: clamp(40px, 6.5vw, 76px); text-transform: uppercase; margin-bottom: 16px; }
.ml-hero__motto { font-size: clamp(18px, 2.2vw, 22px); color: var(--ml-text); margin: 0 0 30px; max-width: 34ch; }
.ml-hero__actions { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 30px; }
.ml-hero--solo .ml-hero__grid { grid-template-columns: 1fr; text-align: center; }
.ml-hero--solo .ml-hero__motto { margin-left: auto; margin-right: auto; }
.ml-hero--solo .ml-hero__actions, .ml-hero--solo .ml-social { justify-content: center; }
@media (max-width: 860px) { .ml-hero__grid { grid-template-columns: 1fr; } .ml-hero__media { order: -1; } }

/* ---------------------------------------------------------------- news cards */
.ml-news-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 24px; }
.ml-news-card { display: flex; flex-direction: column; overflow: hidden; height: 100%; color: inherit !important; transition: border-color .25s; }
.ml-news-card:hover { border-color: rgba(var(--ml-primary-rgb), .7); }
.ml-news-card:hover .ml-news-card__title { color: var(--ml-primary); }
.ml-news-card__media { aspect-ratio: 16 / 10; background: var(--ml-surface-alt); overflow: hidden; position: relative; }
.ml-news-card__media img { width: 100%; height: 100%; object-fit: cover; transition: transform .6s var(--ml-ease); }
.ml-news-card:hover .ml-news-card__media img { transform: scale(1.03); }
.ml-news-card__placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font: 600 44px/1 var(--ml-font-display); color: rgba(var(--ml-primary-rgb), .5); background: var(--ml-surface-alt); }
.ml-news-card__body { padding: 20px 22px 24px; display: flex; flex-direction: column; gap: 10px; flex: 1; }
.ml-news-card__meta { font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: var(--ml-text-muted); }
.ml-news-card__title { font: 600 21px/1.25 var(--ml-font-display); color: var(--ml-heading); margin: 0; letter-spacing: .01em; }
.ml-news-card__excerpt { font-size: 15px; color: var(--ml-text); margin: 0; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.ml-news-card--featured { grid-column: 1 / -1; display: grid; grid-template-columns: 1.3fr 1fr; }
.ml-news-card--featured .ml-news-card__media { aspect-ratio: auto; min-height: 320px; }
.ml-news-card--featured .ml-news-card__body { padding: clamp(24px, 4vw, 44px); justify-content: center; }
.ml-news-card--featured .ml-news-card__title { font-size: clamp(26px, 3vw, 36px); }
@media (max-width: 760px) { .ml-news-card--featured { grid-template-columns: 1fr; } .ml-news-card--featured .ml-news-card__media { min-height: 0; aspect-ratio: 16 / 10; } }

.ml-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 28px; }
.ml-result-count { color: var(--ml-text-muted); font-size: 14px; }

/* ---------------------------------------------------------------- pagination */
.ml-pagination { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px; margin-top: 44px; }
.ml-pagination button {
  min-width: 42px; height: 42px; padding: 0 12px; border-radius: var(--ml-radius-sm); border: 1px solid var(--ml-border); background: var(--ml-surface);
  color: var(--ml-heading); font: 500 14px/1 var(--ml-font-body); cursor: pointer; transition: all .2s;
}
.ml-pagination button:hover:not([disabled]) { border-color: var(--ml-primary); color: var(--ml-primary); }
.ml-pagination button.ml-active { background: var(--ml-primary); border-color: var(--ml-primary); color: var(--ml-on-primary); }
.ml-pagination button[disabled] { opacity: .35; cursor: default; }
.ml-pagination__gap { color: var(--ml-text-muted); padding: 0 4px; }

/* ---------------------------------------------------------------- article */
.ml-article { max-width: 820px; margin: 0 auto; }
.ml-article__head { padding: 48px 0 28px; }
.ml-article__head h1 { font-size: clamp(32px, 5vw, 52px); margin-bottom: 18px; }
.ml-article__subtitle { font-size: 20px; color: var(--ml-text); margin: 0 0 20px; }
.ml-article__meta { display: flex; flex-wrap: wrap; gap: 8px 22px; font-size: 14px; color: var(--ml-text-muted); }
.ml-article__meta i { margin-right: 6px; color: var(--ml-primary); }
.ml-article__cover { margin: 0 0 36px; border-radius: var(--ml-radius); overflow: hidden; background: var(--ml-surface); }
.ml-article__cover img { width: 100%; max-height: 560px; object-fit: cover; }
.ml-article .ml-prose { max-width: none; }
.ml-share { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin: 40px 0 0; padding-top: 24px; border-top: 1px solid var(--ml-border); }
.ml-share span { font: 600 12px/1 var(--ml-font-body); letter-spacing: .16em; text-transform: uppercase; color: var(--ml-text-muted); margin-right: 6px; }
.ml-back { display: inline-flex; align-items: center; gap: 8px; margin-top: 28px; font: 600 13px/1 var(--ml-font-body); letter-spacing: .12em; text-transform: uppercase; }

/* ---------------------------------------------------------------- releases */
.ml-release-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 28px 22px; }
.ml-release { cursor: pointer; color: inherit !important; display: block; }
.ml-release__cover { position: relative; aspect-ratio: 1; border-radius: var(--ml-radius-sm); overflow: hidden; background: var(--ml-surface-alt); }
.ml-release__cover img { width: 100%; height: 100%; object-fit: cover; transition: transform .5s var(--ml-ease); }
.ml-release__cover::after { content: '\\f04b'; font: 900 22px/1 'Font Awesome 6 Free'; position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: #fff; background: rgba(0, 0, 0, .45); opacity: 0; transition: opacity .25s; }
.ml-release:hover .ml-release__cover img { transform: scale(1.03); }
.ml-release:hover .ml-release__cover::after { opacity: 1; }
.ml-release__title { margin: 14px 0 4px; font: 600 17px/1.25 var(--ml-font-display); color: var(--ml-heading); letter-spacing: .02em; }
.ml-release__meta { font-size: 13px; color: var(--ml-text-muted); }
.ml-release__placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 46px; color: rgba(var(--ml-primary-rgb), .45); }

.ml-album { display: grid; grid-template-columns: minmax(240px, 380px) 1fr; gap: clamp(24px, 5vw, 56px); align-items: start; padding-top: 40px; }
.ml-album__cover { border-radius: var(--ml-radius-sm); overflow: hidden; cursor: zoom-in; background: var(--ml-surface); }
.ml-album__cover img { width: 100%; aspect-ratio: 1; object-fit: cover; }
.ml-album h1 { font-size: clamp(30px, 4.5vw, 48px); margin-bottom: 8px; }
.ml-album__artist { font-size: 19px; color: var(--ml-text); margin: 0 0 18px; }
.ml-album__facts { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 24px; }
.ml-tracks { list-style: none; margin: 0 0 28px; padding: 0; border-top: 1px solid var(--ml-border); }
.ml-tracks li { display: grid; grid-template-columns: 36px 1fr auto; gap: 12px; padding: 13px 4px; border-bottom: 1px solid var(--ml-border); font-size: 15px; }
.ml-tracks li span:first-child { color: var(--ml-text-muted); font-variant-numeric: tabular-nums; }
.ml-tracks li span:last-child { color: var(--ml-text-muted); font-variant-numeric: tabular-nums; }
.ml-album__actions { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 28px; }
@media (max-width: 760px) { .ml-album { grid-template-columns: 1fr; } }

.ml-lightbox { position: fixed; inset: 0; z-index: 90; background: rgba(0, 0, 0, .9); display: flex; align-items: center; justify-content: center; padding: 24px; cursor: zoom-out; }
.ml-lightbox img { max-width: min(92vw, 1000px); max-height: 90vh; border-radius: var(--ml-radius-sm); }

/* ---------------------------------------------------------------- people / roster */
.ml-people { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 22px; }
.ml-person { padding: 26px; display: flex; flex-direction: column; gap: 6px; transition: border-color .2s; }
.ml-person:hover { border-color: rgba(var(--ml-primary-rgb), .55); }
.ml-person__avatar, .ml-avatar { width: 64px; height: 64px; border-radius: var(--ml-radius-sm); display: flex; align-items: center; justify-content: center; margin-bottom: 12px; background: rgba(var(--ml-primary-rgb), .14); color: var(--ml-primary); font: 600 24px/1 var(--ml-font-display); overflow: hidden; }
.ml-person__avatar img, .ml-avatar img { width: 100%; height: 100%; object-fit: cover; }
.ml-person h3 { font-size: 22px; margin: 0; }
.ml-person__role { color: var(--ml-primary); font-size: 13px; letter-spacing: .1em; text-transform: uppercase; }
.ml-person__meta { color: var(--ml-text-muted); font-size: 14px; }
.ml-person a.ml-link-more { margin-top: 12px; }

/* ---------------------------------------------------------------- links page */
.ml-links-layout { display: grid; grid-template-columns: 1fr 300px; gap: 32px; align-items: start; }
.ml-link-groups { display: grid; gap: 28px; }
.ml-link-list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 10px; }
.ml-link-list a {
  display: flex; align-items: center; gap: 14px; padding: 14px 16px; border-radius: var(--ml-radius-sm); border: 1px solid var(--ml-border);
  background: var(--ml-surface); color: var(--ml-heading) !important; font-weight: 500; transition: border-color .2s, transform .2s var(--ml-ease);
}
.ml-link-list a:hover { border-color: var(--ml-primary); }
.ml-link-list a i:first-child { width: 22px; text-align: center; color: var(--ml-primary); font-size: 17px; }
.ml-link-list a i:last-child { margin-left: auto; color: var(--ml-text-muted); font-size: 12px; }
.ml-ad { position: sticky; top: calc(var(--ml-nav-height) + 20px); }
.ml-ad img { border-radius: var(--ml-radius-sm); width: 100%; }
.ml-ad small { display: block; margin-bottom: 8px; color: var(--ml-text-muted); font-size: 11px; letter-spacing: .16em; text-transform: uppercase; }
@media (max-width: 960px) { .ml-links-layout { grid-template-columns: 1fr; } .ml-ad { position: static; max-width: 320px; } }

/* ---------------------------------------------------------------- states */
.ml-loading { display: flex; justify-content: center; padding: 72px 0; }
.ml-spinner { width: 42px; height: 42px; border-radius: 50%; border: 3px solid rgba(var(--ml-primary-rgb), .2); border-top-color: var(--ml-primary); animation: ml-spin .8s linear infinite; }
@keyframes ml-spin { to { transform: rotate(360deg); } }
.ml-empty { text-align: center; padding: 64px 16px; color: var(--ml-text-muted); }
.ml-empty i { font-size: 34px; color: rgba(var(--ml-primary-rgb), .6); margin-bottom: 14px; display: block; }
.ml-skeleton { background: linear-gradient(90deg, var(--ml-surface) 25%, var(--ml-surface-alt) 50%, var(--ml-surface) 75%); background-size: 200% 100%; animation: ml-shimmer 1.4s infinite; border-radius: var(--ml-radius); }
@keyframes ml-shimmer { to { background-position: -200% 0; } }

/* contact cards */
.ml-contact-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; }
.ml-contact-card { padding: 28px; display: flex; gap: 18px; align-items: flex-start; }
.ml-contact-card > i { font-size: 22px; color: var(--ml-primary); width: 48px; height: 48px; border-radius: var(--ml-radius-sm); background: rgba(var(--ml-primary-rgb), .14); display: flex; align-items: center; justify-content: center; flex: none; }
.ml-contact-card h3 { font-size: 18px; margin: 0 0 6px; text-transform: uppercase; }
.ml-contact-card p { margin: 0; word-break: break-word; }

@media (prefers-reduced-motion: reduce) {
  .ml-site *, .ml-site *::before, .ml-site *::after { animation: none !important; transition: none !important; }
}
`;
