# Security

## Reporting a vulnerability

Please report it privately through the contact form at
[matijaculjak.com/contact](https://matijaculjak.com/contact/) rather than in a
public issue. Say what you found and how to reproduce it.

## What runs where

The site is prerendered HTML. The only server code is one Netlify function,
`/api/revalidate`.

### `/api/revalidate`

A webhook that WordPress calls after a content change. It can trigger a Netlify
deploy and nothing else.

- It accepts a POST with the secret in the `x-revalidate-token` header, compared
  in constant time against `REVALIDATE_TOKEN`. Without that variable set, every
  request is refused.
- It allows 10 requests a minute per client, counting failed attempts too. The
  count lives in one function instance, so it slows a burst rather than
  enforcing a global limit.
- The request body is read only after the token checks out.
- With `NETLIFY_BUILD_HOOK_URL` set it calls that hook; otherwise it only
  acknowledges the request.

### Content from WordPress

Post and page bodies are rendered as HTML exactly as WordPress returns them.
Anyone who can publish in WordPress can therefore put markup and scripts on the
site, so the WordPress accounts are the boundary to protect.

### The contact form

Submissions go to Netlify Forms; no code in this repo receives them. The form
has a honeypot field, and reCAPTCHA when it is enabled in Netlify.

## Secrets

| Variable                             | Used                              |
| ------------------------------------ | --------------------------------- |
| `WP_APP_USERNAME`, `WP_APP_PASSWORD` | At build time, to query WordPress |
| `WP_JWT_TOKEN`, `WP_AUTH_NONCE`      | At build time, alternative auth   |
| `REVALIDATE_TOKEN`                   | By the function, at request time  |
| `NETLIFY_BUILD_HOOK_URL`             | By the function, at request time  |

None of these reach the browser, and the API client does not log them.
Variables starting with `PUBLIC_` are compiled into the pages: never put a
secret in one.

## Dependencies

- CI runs `npm run audit:ci`, which fails on any advisory in a production
  dependency. An exception goes in the allowlist in `scripts/audit-ci.js` with a
  reason and an expiry date, and an expired entry fails the build again.
- Pull requests are checked by the dependency-review action, which fails on
  moderate severity and above.
- Dependabot opens update pull requests weekly for npm packages and GitHub
  Actions.

Fix a vulnerable transitive dependency with an `overrides` entry in
`package.json`. Do not run `npm audit fix --force`: it downgrades the Netlify
adapter.
