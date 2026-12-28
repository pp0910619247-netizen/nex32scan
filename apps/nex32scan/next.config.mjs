/** @type {import('next').NextConfig} */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
let baked = '';
try {
  baked = readFileSync(resolve(here, 'src/generated/explorer-snapshot.json'), 'utf8');
} catch {
  baked = ''; // build without a baked snapshot (runtime file mode etc.)
}

const nextConfig = {
  // Verification builds can use their own output dir (`NEXT_DIST_DIR=.next-verify`)
  // so a production build never fights a running `next dev` — see `.gitignore`.
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  poweredByHeader: false,
  env: {
    // Inlined into the server bundle at build time; runtime EXPLORER_RUNTIME_JSON overrides it.
    BAKED_SNAPSHOT_JSON: baked,
  },
  // Redirects handled by the routing layer (edge config) instead of a page:
  // every page.route.tsx costs one serverless function, and the free Hobby
  // plan allows 12 — see DEPLOY.md.
  async redirects() {
    return [
      // The root path now serves the project landing page (app/(landing)/page.tsx);
      // only the legacy /search alias points into the localized explorer.
      { source: '/search', destination: '/th/search', permanent: false },
    ];
  },
  // Baseline hardening. The CSP keeps script/style origins locked to this
  // origin and forbids plugins, framing and base-tag hijacking. `'unsafe-inline'`
  // is required for scripts because the App Router emits inline bootstrap
  // scripts and the landing page ships inline JSON-LD; a nonce-based policy is
  // deferred because it forces every route to render dynamically. The inline
  // allowance does not enable remote script injection — the main XSS payload
  // path — because no external origin is allowed.
  async headers() {
    const contentSecurityPolicy = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      'upgrade-insecure-requests',
    ].join('; ');

    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: contentSecurityPolicy },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
