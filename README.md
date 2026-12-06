# Headless WordPress with Astro and GraphQL

[![CI](https://github.com/mladimatija/wp-graphql-astro/actions/workflows/ci.yml/badge.svg)](https://github.com/mladimatija/wp-graphql-astro/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node Version](https://img.shields.io/node/v/astro)](https://nodejs.org)
[![Astro](https://img.shields.io/npm/v/astro?label=astro&logo=astro&logoColor=white&color=FF5D01)](https://www.npmjs.com/package/astro)

A headless WordPress site built with [Astro](https://astro.build/) and GraphQL. Fast, modern, and fully static.

## What's Inside

- Static site generation with Astro
- WordPress as a headless CMS via GraphQL
- Dark mode (respects system preferences)
- SEO metadata control
- Dynamic routing for WordPress content
- Image optimization and lazy loading
- View Transitions for smooth page changes
- PWA support with offline mode
- TypeScript for type safety
- Content Collections for local/hybrid content
- Accessibility utilities
- React components where needed
- Web Vitals performance monitoring
- Test suite powered by Vitest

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
│   ├── client/        # Client-side only components
│   ├── content-collections/ # Components for local content
│   ├── react/         # React components
│   ├── templates/     # Content type templates
├── content/           # Content collections
│   ├── authors/       # Author information
│   ├── components/    # Reusable content components
│   ├── config/        # Site configuration files
│   └── pages/         # Local markdown pages
├── layouts/           # Main layout wrappers
├── lib/               # Utilities and API functions
│   └── __tests__/     # API and utility tests
├── pages/             # Astro pages and routes
│   ├── api/           # API endpoints
│   ├── local/         # Local content routes
│   └── page/          # Pagination handling
└── styles/            # Shared design tokens and global styles
    ├── variables.css       # Source of truth for CSS custom properties
    ├── view-transitions.css # View Transitions API
    └── styles.css          # Tailwind entrypoint + global/CMS styles
```

## Routing and Templates

The `[...uri].astro` component handles WordPress route paths with static pre-rendering:

1. At build time, `getAllUris` generates static paths for all content
2. For each path, the `[...uri].astro` component captures the URI
3. `getNodeByURI` fetches data from WordPress GraphQL
4. Content type is determined (Post, Page, Category, etc.)
5. The appropriate template is rendered
6. For categories and tags, pagination routes are also pre-generated

To add support for custom post types:

1. Add a GraphQL fragment for your post type in `api.ts`
2. Create a template component in the `templates` directory
3. Add a case to the switch statement in `[...uri].astro`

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

## Styling

Styling uses Tailwind CSS v4 together with shared CSS custom properties:

- **`variables.css`** - Source of truth for design tokens such as colors, spacing, typography, shadows, and motion values
- **`styles.css`** - Tailwind entrypoint, base styles, and global rules that still need plain CSS (for example CMS-rendered HTML, pseudo-elements, runtime state classes, and keyframes)
- **`view-transitions.css`** - View Transitions API support

Rule of thumb:

- Prefer Tailwind utility classes in Astro/React templates for template-owned elements
- Keep shared tokens in `variables.css`
- Use plain CSS in `styles.css` only when utilities are not a good fit, such as:
  - content rendered through `set:html`
  - pseudo-elements
  - keyframes and animations
  - global runtime selectors (e.g, dark mode)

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

## Constants

Default app name, theme colors, PWA icons, and similar values are defined once in **`src/lib/constants.json`** (single source of truth). They are re-exported by:

- **`src/lib/constants.ts`** – for Astro, API routes, and Vite (uses `import.meta.env` for the `log` utility)
- **`src/lib/constants.js`** – for Node scripts like `process-templates.js` and `generate-service-worker.js` (uses `process.env` for `log`)

To change a default value, edit `constants.json` only.

## Logging

Centralized logging across the app:

- **Server/API** – `log` utility from `src/lib/constants.ts`
- **Client-Side** - `clientLog` in Astro components
- **Service Worker** - `swLog` for service worker context

Logs show in dev by default, hidden in production unless you set `PUBLIC_DEBUG=true`. Errors always show regardless of environment.

### Usage Examples

```typescript
// Server/API context
import { log } from "../lib/constants";
log.debug("Detailed information for debugging");
log.info("General information about operation");
log.warn("Warning that might need attention");
log.error("Critical error that requires action");

// Client-side context (in .astro files)
const clientLog = {
	debug: (msg) => isDev && console.log("[CLIENT DEBUG]", msg),
	info: (msg) => isDev && console.log("[CLIENT INFO]", msg),
	error: (msg, err) => console.error("[CLIENT ERROR]", msg, err || ""),
};

// Service worker context
swLog.info("Service worker information");
swLog.error(`Service worker error: ${errorObject}`);
```

### Sending Data to Analytics

Add your analytics endpoint to `.env`:

```env
PUBLIC_ANALYTICS_ENDPOINT=https://your-analytics-service.com/collect
```

For production, set this in your deployment platform (Netlify dashboard, Vercel settings, etc.).

Customize the payload in `src/lib/webVitals.ts` if needed. Data gets sent via `navigator.sendBeacon()` with a `fetch()` fallback.

## PWA Configuration

The site supports Progressive Web App (PWA) capabilities with a dynamic manifest.json generator.

### PWA Manifest Generation

This project uses a build-time manifest generation approach for its Progressive Web App features:

1. The manifest.json is generated during the build process using data from WordPress (specifically looking for logo images)
2. The `fix-manifest.js` script fetches site data from WordPress GraphQL API
3. The generated manifest is placed in both `public/` and `dist/` directories
4. The service worker includes dynamically generated cache names based on site identity

#### WordPress Integration

The manifest generator fetches data from WordPress during the build process:

```graphql
{
	generalSettings {
		title # Used for manifest name
		description # Used for manifest description
		language # Used for manifest language
	}
	mediaItems(where: { search: "logo" }) {
		# Used for PWA icons
		nodes {
			mediaItemUrl
			mimeType
			mediaDetails {
				width
				height
			}
		}
	}
}
```

#### Fallback Mechanism

If WordPress data is unavailable during build time, the system falls back to default values:

```javascript
const DEFAULT_APP_NAME = "WP GraphQL Astro";
const DEFAULT_APP_SHORT_NAME = "WP Astro";
const DEFAULT_APP_DESCRIPTION =
	"A modern headless WordPress implementation using Astro and GraphQL";
const DEFAULT_THEME_COLOR = "#29aae1";
const DEFAULT_BG_COLOR = "#ffffff";
```

#### Dynamic Service Worker

The service worker is also generated during build time with dynamic cache names derived from:

1. PUBLIC_SITE_NAME environment variable (if available)
2. Hostname from PUBLIC_SITE_URL (if available)
3. WordPress site title (fetched from the API)
4. Default fallback value

This prevents cache collisions between different sites and includes a date-based version number for cache invalidation. You can manually generate the service worker by running:

```bash
npm run generate-sw
```

#### Build Scripts

Two main scripts handle PWA generation during build:

- **fix-manifest.js**: Generates the manifest.json with WordPress data
- **generate-service-worker.js**: Creates the service worker with dynamic cache names

Both scripts are automatically run during the build process.

### PWA Assets

Required PWA assets are located in the `/public` directory:

- `favicon.svg` - Vector icon used for app icons
- `logo.png` - 192x192 PNG icon
- `offline.html` - Offline fallback page

## API Routes

The application includes API routes:

- `/api/revalidate` - Webhook endpoint for content updates. Set `REVALIDATE_TOKEN` and send it in the `x-revalidate-token` header with a POST body `{ "paths": ["/path"] }`; the endpoint is rate-limited per IP. If you set `NETLIFY_BUILD_HOOK_URL` (your Netlify build hook URL), a successful request will trigger a deploy; otherwise it only acknowledges the request and you rely on full rebuilds via git/CI.
- `/api/manifest.json` - Route that redirects to the static manifest.json file

## Forms (Contact & Newsletter)

Both the **contact form** and the **newsletter signup** use [Netlify Forms](https://docs.netlify.com/forms/setup/). Submissions are handled by Netlify; there are no custom API routes (`/api/contact` or `/api/newsletter`) in this project.

| Form       | Component                                                   | Action     | Netlify form name |
| ---------- | ----------------------------------------------------------- | ---------- | ----------------- |
| Contact    | `src/components/ContactForm.astro`                          | `/success` | `contact-form`    |
| Newsletter | `src/components/content-collections/NewsletterSignup.astro` | `/success` | `newsletter-form` |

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
