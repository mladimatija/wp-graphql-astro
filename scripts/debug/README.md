# Debug scripts

Ad-hoc scripts for poking at the WordPress GraphQL endpoint. They read auth
from `.env` and are not part of the build.

- `test-manifest.js` - fire a raw GraphQL request at `WORDPRESS_API_URL` to
  check connectivity and auth.

Run from the repo root:

```bash
node scripts/debug/test-manifest.js
```
