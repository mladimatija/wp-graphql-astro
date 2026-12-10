# Headless WordPress with Astro and GraphQL

[![CI](https://github.com/mladimatija/wp-graphql-astro/actions/workflows/ci.yml/badge.svg)](https://github.com/mladimatija/wp-graphql-astro/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node Version](https://img.shields.io/node/v/astro)](https://nodejs.org)
[![Astro](https://img.shields.io/npm/v/astro?label=astro&logo=astro&logoColor=white&color=FF5D01)](https://www.npmjs.com/package/astro)

The code behind [matijaculjak.com](https://matijaculjak.com): a static [Astro](https://astro.build/) site that reads its content from WordPress over GraphQL.

## What's Inside

- Static output; no client-side framework is shipped
- Every WordPress post and page gets a route, and so does every category and tag that has posts, with paginated archives
- A homepage, projects, about and contact pages laid out in the repo
- A post series page with a route map and per-post progress (the trail diary)
- Dark mode that follows the system until the visitor chooses
- JSON-LD and a generated social preview image per post
- Installable, with visited pages readable offline
- Self-hosted fonts
- Local markdown pages alongside the WordPress ones
- Web Vitals reporting, plus a panel in development
- CI: type check, lint, tests and a smoke test of the built site

## Requirements

### WordPress Setup

WordPress needs these plugins:

- [WPGraphQL](https://www.wpgraphql.com/docs/introduction) - GraphQL API for WordPress
- [WPGraphQL Offset Pagination](https://github.com/valu-digital/wp-graphql-offset-pagination) - Required for `getPosts()` (post listing pagination)
- [Total Counts for WPGraphQL](https://github.com/builtbycactus/total-counts-for-wp-graphql) - Post count support
- [WPGraphQL Next-Previous Post](https://github.com/valu-digital/wp-graphql-next-previous-post) - Post navigation
- [JAMstack Deployments](https://github.com/crgeary/wp-jamstack-deployments) (optional) - Trigger rebuilds from WordPress

Post listings use offset pagination (via the plugin above); queries that enumerate every URI use WPGraphQL's cursor-based pagination.

### Environment Variables

Create a `.env` file with:

```env
WORDPRESS_API_URL=https://yoursitename.com/graphql
PUBLIC_SITE_URL=https://yoursitename.com
PUBLIC_DISQUS_EMBED_URL=https://siteid.disqus.com/embed.js
PUBLIC_X_SHARE_USER=your_x_handle
REVALIDATE_TOKEN=your-secret-token # Optional - for webhook-triggered revalidation (/api/revalidate)
# Optional - for private/protected GraphQL (Basic Auth):
# WP_APP_USERNAME=your_wp_username
# WP_APP_PASSWORD=your_application_password
PUBLIC_ANALYTICS_ENDPOINT=https://your-analytics-endpoint.com/collect # Optional - for Web Vitals data
PUBLIC_DEBUG=true # Optional - enable verbose logging in development
```

**Builds fail when WordPress is unreachable.** A production build aborts rather than publish sample posts, which keeps the previous deploy live. For a build that is never deployed and has no backend (CI on a fork, for example), set `ALLOW_PLACEHOLDER_CONTENT=true` to build with placeholder content instead; the CI workflow does this automatically when the `WORDPRESS_API_URL` secret is not set.

**Production:** Set `PUBLIC_SITE_URL` in your production environment (e.g. Netlify env vars). The Astro config uses it for `site`, so the sitemap integration can generate correct absolute URLs; if it is unset, the sitemap may be skipped or have wrong links.

## Getting Started

```bash
cp .env.example .env   # then fill in the WordPress URL and site URL
npm install
npm run dev
```

`npm run build` builds the site and `npm run preview` serves the result.

## Project Structure

```
src/
├── components/        # UI components
│   ├── __tests__/     # Component tests
│   ├── content-collections/ # Components for local content
│   ├── templates/     # Content type templates (Single, Archive)
│   ├── SiteHeader.astro, SiteFooter.astro  # Shared by every page
│   ├── PostList.astro, ProjectList.astro   # Lists of posts and projects
│   └── Trail*.astro   # Trail diary: route map, progress bar
├── content/           # Content collections
│   ├── authors/       # Author information
│   ├── components/    # Reusable content components
│   ├── config/        # Site configuration (seo.md)
│   └── pages/         # Local markdown pages
├── assets/            # Images resized at build time (photos/, projects/),
│                      # and topo.svg, the contour lines behind the bands
├── data/              # Generated data (cldt-route.json, the trail's line)
├── layouts/           # MainLayout, the one layout every page uses
├── lib/               # API client, pagination, social images, Web Vitals,
│   │                  # projects, trail diary helpers, local routes
│   └── __tests__/
├── pages/             # Astro pages and routes
│   ├── index.astro              # Homepage
│   ├── projects.astro, about.astro, contact.astro  # Pages laid out here
│   ├── cldt.astro               # The trail diary as a series
│   ├── writing/index.astro      # The post archive
│   ├── writing/page/[page].astro # Pages 2..N of the post archive
│   ├── [...uri].astro           # Every other WordPress post, page, category and tag
│   ├── [...uri]/page/[page].astro # Pages 2..N of category and tag archives
│   ├── og/[...slug].jpg.ts      # Social preview image per post
│   ├── manifest.json.ts         # Web app manifest
│   ├── service-worker.js.ts     # Serves src/service-worker.js
│   ├── offline.astro            # Offline fallback page
│   ├── api/                     # Server endpoints (revalidate)
│   └── local/                   # Local content routes
├── service-worker.js  # Service worker source
└── styles/            # Shared design tokens and global styles
    ├── variables.css       # Source of truth for CSS custom properties
    ├── reset.css           # The reset and base cascade layers
    ├── layout.css          # Colour scheme, header, footer, theme switch
    ├── pages.css           # Page content: lists, posts, forms, the trail diary
    ├── view-transitions.css # View Transitions API
    └── styles.css          # Entrypoint: layer order, the files above, CMS styles

scripts/
├── build-cldt-route.mjs    # Regenerates src/data/cldt-route.json
└── build-topo.mjs          # Regenerates src/assets/topo.svg
```

`npm run build` is just `astro build`: the manifest, service worker, offline page
and social images are ordinary prerendered routes, not post-build scripts.

## Routing and Templates

`[...uri].astro` renders everything WordPress serves. `getAllUris` lists the paths at build time, `getNodeByURI` fetches each one, and its type (post, page, category or tag) picks the template. `[...uri]/page/[page].astro` builds the later pages of category and tag archives.

### Pages laid out in this repo

A few addresses that exist in WordPress are rendered by their own route file instead of the catch-all, so they can have their own layout:

| Address      | Route file                 | Where the content comes from                              |
| ------------ | -------------------------- | --------------------------------------------------------- |
| `/`          | `src/pages/index.astro`    | Written in the file; latest posts from WordPress          |
| `/projects/` | `src/pages/projects.astro` | `src/lib/projects.ts`                                     |
| `/about/`    | `src/pages/about.astro`    | Text and photo from the WordPress page; facts in the file |
| `/contact/`  | `src/pages/contact.astro`  | Intro from the WordPress page; the form from the repo     |
| `/cldt/`     | `src/pages/cldt.astro`     | Posts in the WordPress `cldt` category                    |

`src/lib/routes.ts` lists those addresses (`LOCAL_ROUTES`); the catch-all routes skip them so each is built once. The WordPress pages behind `/projects/` and the `cldt` category archive are no longer rendered.

The post archive is at `/writing/` and `/writing/page/N/`. The trail diary is left out of it and of the homepage list (`getPosts` takes a category to leave out); page 1 links to the series page instead. `netlify.toml` redirects the old `/page/N/` and `/cldt/page/N/` addresses.

To add support for custom post types:

1. Add a GraphQL fragment for your post type in `api.ts`, and its type to the `WordPressNode` union
2. Create a template component in the `templates` directory
3. Render it for the new `__typename` in `[...uri].astro`

### Categories and tags

Each post links its categories in the meta line (date, reading time) and lists its tags at the end; both link to the archive pages. `Uncategorized` is left out. Only the categories and tags that posts are in get an archive. The list is taken from the posts, because WordPress's own count also counts pages, so a tag that is only on a page would get an empty archive.

## Configuration

### Global Configuration

Settings are stored in `src/content/config/seo.md`:

```md
---
defaultTitle: "WP GraphQL Astro"
titleTemplate: "%s | WP GraphQL Astro"
description: "A modern headless WordPress implementation using Astro and GraphQL"
siteUrl: "https://wp-graphql-astro.netlify.app"
ogImage: "/og-image.png"
xHandle: "@wpgraphql"
xCardType: "summary_large_image"
lang: "en"
showFeaturedImages: true
showFeaturedImagesOnPostCard: true
---
```

### Available Configuration Options

| Option                         | Type    | Description                                                                          |
| ------------------------------ | ------- | ------------------------------------------------------------------------------------ |
| `defaultTitle`                 | string  | Default page title                                                                   |
| `titleTemplate`                | string  | Format for page titles                                                               |
| `description`                  | string  | Default meta description                                                             |
| `siteUrl`                      | string  | Base URL of the website                                                              |
| `ogImage`                      | string  | Social preview image for pages without a featured image (a raster file in `public/`) |
| `xHandle`                      | string  | X handle for cards                                                                   |
| `xCardType`                    | string  | X card format                                                                        |
| `lang`                         | string  | Language of the interface, set on `<html lang>` (default `en`)                       |
| `showFeaturedImages`           | boolean | Show featured images on single posts/pages                                           |
| `showFeaturedImagesOnPostCard` | boolean | Show featured images on post listings                                                |

## Pagination

Post listings — the writing archive and category/tag archives — use offset pagination on the root `posts` connection, so any page can be fetched directly and `pageInfo.total` is the same on every page:

```graphql
posts(where: { categoryName: $slug, offsetPagination: { offset: $offset, size: $first } })
```

"Fetch everything" queries that enumerate URIs for static paths walk WPGraphQL's cursor (`first`/`after`) 100 nodes at a time. Previous/next URLs are built by `src/lib/pagination.ts`.

## Data Fetching

### WordPress GraphQL API

All queries are in `src/lib/api.ts`:

- `getNodeByURI`: one post, page, category or tag
- `getAllUris`: every path, for static generation
- `getPosts`/`getPostsByTerm`: a page of posts
- `settingsQuery`/`navQuery`: site settings and the primary menu

### Astro Content Collections

Local content lives in Content Collections:

- `pages` - Local markdown pages
- `authors` - Author info
- `components` - Reusable content bits
- `config` - Site settings (`seo.md`)

## Styling

The site is styled with plain, modern CSS: no framework and no utility classes.

- **`variables.css`** - Source of truth for design tokens: colours, typography, motion. The semantic colours are `light-dark()` pairs, so one token serves both themes
- **`reset.css`** - Two cascade layers: `reset` evens out browser defaults, `base` sets the defaults for bare elements (body type, link colour)
- **`layout.css`** - What every page shares: the colour scheme, the colour roles (`.tone-*`), the header, the footer and the theme switch
- **`pages.css`** - Page content, under the `.page` body class: lists, posts, WordPress page text, the contact form, the trail diary
- **`styles.css`** - The entrypoint. It declares the layer order, imports the files above, and holds the rules for CMS-rendered HTML (captions, galleries) and the loading spinner
- **`view-transitions.css`** - View Transitions API support

Rule of thumb:

- Give an element a class and style it in `pages.css` (or `layout.css` for the header and footer)
- Keep shared values in `variables.css`
- Hover effects use one timing, `--hover-transition`
- Colour comes from a tone class, not a hard-coded colour (see below)
- Only `reset.css` is layered. Everything else is unlayered and therefore wins over it whatever its specificity, so a page rule never has to out-specify a default

The CSS uses cascade layers, nesting, `light-dark()`, `:where()`, `:is()`, `color-mix()` and logical properties. `postcss-preset-env` still runs over it, with three of its polyfills turned off in `postcss.config.cjs` because the features are used natively: cascade layers (the polyfill breaks their order across files), `light-dark()` (the polyfill inlines custom properties at build time, which bakes in the wrong colour where a rule sets one locally) and `:is()` (the polyfill can only warn about the selectors it cannot rewrite).

### Colour

Six accents (orange, red, yellow, green, blue, violet) live in `variables.css`, each as two tokens: the plain one is a fill, and anything written on a fill uses `--color-on-accent`; the `-text` one is for coloured text on the page and keeps 4.5:1 or better on the background, in both themes.

Components never name an accent. They paint with `--tone` and write with `--tone-text`, and a `.tone-orange`, `.tone-green` (and so on) class on them or an ancestor decides which accent that is. The default, on the body, is red, the colour of the trail markers.

- **Bands** - `.band` puts a tint of the tone behind a section, out to both edges of the window; `.band-contours` adds contour lines over it, in `--contour` (the tone by default). The lines are drawn by `src/lib/topo.ts` into `src/assets/topo.svg` (`node scripts/build-topo.mjs`; a test fails while the two disagree), which the CSS uses as a mask so the lines take any colour
- **Headings** - A section's heading (`.block-label`) carries a ring in its tone, after the blazes painted on Croatian trails
- **Cards, buttons, chips** - A 2px outline in the text colour and a hard offset shadow; cards and buttons lift on hover and press in on click
- **Pages** - Each page head is a band in the colour of its menu item: Projects blue, Writing orange, About green, Contact violet. Posts are orange like Writing, or green in the trail diary; trail sections use the map's own green, cyan and red. `SiteHeader.astro` colours the menu by the page each link opens, so the two match in any menu order

The footer is dark in both themes: it sets `color-scheme: dark`, so every `light-dark()` colour inside it resolves to its dark value.

### Dark mode

The theme is a `data-theme` attribute on `<html>` (`light` or `dark`). `layout.css` turns it into the CSS `color-scheme`, which the `light-dark()` colour tokens in `variables.css` follow. Without JavaScript the attribute is absent and the page follows the system setting.

`ThemeScript.astro`, in `<head>`, sets the attribute before first paint — the visitor's saved choice, otherwise the system preference — and `ThemeToggle.astro`, in the footer, is the switch that changes and saves it.

### Fonts

Bricolage Grotesque (headings, titles and figures), Open Sans (everything else) and Lora (the body of posts) are configured under `fonts` in `astro.config.mjs`. Astro downloads them at build time and serves them from the site, so pages make no request to Google Fonts.

## Projects

`src/lib/projects.ts` is a hand-written list: a name, a one-line description, what kind of thing it is, the card's colour (`tone`), the repository, and optionally a live link and a screenshot from `src/assets/projects/`. Screenshots are resized to WebP at build time. A project without one can show the trail map (`showTrailMap`) or a large character (`glyph`) instead. Its order is the display order. `/projects/` shows all of it and the homepage the first `HOMEPAGE_PROJECT_COUNT`.

## The Trail Diary

Posts in the WordPress `cldt` category form a series, shown at `/cldt/` in walking order and grouped into the trail's three sections.

- **Stages come from post titles.** A title such as `CLDT: Biokovo (dan 87 – 88) (1922.31 – 1991.54 km)` gives the days and the kilometre marks (`parseStage` in `src/lib/cldt.ts`). A post in the category without the kilometre bracket is listed before or after the stages, by date
- **Each stage post shows where it is**: its days and kilometres, a progress bar and a thumbnail map (`TrailProgress.astro`)
- **The map is drawn from `src/data/cldt-route.json`**: Croatia's outline, the trail's line and the section boundaries. The file is generated from a checkout of [cldt-map](https://github.com/mladimatija/cldt-map) and committed, so a build never needs that repository:

  ```bash
  node scripts/build-cldt-route.mjs ../cldt-map
  ```

  The data derives from OpenStreetMap, which the series page credits. It is today's route, which is slightly longer than the one walked in 2019, so stages are placed by their share of the trail and their positions are approximate

## Making It Your Own

The WordPress-driven parts adapt to any site, but some of the repo is the author's own content. To reuse it, change or remove:

- `src/components/SiteFooter.astro` (profile links). The header and footer take the site name from the WordPress settings and the links from its primary menu
- `src/pages/index.astro` (the introduction, the photo in `src/assets/photos/` and the badges under it), `about.astro`, `contact.astro` and `projects.astro`, and `src/lib/projects.ts`
- The trail diary: `src/pages/cldt.astro`, `src/components/Trail*.astro`, `src/lib/cldt.ts`, `src/lib/cldtRoute.ts`, `src/data/cldt-route.json` and `scripts/build-cldt-route.mjs`
- `src/lib/routes.ts`, so the catch-all routes render the WordPress pages again
- `src/lib/lang.ts`, which tells Croatian posts from English ones to label them and set their `lang`

## Deployment

On Netlify: connect the repo, set the environment variables, and use `npm run build` with `dist` as the publish directory. Netlify's image CDN is turned off in `astro.config.mjs`; images are resized during the build instead.

Another host needs its own adapter in `astro.config.mjs`, plus replacements for the two things that are Netlify's: the contact form and the redirects in `netlify.toml`.

## Development Workflow

- Development: `npm run dev`
- Format code: `npm run format` (check only: `npm run format:check`)
- Lint code: `npm run lint`
- Type-check: `npm run typecheck`
- Build: `npm run build`
- Smoke-test the build: `npm run check:dist`

`check:dist` walks `dist/` after a build and fails on broken internal links or
images, pages without exactly one `<h1>` and `<main>`, the same page built under
two URLs, and sitemap entries with no page behind them. CI runs all of the above.

Linting runs ESLint 10 and Stylelint. See [ESLINT.md](ESLINT.md) for the
ESLint 10 migration notes and the `eslint-plugin-astro` 3.x setup. `.astro`
files are linted along with JS and TS.

## Testing

Tests run with Vitest:

```bash
npm run test
npm run test:watch
npm run test:coverage
```

- `/src/components/__tests__/` - `.astro` components rendered through Astro's container API
- `/src/lib/__tests__/` - the GraphQL client (against a mocked `fetch`), pagination helpers, the trail diary's title parser and route geometry, and post language detection
- `/src/pages/api/__tests__/` - the revalidate endpoint

Vitest uses Astro's own Vite config (`getViteConfig`), so a test can import an
`.astro` file or an `astro:*` module directly. Tests should import the code they
cover; a test that re-implements the logic inside the test file proves nothing.

## Web Vitals Monitoring

In development a panel in the corner shows the page's LCP, CLS, FCP, TTFB and INP with their ratings. It is controlled by `MainLayout`'s `showWebVitals` prop, which defaults to on in dev.

Reporting is separate: set `PUBLIC_ANALYTICS_ENDPOINT` and the layout sends every metric there in production (see [Sending Data to Analytics](#sending-data-to-analytics)).

## Constants and Logging

`src/lib/constants.ts` holds the default app name, description and theme colours (used when WordPress cannot be reached in development) and the `log` utility:

```typescript
import { log } from "../lib/constants";
log.debug("Detailed information for debugging");
log.info("General information about operation");
log.warn("Warning that might need attention");
log.error("Critical error that requires action");
```

Logs show in dev by default and are hidden in production unless you set `PUBLIC_DEBUG=true`. Errors always show.

### Sending Data to Analytics

Add your analytics endpoint to `.env`:

```env
PUBLIC_ANALYTICS_ENDPOINT=https://your-analytics-service.com/collect
```

In production, set it in the host's environment. The payload is built in `src/lib/webVitals.ts` and sent with `navigator.sendBeacon()`, falling back to `fetch()`.

## PWA Configuration

Three prerendered routes make the site installable and readable offline:

- **`/manifest.json`** (`src/pages/manifest.json.ts`) — name and description come from the WordPress site settings through the same API client as the rest of the build; colours come from `constants.ts`; the icons are the PNGs in `public/`.
- **`/service-worker.js`** (`src/pages/service-worker.js.ts`) — serves `src/service-worker.js` with a cache prefix taken from the site's hostname and a version taken from the build time, so every deploy starts with fresh caches and the worker deletes the old ones.
- **`/offline/`** (`src/pages/offline.astro`) — a self-contained page shown when a page that is not cached is requested offline. It lists the pages that are.

The service worker has three rules:

| Request                     | Strategy                                                             |
| --------------------------- | -------------------------------------------------------------------- |
| Pages                       | Network first; the cached copy, then the offline page, if that fails |
| `/_astro/*` (hashed assets) | Cache first                                                          |
| Other same-origin GETs      | Stale-while-revalidate                                               |

Requests to other origins, non-GET requests and `/api/*` are not intercepted. The worker is registered in production builds only.

### PWA Assets

In `/public`:

- `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` - app icons, generated from `logo.svg`
- `favicon.svg`, `logo.svg` - vector icon and logo
- `og-image.png` - default social preview image

## Social Preview Images

Every post gets a 1200×630 JPEG at `/og/<slug>.jpg`, used as its `og:image` and `twitter:image`. It is generated at build time by `src/lib/socialImage.ts`: the post's featured image (WordPress's "large" size), darkened, with the title, site name and date set over it. Posts without a featured image get the same card on a plain background.

Text is laid out with [satori](https://github.com/vercel/satori) and rasterised with sharp, using the Open Sans files from `@fontsource/open-sans`, so the result does not depend on the fonts installed on the build machine. If a featured image cannot be downloaded, the card is rendered without it rather than failing the build.

Pages that are not posts use their featured image, or the `ogImage` setting.

## Comments

Set `PUBLIC_DISQUS_EMBED_URL` to show Disqus under posts. The embed is loaded only when the comment section is about to scroll into view, and threads use the same identifier as the WordPress Disqus plugin (`<postId> <guid>`), so existing threads keep matching.

## API Routes

- `/api/revalidate` - Webhook endpoint for content updates. Set `REVALIDATE_TOKEN` and send it in the `x-revalidate-token` header with a POST body `{ "paths": ["/path"] }`; the endpoint is rate-limited per IP. If you set `NETLIFY_BUILD_HOOK_URL` (your Netlify build hook URL), a successful request will trigger a deploy; otherwise it only acknowledges the request and you rely on full rebuilds via git/CI.

## Forms

The **contact form** uses [Netlify Forms](https://docs.netlify.com/forms/setup/). Submissions are handled by Netlify; there is no custom API route for it.

| Form    | Component                          | Action     | Netlify form name |
| ------- | ---------------------------------- | ---------- | ----------------- |
| Contact | `src/components/ContactForm.astro` | `/success` | `contact-form`    |

Spam protection is a hidden honeypot field (`bot-field`) and, when enabled in Netlify, reCAPTCHA v2.

### Setup

To turn on reCAPTCHA, enable it under Site Settings → Forms in Netlify. Submissions appear in the Netlify dashboard under Forms. For a different backend, change the form's `action` and add the route or function it posts to.

## License

MIT. See [LICENSE](LICENSE).
