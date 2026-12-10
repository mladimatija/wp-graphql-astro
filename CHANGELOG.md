# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

A redesign of the whole site around one layout: a homepage that introduces the
author and his projects instead of a post list, a visible navigation bar, the
trail diary as a series with a route map, and a colourful look that says
outdoors and gym rather than whitepaper.

### Added

- A homepage with an introduction beside a photo from the trail, badges for what he does (trails, running, cycling, the gym, frontend engineering), selected projects, the trail in figures beside its map, and the latest posts
- `/projects/`, built from the hand-written list in `src/lib/projects.ts`; the homepage shows the first six
- Project screenshots in `src/assets/projects/`, resized to WebP at build time. A project without one shows its kind in the same frame
- `/about/` and `/contact/` laid out in the repo. Their text and photo still come from the WordPress pages
- `/cldt/`, the trail diary as a series: every post in the `cldt` category in walking order, grouped into the trail's three sections, with days and kilometre marks read from the post titles
- A route map of the trail across Croatia on the series page, and on each stage post a progress bar and a thumbnail map marking that stage. The geometry is `src/data/cldt-route.json`, generated from the cldt-map repository by `scripts/build-cldt-route.mjs`
- `SiteHeader.astro` and `SiteFooter.astro`: a header that stays at the top while scrolling, with the navigation always visible and the current section marked, and a footer with profile links and the theme switch
- `PostList.astro`, the post list used by the writing archive, category and tag pages and the success page, with an "HR" label on posts written in Croatian
- `layout.css` and `pages.css`, plain-CSS stylesheets for the shared chrome and for page content, and `reset.css`, a reset and base defaults in two cascade layers
- Six accent colours, each with a fill and a text shade that keeps 4.5:1 in both themes, and `.tone-*` classes that hand them to components
- Bricolage Grotesque as the display face for headings, card titles and figures
- Tinted full-width bands behind page heads and some sections, with contour lines drawn at build time (`src/lib/topo.ts`, written to `src/assets/topo.svg` by `scripts/build-topo.mjs`) and used as a CSS mask
- Section headings marked with a ring in the section's colour, after Croatian trail blazes
- Profile links to Strava, GitHub and LinkedIn in the footer
- A "Making It Your Own" section in the README listing the files that hold the author's own content
- Tests for the header, the trail diary's title parser and route geometry, post language detection and the contour lines

### Changed

- The post archive moved from `/` and `/page/N/` to `/writing/` and `/writing/page/N/`, with a redirect from the old addresses
- `/cldt/` is the series page rather than a paginated category archive; `/cldt/page/N/` redirects to it
- The writing archive and the homepage list leave out the trail diary, which would otherwise fill their first pages; `/writing/` links to the series as one entry
- Posts, WordPress pages, category and tag archives, the 404 page and the success page have a new design shared with the pages above. Every page head is a coloured band: the colour of its menu item, green for the trail diary
- Colours are `light-dark()` tokens that follow `data-theme`, replacing the block of `[data-theme="dark"]` overrides. Text is darker, the background is off-white, and links use a darker blue (`#1f5fcf`): the previous `#29aae1` was 2.65:1 on white, below the 4.5:1 that text needs
- The theme switch is a text control in the footer, "Dark mode: off / on", instead of a floating button. The script that sets the theme before first paint moved from `MainLayout.astro` to `ThemeScript.astro`
- The header lists the WordPress primary menu inline, and it and the footer take the site name from the WordPress settings. The menu itself needs a "Writing" entry and no "Home" entry, since the name links home
- Styling is plain modern CSS (cascade layers, nesting, `light-dark()`, `:where()`, `color-mix()`, logical properties) instead of Tailwind utilities. The built stylesheet is 42.9 KB (8.3 KB gzipped), down from 75.7 KB (11.4 KB)
- `postcss-preset-env` no longer polyfills cascade layers, `light-dark()` or `:is()`, which are used natively
- Projects are cards in their own colours, with a screenshot, the trail map or a large character on top
- The trail diary's sections are bands in the map's colours, and its stage names are set in the interface face rather than the serif
- The footer is a dark band in both themes, and the header has a stripe in the trail's three section colours along its top, with each menu item underlined in its own colour
- Local markdown pages (`LocalPage.astro`) share the post layout
- Images are resized by sharp during the build (`imageCDN: false` on the Netlify adapter) rather than by Netlify's image CDN at request time
- `SECURITY.md` describes this site's actual surface (the revalidate webhook, WordPress content, secrets, the audit gate) instead of general advice
- The offline page and the web manifest use the new colours
- A post's language is detected from its text, for the "HR" label and its `lang` attribute, instead of marking every post with one configured language
- Hover effects share one 0.15s transition, and a link whose underline appears on hover fades it in
- The contact form has visible labels instead of placeholder-only fields
- Breadcrumbs are their own component, `Breadcrumbs.astro`, shown under WordPress-driven pages

### Removed

- Tailwind CSS: `tailwindcss` and `@tailwindcss/vite`, with its `@theme` aliases and the `dark:` variant
- `Header.astro`, `Navigation.astro` and the burger menu, `Footer.astro` and `PostCard.astro`
- The 192px logo at the top of every page; the header carries a 36px mark
- The `contentLang` setting, which nothing reads any more
- Sixty-one unused custom properties in `variables.css`: those of the old menu and dark-mode overrides, and the spacing, size, grey and breakpoint scales that only Tailwind utilities used
- The sentence above the previous/next post links
- `TrailRuler.astro`: the homepage shows the trail map instead

### Fixed

- The footer sits at the bottom of the window on pages shorter than it
- On a phone the sticky header is one row, the logo mark and the menu, instead of two
- Project screenshots are dimmed in dark mode until their card is hovered
- Diary stage links, breadcrumb, post meta and footer links, and the dark mode switch are at least 24px tall, and the trail figures share one row on a phone
- Tags that are only on WordPress pages no longer get an archive page that lists no posts, or a sitemap entry. The categories and tags that get an archive now come from the posts themselves, because WordPress's own count also counts pages

## [1.7.0] - 2026-12-06

Categories and tags on posts, a generated social preview image for every post
and lazily loaded comments, on top of a cleanup that removes React, the three
post-build scripts and eleven dependencies.

### Added

- Categories in every post's meta line and tags at the end of each post, both linking to their archive pages. Nothing in the UI linked to an archive before
- A 1200×630 social preview image per post at `/og/<slug>.jpg`: the featured image (WordPress's "large" size) with the title, site name and date over it, or the same card on a plain background. Posts previously advertised the multi-megabyte original as `og:image`
- PNG app icons (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`), generated from the logo and listed in the manifest
- `ThemeToggle.astro`, a `<button role="switch">` for dark mode
- Tests for the social image renderer and for `PostMeta.astro` / `PostTags.astro`

### Changed

- Disqus loads only when the comment section is about to scroll into view, instead of on every post view
- Dark mode is a `data-theme` attribute on `<html>`, set before first paint by an inline script and re-applied on client-side navigation. A preference saved by `darkmode-js` is still honoured, and Tailwind's `dark:` variant follows the toggle
- The web manifest, service worker and offline page are prerendered Astro routes (`manifest.json.ts`, `service-worker.js.ts`, `offline.astro`); `npm run build` is now just `astro build`
- The service worker is about 110 lines instead of 535: pages are network-first with a cached or offline fallback, hashed `/_astro/` files are cache-first, other same-origin GETs are stale-while-revalidate. Non-GET requests are no longer intercepted, each build gets its own cache version, and the worker is registered in production only
- The offline page lives at `/offline/` and takes its title from the WordPress settings
- The Web Vitals development panel is an Astro component and sits in the bottom-left corner, clear of the theme toggle
- The post field list is one GraphQL fragment shared by `getPosts`, `getPostsByTerm` and `getNodeByURI`
- The clock icon in the post meta line is an inline SVG
- `astro.config.mjs` reads `.env` with Node's `process.loadEnvFile()`
- `src/content/config/seo.md` is a committed config file rather than generated output

### Removed

- React: `@astrojs/react`, `react`, `react-dom`, `@types/react`, `@types/react-dom`. The site ships no framework runtime
- `darkmode-js` and its 316-line wrapper component
- The four `@fortawesome/*` packages, used for a single icon
- `fix-manifest.js`, `src/scripts/generate-service-worker.js`, `src/scripts/process-templates.js`, `src/templates/`, and `src/lib/constants.js` / `constants.json`
- `dotenv`
- The `/api/manifest.json` redirect function and the `build:branding`, `fix-manifest`, `generate-sw`, `predev` and `prepreview` scripts
- Push-notification handlers and the manifest redirect map from the service worker; nothing used them
- Screenshot entries in the manifest, which pointed at unrelated images with made-up sizes

## [1.6.0] - 2026-12-06

Sixteen bug fixes found in a full audit of the site, most of them visible to
visitors or search engines, plus type checking, tests that exercise real code,
and every dependency on its latest version (Node 26, Vitest 5, Stylelint 18).

### Added

- `lang` and `contentLang` settings in `src/content/config/seo.md`. Posts are marked with the language they are written in (`hr`) while the site chrome stays `en`
- `npm run typecheck` (`astro check` on Astro's strict preset, zero errors) and `npm run format:check`
- `npm run check:dist` — a smoke test over the built site for broken internal links and images, pages without exactly one `<h1>` and `<main>`, duplicate routes, and sitemap entries with no page
- CI runs the format check, the type check and the dist smoke test
- Tests that exercise real code: the GraphQL client against a mocked fetch, the pagination helpers, and `Pagination.astro` / `Header.astro` rendered through Astro's container API
- `@vitest/coverage-v8`, so `npm run test:coverage` works

### Changed

- Open Sans and Lora are self-hosted through Astro's fonts API instead of a render-blocking CSS `@import` from Google Fonts
- `Pagination.astro` takes `basePath`, `currentPage` and `lastPage`; URLs come from `src/lib/pagination.ts` and end with a trailing slash
- The homepage listing fetches one page of posts per route instead of every post in a single request
- The test suite runs in under a second (was 29s of real retry backoff)
- `tsconfig.json` extends `astro/tsconfigs/strict` and drops the legacy `node` module resolution
- `public/manifest.json`, `public/service-worker.js`, `public/offline.html` and `src/content/config/seo.md` are generated and no longer tracked; `predev` generates the manifest and service worker
- Node 25 → 26 in CI and `.nvmrc`; `engines.node` is now `^24.16.0 || >=26.3.0`. Node 25 is end-of-life and excluded by the engine ranges of `stylelint` 18, `jsdom` 31, `cssnano` 10, `vitest` 5 and `eslint-plugin-astro` 3
- `eslint-plugin-astro` 1 → 3. `eslint.config.js` now spreads the plugin's `recommended` config instead of wiring the parser by hand, and drops the deprecated `astro/valid-compile` rule. `astro-eslint-parser` is no longer a direct dependency
- `vitest` 4 → 5, now running on Astro's own Vite config in a Node environment, so tests can import `.astro` components
- `stylelint` 17 → 18 and `stylelint-config-standard` 40 → 41, with `at-rule-prelude-no-invalid` ignoring Tailwind's `@apply` and `selector-no-deprecated` ignoring the `content` view-transition name
- `prettier-plugin-astro` 0.14 → 1.1; 16 `.astro` files and one README snippet reformatted (expressions now hug their braces). Rendered HTML is byte-identical
- `cssnano` 8 → 10. Its default browser target moved from `defaults` to Baseline Widely Available, so production CSS now uses 8-digit hex colours and `:is()` selector lists
- `@astrojs/react` 6 → 7, `dotenv` 17 → 18, `postcss-import` 16 → 17, `postcss-cli` 11 → 12
- `astro` 7.2.0 → 7.4.14 and the `vite` override `^8.0.13` → `^8.4.0`; `vite.css.devSourcemap` (deprecated in Vite 8.4) replaced by `vite.dev.sourcemap.css`
- Dependency bumps: `@astrojs/netlify` 8.2.0 → 8.2.14, `@astrojs/sitemap` 3.7.3 → 3.7.7, `react` / `react-dom` 19.2.8 → 19.3.1, `tailwindcss` and `@tailwindcss/vite` 4.3.3 → 4.3.5, `web-vitals` 6.1.0 → 6.2.3, `astro-seo` 1.1.0 → 1.2.0, `eslint` 10.8.1 → 10.16.0, `typescript-eslint` 8.66.0 → 8.74.0, `prettier` 3.9.6 → 3.10.2, `lint-staged` 17.3.0 → 17.6.3, `string-strip-html` 13.5.3 → 13.7.8, plus commitlint, postcss, postcss-preset-env, postcss-html, autoprefixer, globals and `@types/react*` bumps

### Fixed

- Tag archives: only 10 of 62 non-empty tags were built, because `terms` was queried without `first`. Every URI and taxonomy query now walks the cursor, and empty terms are skipped
- Category archive pagination showed a different total on every page ("Page 1 of 7", then "Page 2 of 6") and no pagination at all on the last page. Category and tag archives now use offset pagination through `getPostsByTerm`, like the homepage
- Duplicate pages: `/category/<slug>/page/N` and `/<slug>/page/N` were both built for every category, and `/page/` duplicated `/`. One route, `[...uri]/page/[page]`, now builds archive pages from each term's WordPress URI
- A WordPress outage during a build no longer publishes placeholder content ("Example Post 1"). API failures abort production builds; the sample-data fallbacks apply in development only, or when a build that is never deployed opts in with `ALLOW_PLACEHOLDER_CONTENT=true` (CI does so when the WordPress secrets are not set)
- Web Vitals were never reported in production — `initWebVitals()` ran only when the dev-only panel was opened. The layout now starts reporting when `PUBLIC_ANALYTICS_ENDPOINT` is set
- Old service-worker caches were never deleted: cleanup matched the template's placeholder prefix rather than the generated one
- `A11yManager` doubled its event listeners on every client-side navigation
- Disqus never received its thread configuration, so threads keyed by the WordPress plugin's identifier did not match their posts; `embed.js` was also re-appended on every navigation
- Structured data (WebSite, BlogPosting, breadcrumbs) and the preconnect hint pointed at the WordPress backend host instead of the public site
- Social previews used a relative SVG (`/favicon.svg`) as `og:image`. The `ogImage` setting is now honoured, with a 1200×630 `public/og-image.png` default, and all image URLs are absolute
- Post pages rendered two `<main>` elements and two `<h1>`; the logo is now the `<h1>` on the homepage listing only
- The homepage intro appeared on paginated category and tag pages
- `/api/revalidate` only rate-limited requests that had already passed the token check. Every request now counts, the token comparison is constant-time, and malformed bodies return 400
- Post dates were localised on the first page only, and `<time datetime>` lacked a time zone
- Contact form labels were hidden from screen readers as well as from view
- The dark-mode toggle was hidden on a dark OS and a saved light preference was overridden on every load
- `.astro` files are parsed and linted by ESLint; `eslint.config.js` pointed at a parser export that does not exist
- The offline page loaded `/logo.png`, which does not exist

### Removed

- Eight test files that asserted on classes defined inside the test itself, or on mocks of the module under test
- `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `cross-fetch`, `autoprefixer` and `postcss-cli` — unused
- The `category/[slug]/page/[page]`, `tag/[slug]/page/[page]` and `[slug]/page/[page]` routes, replaced by `[...uri]/page/[page]`
- `getPostsByCategory`, replaced by `getPostsByTerm`
- Dependabot `ignore` rules for `eslint-plugin-astro` and `astro-eslint-parser`
- The `sharp` override — `astro` and `ipx` now both require a patched `sharp` on their own
- Both `image-size` entries from the `audit:ci` allowlist, which is now empty — `@netlify/dev-utils` no longer depends on `image-size`

### Security

- `npm audit` reports 0 vulnerabilities, down from 45. Most were cleared by the upgrades themselves; the rest by three `overrides` for transitive dependencies of `@astrojs/netlify` that have no patched release in the range it asks for: `tar` `^8.1.3`, and `minimatch` `^11.0.10` / `glob` `^14.0.7` scoped to `@netlify/zip-it-and-ship-it` and `readdir-glob`

## [1.5.0] - 2026-08-10

Two framework majors (Astro 7, ESLint 10), a Web Vitals correctness fix for
client-side routing, and a rebuilt CI security gate.

### Added

- `scripts/audit-ci.js` and the `audit:ci` npm script — a CI security gate that runs `npm audit --omit=dev` against an explicit advisory allowlist. Each entry carries a reason and an expiry date, and an expired entry fails the build, so an advisory with no upstream patch can be documented and revisited instead of silencing the audit wholesale or downgrading the dependency that pulls it in
- `reportSoftNavs` Web Vitals reporting (opt-in as of web-vitals v6), so metrics are collected on every `<ClientRouter />` navigation rather than only the initial page load
- `EXPECTED_METRIC_COUNT` / `METRICS_TIMEOUT_MS` constants and a `getMetricPath()` helper in `src/lib/webVitals.ts`
- Dependabot `ignore` rules for `eslint-plugin-astro` and `astro-eslint-parser`, both held at 1.x, so it stops opening weekly PRs that cannot pass CI

### Changed

- Migrated to Astro 7 — `astro` 6.3.5 → 7.2.0, `@astrojs/netlify` 7 → 8, `@astrojs/react` 5 → 6, and the `vite` override 7.3.2 → 8.0.13
- Migrated to ESLint 10 — `eslint` 9.39.4 → 10.8.1 and `@eslint/js` 9 → 10; `eslint.config.js` required no changes
- `web-vitals` 5 → 6; `src/lib/webVitals.ts` now uses the library's `MetricType` and `ReportOpts` types instead of untyped callback parameters
- Web Vitals metrics attribute to the path in `metric.navigationURL` rather than `window.location.pathname`, which is unreliable once a metric can arrive after the visitor has navigated away
- `getWebVitalsMetrics()` counts distinct metric names instead of callback invocations, and resolves on a 5s deadline as well as on completion
- CI's `npm audit --production` step replaced by `npm run audit:ci` (also drops the flag npm has deprecated in favour of `--omit=dev`)
- `overrides` pruned from 12 entries to 3 (`sharp`, `vite`, and an `eslint-plugin-import` → `eslint` peer fix)
- `actions/checkout` and `actions/setup-node` 6 → 7
- Dependency bumps: `react` / `react-dom` 19.2.6 → 19.2.8, `tailwindcss` and `@tailwindcss/vite` 4.3.0 → 4.3.3, `@testing-library/jest-dom` 6 → 7, `postcss-html` 1 → 2, `vitest` 4.1.6 → 4.1.10, `typescript-eslint` 8.59.4 → 8.66.0, `stylelint` 17.11.1 → 17.14.1, `prettier` 3.8.3 → 3.9.6, `@astrojs/sitemap` 3.7.2 → 3.7.3, `@fortawesome/*` 7.2.0 → 7.3.1, plus commitlint, postcss, cssnano, globals, lint-staged and autoprefixer patch bumps
- Regenerated service worker; cache keys move to `matijaculjak-com-*-v20260810`

### Fixed

- Web Vitals are now reported across soft navigations. With `<ClientRouter />` handling most navigations, only the first page of a session was ever measured
- `getWebVitalsMetrics()` no longer resolves with a partial result. It decremented a counter per callback, but CLS fires repeatedly as shifts accumulate and every metric re-reports per soft navigation, so five invocations did not mean five distinct metrics. It also had no deadline, so it could never settle when INP never arrived (no interaction) — it now resolves with whatever it has after 5s

### Removed

- `eslint-plugin-react` — declared in `devDependencies` but never imported by `eslint.config.js` and referenced nowhere else. Its `eslint ^9.7` peer cap made it look like a hard ESLint 10 blocker; it was dead weight
- 8 `overrides` entries verified to have no effect on resolution: `lodash` and `uuid` (no longer in the dependency tree at all), `yaml`, the four `@opentelemetry/*` entries, and the scoped `esbuild` overrides under `@netlify/edge-bundler` and `@netlify/zip-it-and-ship-it`. All now resolve at or above their floors naturally — removing them left `package-lock.json` byte-identical

### Security

- `sharp` held at `>=0.35.0` via `overrides`. `@netlify/images` → `ipx` declares `sharp: ^0.34.3`, which resolves to a build inheriting libvips CVE-2026-33327, CVE-2026-33328, CVE-2026-35590 and CVE-2026-35591
- CI now fails on any production advisory except two allowlisted `image-size` DoS advisories, GHSA-w3rx-r6r6-pgpr and GHSA-5p2g-fcmc-qvqq. Neither has a patched release at any version, and neither is reachable here: the only import sits in `@netlify/dev-utils`'s test helpers, and `@netlify/blobs` imports just `HTTPServer` from that module. The allowlist entries expire 2026-11-30

### Documentation

- `ESLINT.md` recording the ESLint 10 migration, why `eslint-plugin-astro` and `astro-eslint-parser` are pinned, and a watch list of upstream signals that unblock each pin
- README points at `ESLINT.md` from the linting section

### Known limitations

- `.astro` files are not linted by ESLint. `astro-eslint-parser@1.4.0` depends on the old Go `@astrojs/compiler`, while Astro 7 moved to the Rust compiler, so parsing fails on every `.astro` file. The fix needs `astro-eslint-parser@3.x`, which is gated behind `eslint-plugin-astro@3.x` and an unsatisfiable `eslint-plugin-jsx-a11y` peer set. CSS inside `.astro` files is still linted by Stylelint

## [1.4.0] - 2026-05-19

### Added

- `getTopLevelTaxonomies()` GraphQL helper that returns category and tag slugs with post counts in a single round-trip (replaces N+1 `getNodeByURI` calls in `[slug]/page/[page]` static-path generation)
- `node` prop on `MainLayout` and `Footer` so the resolved WordPress node is passed down from each page instead of being re-fetched per component
- `src/templates/` directory for build-time template sources (`offline.html`, `seo.md`); generated outputs are now gitignored and regenerated on every build
- `predev` and `prepreview` npm scripts so branding-generated files always exist before Astro starts
- `MANIFEST_LOGO_SEARCH` environment variable to parametrize the PWA manifest media lookup (replaces a hardcoded site-specific search term in `fix-manifest.js`)
- `public/robots.txt`
- `scripts/debug/` directory housing the relocated WordPress / API connectivity scripts plus a README
- Service worker `SW_SET_DEBUG` postMessage hook for toggling debug logging from a client page

### Changed

- `getNodeByURI` no longer hardcodes `bypassCache = true`; the in-memory cache TTL governs freshness for build and runtime alike
- Per-taxonomy paginated routes (`category/[slug]/page/[page]`, `tag/[slug]/page/[page]`, `[slug]/page/[page]`) now use real post counts to generate only the pages that actually exist, instead of a fixed 1..5 sweep
- `Pagination` computes its own `lastPage` defensively and suppresses "Next" on the final page (was reading a hardcoded `lastPage: 10` placeholder)
- `PostCard` strips HTML before slicing the excerpt so the preview isn't dominated by raw markup
- `PostMeta` server-renders dates in deterministic `en-US` long form and rehydrates the date to the visitor's locale via a small client script
- `Navigation` matches the active link using a normalized `Astro.url.pathname` check (handles trailing slashes; no longer relies on a brittle substring match against `Astro.params.uri`)
- `index.astro` fetches `readingSettingsPostsPerPage` so the homepage page-size and pagination math agree with `/page/2/`
- `process-templates.js` reads from `src/templates/` and writes to canonical (gitignored) locations instead of mutating source-controlled files
- `netlify.toml` runs `npm run build` so `build:branding`, `fix-manifest`, and `generate-service-worker` execute in CI
- `lint:js` covers root-level `*.js` and `scripts/**` in addition to `src/**`
- `postcss.config.cjs` gates `cssnano` on `NODE_ENV === "production"` so dev HMR isn't slowed by minification
- `.nvmrc` pinned to `v24` (LTS) instead of `v25.2.1`
- README Node and Astro badges read versions live from npm so they don't drift
- `test-manifest.js` and `test-api-route.js` moved to `scripts/debug/`; the originals at the repo root are stubs that print "MOVED" and exit non-zero

### Fixed

- `/api/revalidate` and `/api/manifest.json` ship as real server functions (`export const prerender = false`); with `output: "static"` they were previously prerendered, so the revalidate POST handler was never deployed
- Service worker no longer calls `localStorage.getItem` — unavailable in worker scope, it threw a `ReferenceError` and aborted SW activation in non-dev origins
- Eliminated three duplicate `getNodeByURI` calls per page render (page + `MainLayout` + `Footer` now share a single fetch)
- Removed `Astro.redirect("/404")` from every prerendered route; it produced an HTML meta-refresh under `output: "static"` instead of a real 404. Unknown URIs are filtered upstream in `getStaticPaths`; the residual edge case sets `Astro.response.status = 404` with an inline fallback
- `Header` demotes the homepage tagline from `<h1>` to `<h2>` so the page has a single top-level heading (the logo `<h1>` stays)
- `Navigation` guards against an empty primary menu so `menus.nodes[0]` doesn't throw
- `MainLayout` no longer emits an empty `<title>` after `<SEO />` (was producing two `<title>` elements)
- Removed the silently-ignored `viewTransitions` block from `astro.config.mjs` (View Transitions are configured by `<ClientRouter />` in `MainLayout`)

### Removed

- Unused `NewsletterSignup` content-collection component (no importers; the previous body destructured `component.data.data` incorrectly and would have thrown if used)

### Documentation

- `src/templates/README.md` documenting the new template sources
- `scripts/debug/README.md` for the relocated debug scripts

## [1.3.0] - 2026-03-12

### Added

- `centered` prop on `PostMeta` to apply `justify-center` only on single post template

### Changed

- Migrated to Astro 6.0 with Content Layer API, Zod 4, and Vite 7
- Updated content collections to use `glob()` loaders and `astro/zod`
- Replaced `entry.slug` with `entry.id` and `page.render()` with `render(page)`
- Removed `manualChunks` for Astro 6 / Vite 7 compatibility
- Standardized error logging to use template literals across api, fix-manifest, revalidate, Web Vitals, and service worker scripts
- Regenerated web app manifest and service worker

## [1.2.0] - 2026-03-09

### Added

- JSON-LD structured data for posts and breadcrumbs
- Fetch timeout and retry handling for WordPress API requests
- Pagination support for `getAllUris`
- Fallback banner when cached settings or navigation data is shown
- Expanded test coverage for API error paths, `getAllUris`, and revalidation flows

### Changed

- Migrated more component styling to Tailwind utilities and shared design tokens
- Consolidated shared constants into `constants.json` as a single source of truth
- Refined single post, navigation, footer, pagination, and related UI styling
- Updated project docs for environment setup, Node engine requirements, required WordPress plugins, and styling architecture
- Updated the declared Node.js version requirement in `package.json`
- Upgraded dependencies and migrated related tooling and config files
- Updated header intro copy
- Stopped rendering the post modified datetime
- Bumped the package version to `1.2.0`
- Marked the package as publishable by setting `private` to `false`
- Regenerated the web app manifest
- Refreshed generated service worker cache names and build timestamp

### Fixed

- Improved navigation accessibility and burger icon alignment
- Return a 404 page when a WordPress node is missing
- Improved stale-cache behavior for settings and navigation fallbacks
- Fixed 404 image handling, revalidate build hook setup, and Astro site environment usage
- Switched newsletter signup to Netlify Forms and removed service worker sync to unavailable APIs

### Security

- Documented `REVALIDATE_TOKEN`
- Added rate limiting for the revalidation endpoint
- Avoided logging secrets in revalidation flows

### Documentation

- Bumped LICENSE copyright to 2026

## [1.1.0] - 2025-12-05

### Added

- GitHub Actions CI/CD pipeline for automated testing and building
- GitHub Actions dependency review workflow for security scanning
- Pull request template for standardized PR descriptions
- EditorConfig for consistent coding styles across editors
- Prettier configuration file (.prettierrc) with Astro plugin support
- Husky for automated git hooks
- lint-staged for running linters on staged files only
- commitlint for enforcing conventional commit messages
- Status badges in README (CI, License, Node version, Astro version)
- CSS custom properties in variables.css
- Native CSS stylesheets (styles.css, view-transitions.css)
- Netlify reCAPTCHA integration to contact form
- .nvmrc file for Node.js version specification

### Changed

- Migrated from SCSS to native CSS
- Removed sass, postcss-scss, and stylelint-config-recommended-scss dependencies
- Converted all SCSS variables to CSS custom properties
- Updated all components to use standard CSS instead of SCSS
- Updated README with comprehensive badges and improved formatting
- Upgraded all dependencies to latest versions:
  - Astro 5.16
  - React 19.2
  - FontAwesome v7
  - Vitest v4
  - Web Vitals v5
- Applied Prettier formatting across the entire codebase

### Fixed

- Pagination now fetches all posts for correct page count generation

### Removed

- SCSS preprocessor and related dependencies (sass, postcss-scss, stylelint-config-recommended-scss)
- SCSS files (variables.scss, rem.scss, view-transitions.scss, styles.scss)

## [1.0.0] - 2025-12-04

### Added

- Static site generation with Astro
- WordPress headless CMS integration via GraphQL
- Dark mode support (respects system preferences)
- SEO metadata control
- Dynamic routing for WordPress content
- PWA support with service worker
- Web Vitals monitoring
- Comprehensive test suite (46 tests)
- Contact form with spam protection
- Post pagination
- Featured images support
- Author information display
- View Transitions API support

### Changed

- Switched to static site generation
- Updated CSS color syntax to modern format
- Switched logo from PNG to SVG

[unreleased]: https://github.com/mladimatija/wp-graphql-astro/compare/v1.7.0...HEAD
[1.7.0]: https://github.com/mladimatija/wp-graphql-astro/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/mladimatija/wp-graphql-astro/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/mladimatija/wp-graphql-astro/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/mladimatija/wp-graphql-astro/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/mladimatija/wp-graphql-astro/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/mladimatija/wp-graphql-astro/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/mladimatija/wp-graphql-astro/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/mladimatija/wp-graphql-astro/releases/tag/v1.0.0
