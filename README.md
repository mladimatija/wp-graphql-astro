# Headless WordPress with Astro and GraphQL

[![CI](https://github.com/mladimatija/wp-graphql-astro/actions/workflows/ci.yml/badge.svg)](https://github.com/mladimatija/wp-graphql-astro/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node Version](https://img.shields.io/node/v/astro)](https://nodejs.org)
[![Astro](https://img.shields.io/npm/v/astro?label=astro&logo=astro&logoColor=white&color=FF5D01)](https://www.npmjs.com/package/astro)

A headless WordPress site built with [Astro](https://astro.build/) and GraphQL. Fast, modern, and fully static.

## What's Inside

- Static site generation with Astro; no client-side framework is shipped
- WordPress as a headless CMS via GraphQL
- Dynamic routing for WordPress posts, pages, categories and tags
- Categories and tags on every post, linking to paginated archives
- Dark mode with a toggle (follows the system preference until you choose)
- SEO metadata, JSON-LD, and a generated social preview image per post
- View Transitions for smooth page changes
- PWA support: installable, visited pages readable offline
- Self-hosted fonts
- Content Collections for local/hybrid content
- Accessibility utilities
- Web Vitals reporting and a development panel
- Type checking, linting, tests and a smoke test of the built site in CI

## Requirements

### WordPress Setup

You'll need these WordPress plugins:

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

Copy the example env file and edit with your values, then install and run:

```bash
cp .env.example .env
# Edit .env with your WordPress URL, site URL, and any optional keys.

npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Project Structure

```
src/
├── components/        # UI components
│   ├── __tests__/     # Component tests
│   ├── content-collections/ # Components for local content
│   └── templates/     # Content type templates (Single, Archive)
├── content/           # Content collections
│   ├── authors/       # Author information
│   ├── components/    # Reusable content components
│   ├── config/        # Site configuration (seo.md)
│   └── pages/         # Local markdown pages
├── layouts/           # Main layout wrapper
├── lib/               # API client, pagination, social images, Web Vitals
│   └── __tests__/
├── pages/             # Astro pages and routes
│   ├── [...uri].astro           # Every WordPress post, page, category and tag
│   ├── [...uri]/page/[page].astro # Pages 2..N of category and tag archives
│   ├── page/[page].astro        # Pages 2..N of the homepage listing
│   ├── og/[...slug].jpg.ts      # Social preview image per post
│   ├── manifest.json.ts         # Web app manifest
│   ├── service-worker.js.ts     # Serves src/service-worker.js
│   ├── offline.astro            # Offline fallback page
│   ├── api/                     # Server endpoints (revalidate)
│   └── local/                   # Local content routes
├── service-worker.js  # Service worker source
└── styles/            # Shared design tokens and global styles
    ├── variables.css       # Source of truth for CSS custom properties
    ├── view-transitions.css # View Transitions API
    └── styles.css          # Tailwind entrypoint + global/CMS styles
```

`npm run build` is just `astro build`: the manifest, service worker, offline page
and social images are ordinary prerendered routes, not post-build scripts.

## Routing and Templates

The `[...uri].astro` component handles WordPress route paths with static pre-rendering:

1. At build time, `getAllUris` generates static paths for all content
2. For each path, the `[...uri].astro` component captures the URI
3. `getNodeByURI` fetches data from WordPress GraphQL
4. Content type is determined (Post, Page, Category, etc.)
5. The appropriate template is rendered
6. For categories and tags, pagination routes are also pre-generated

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
contentLang: "hr"
showFeaturedImages: true
showFeaturedImagesOnPostCard: true
---
```

### Available Configuration Options

| Option                         | Type    | Description                                                                                                |
| ------------------------------ | ------- | ---------------------------------------------------------------------------------------------------------- |
| `defaultTitle`                 | string  | Default page title                                                                                         |
| `titleTemplate`                | string  | Format for page titles                                                                                     |
| `description`                  | string  | Default meta description                                                                                   |
| `siteUrl`                      | string  | Base URL of the website                                                                                    |
| `ogImage`                      | string  | Social preview image for pages without a featured image (a raster file in `public/`)                       |
| `xHandle`                      | string  | X handle for cards                                                                                         |
| `xCardType`                    | string  | X card format                                                                                              |
| `lang`                         | string  | Language of the site chrome, set on `<html lang>` (default `en`)                                           |
| `contentLang`                  | string  | Language posts are written in, when it differs from `lang`; set on each post (WordPress pages keep `lang`) |
| `showFeaturedImages`           | boolean | Show featured images on single posts/pages                                                                 |
| `showFeaturedImagesOnPostCard` | boolean | Show featured images on post listings                                                                      |

## Pagination

Post listings — the homepage and category/tag archives — use offset pagination on the root `posts` connection, so any page can be fetched directly and `pageInfo.total` is the same on every page:

```graphql
posts(where: { categoryName: $slug, offsetPagination: { offset: $offset, size: $first } })
```

"Fetch everything" queries that enumerate URIs for static paths walk WPGraphQL's cursor (`first`/`after`) 100 nodes at a time. Previous/next URLs are built by `src/lib/pagination.ts`.

## Data Fetching

### WordPress GraphQL API

Data fetching is centralized in `src/lib/api.ts` with key functions:

- `getNodeByURI`: Fetches content based on URI
- `getAllUris`: Used for static path generation
- `getPosts`/`getPostsByTerm`: Fetch post collections
- `settingsQuery`/`navQuery`: Fetch site settings and navigation

### Astro Content Collections

Local content lives in Content Collections:

- `pages` - Local markdown pages
- `authors` - Author info
- `components` - Reusable content bits
- `config` - Site settings (`seo.md`)

## Styling

Styling uses Tailwind CSS v4 together with shared CSS custom properties:

- **`variables.css`** - Source of truth for design tokens such as colors, spacing, typography, shadows, and motion values
- **`styles.css`** - Tailwind entrypoint, base styles, and global rules that still need plain CSS (for example CMS-rendered HTML, pseudo-elements, runtime state classes, and keyframes)
- **`view-transitions.css`** - View Transitions API support

Rule of thumb:

- Prefer Tailwind utility classes in Astro templates for template-owned elements
- Keep shared tokens in `variables.css`
- Use plain CSS in `styles.css` only when utilities are not a good fit, such as:
  - content rendered through `set:html`
  - pseudo-elements
  - keyframes and animations
  - global runtime selectors (e.g, dark mode)

### Dark mode

The theme is a `data-theme` attribute on `<html>` (`light` or `dark`). The dark palette is the set of custom properties overridden under `[data-theme="dark"]` in `styles.css`, and Tailwind's `dark:` variant follows the same attribute.

An inline script in `MainLayout.astro` sets the attribute before first paint — the visitor's saved choice, otherwise the system preference — and `ThemeToggle.astro` is the switch that changes and saves it.

### Fonts

Open Sans and Lora are configured under `fonts` in `astro.config.mjs`. Astro downloads them at build time and serves them from the site, so pages make no request to Google Fonts.

## Deployment

Configured for Netlify out of the box:

1. Connect your repo
2. Build command: `npm run build`
3. Publish directory: `dist`
4. Add environment variables
5. Deploy

Works on other platforms too:

- **Vercel** - Swap in the Vercel adapter
- **Cloudflare** - Use the Cloudflare adapter
- **Node.js** - Use the Node adapter
- **Static hosting** - The build outputs plain HTML you can host anywhere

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
# Run all Vitest tests
npm run test

# Run tests in watch mode during development
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

Key test files:

- `/src/components/__tests__/` - `.astro` components rendered through Astro's container API
- `/src/lib/__tests__/` - the GraphQL client (against a mocked `fetch`) and pagination helpers
- `/src/pages/api/__tests__/` - the revalidate endpoint

Vitest uses Astro's own Vite config (`getViteConfig`), so a test can import an
`.astro` file or an `astro:*` module directly. Tests should import the code they
cover; a test that re-implements the logic inside the test file proves nothing.

## Web Vitals Monitoring

Track Core Web Vitals in real-time:

- **Largest Contentful Paint (LCP)** - Loading performance
- **Cumulative Layout Shift (CLS)** - Visual stability
- **First Contentful Paint (FCP)** - When content first appears
- **Time to First Byte (TTFB)** - Server response time
- **Interaction to Next Paint (INP)** - Input responsiveness (replaces FID in web-vitals v5)

Enable monitoring with the `showWebVitals` prop:

```astro
---
import MainLayout from "../layouts/MainLayout.astro";
---

<MainLayout showWebVitals={true}><!-- Page content --></MainLayout>
```

Metrics show up in a toggleable floating panel. It's on by default in dev mode.

The panel is a development aid. Reporting to an analytics endpoint is separate:
set `PUBLIC_ANALYTICS_ENDPOINT` and the layout sends every metric there in
production (see [Sending Data to Analytics](#sending-data-to-analytics)).

The monitor shows color-coded ratings (good, needs improvement, poor) and adapts to your current theme.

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

For production, set this in your deployment platform (Netlify dashboard, Vercel settings, etc.).

Customize the payload in `src/lib/webVitals.ts` if needed. Data gets sent via `navigator.sendBeacon()` with a `fetch()` fallback.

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

The application includes API routes:

- `/api/revalidate` - Webhook endpoint for content updates. Set `REVALIDATE_TOKEN` and send it in the `x-revalidate-token` header with a POST body `{ "paths": ["/path"] }`; the endpoint is rate-limited per IP. If you set `NETLIFY_BUILD_HOOK_URL` (your Netlify build hook URL), a successful request will trigger a deploy; otherwise it only acknowledges the request and you rely on full rebuilds via git/CI.

## Forms

The **contact form** uses [Netlify Forms](https://docs.netlify.com/forms/setup/). Submissions are handled by Netlify; there is no custom API route for it.

| Form    | Component                          | Action     | Netlify form name |
| ------- | ---------------------------------- | ---------- | ----------------- |
| Contact | `src/components/ContactForm.astro` | `/success` | `contact-form`    |

The contact form includes optional spam protection:

- **Honeypot field** – Hidden `bot-field` to catch basic bots
- **reCAPTCHA v2** – Google's "I'm not a robot" checkbox (when enabled in Netlify)

### Setup

Forms work out of the box on Netlify. To enable reCAPTCHA on the contact form:

1. Deploy to Netlify
2. Go to Site Settings → Forms
3. Enable reCAPTCHA spam filtering
4. Netlify handles the rest automatically

Submissions can be viewed in the Netlify dashboard under Forms. To use a different backend (e.g. your own API or another provider), change the form `action` and add the corresponding API route or Netlify Function.

## License

This project is licensed under the MIT License - see the LICENSE file for details.
