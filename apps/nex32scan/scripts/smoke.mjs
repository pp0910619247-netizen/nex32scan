#!/usr/bin/env node
/**
 * Route + security-header smoke test for the built explorer.
 *
 * This is not a replacement for browser E2E (Playwright/axe is milestone M1);
 * it is a fast post-build check that the production server actually boots,
 * serves every top-level route, and sends the hardening headers we rely on.
 *
 * Usage:
 *   pnpm --filter @nexus/nex32scan build
 *   pnpm --filter @nexus/nex32scan test:smoke
 */

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '..');
const nextBin = resolve(appRoot, 'node_modules/next/dist/bin/next');
const port = Number(process.env.SMOKE_PORT ?? 3123);
const base = `http://127.0.0.1:${port}`;

if (!existsSync(nextBin)) {
  console.error(`[smoke] next binary not found at ${nextBin}`);
  process.exit(1);
}
if (!existsSync(resolve(appRoot, '.next'))) {
  console.error('[smoke] .next is missing — run `pnpm --filter @nexus/nex32scan build` first');
  process.exit(1);
}

const child = spawn(process.execPath, [nextBin, 'start', '-p', String(port)], {
  cwd: appRoot,
  env: { ...process.env, NODE_ENV: 'production' },
  stdio: ['ignore', 'pipe', 'pipe'],
});

let serverLog = '';
child.stdout.on('data', (chunk) => {
  serverLog += chunk.toString();
});
child.stderr.on('data', (chunk) => {
  serverLog += chunk.toString();
});

function stop() {
  if (child.exitCode !== null) return;
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    child.kill('SIGTERM');
  }
}

async function waitForServer(timeoutMs = 45_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`server exited early (code ${child.exitCode})\n${serverLog}`);
    }
    try {
      const response = await fetch(base + '/', { signal: AbortSignal.timeout(2_000) });
      if (response.status < 500) return;
    } catch {
      // not listening yet
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 400));
  }
  throw new Error(`server did not answer within ${timeoutMs} ms\n${serverLog}`);
}

const checks = [];
function check(name, condition, detail = '') {
  checks.push({ name, ok: Boolean(condition), detail });
}

async function run() {
  await waitForServer();

  const home = await fetch(base + '/');
  const homeBody = await home.text();
  check('GET / returns 200', home.status === 200, `status ${home.status}`);
  check('GET / renders the landing copy', /Nexus Architect/i.test(homeBody));

  const csp = home.headers.get('content-security-policy') ?? '';
  check('CSP present', csp.includes("default-src 'self'"), csp.slice(0, 80));
  check('CSP blocks framing', csp.includes("frame-ancestors 'none'"));
  check('CSP blocks plugins', csp.includes("object-src 'none'"));
  check('X-Frame-Options DENY', home.headers.get('x-frame-options') === 'DENY');
  check('nosniff', home.headers.get('x-content-type-options') === 'nosniff');
  check('HSTS present', (home.headers.get('strict-transport-security') ?? '').includes('max-age='));

  for (const route of ['/en', '/th', '/en/blocks', '/en/token', '/en/impact', '/sitemap.xml']) {
    const response = await fetch(base + route);
    check(`GET ${route} returns 200`, response.status === 200, `status ${response.status}`);
  }

  const api = await fetch(base + '/api/explorer');
  check('GET /api/explorer returns 200', api.status === 200, `status ${api.status}`);
  const apiBody = await api.json().catch(() => null);
  check('API returns a JSON object', apiBody !== null && typeof apiBody === 'object');

  const notFound = await fetch(base + '/definitely-not-a-route');
  check('unknown route returns 404', notFound.status === 404, `status ${notFound.status}`);
}

try {
  await run();
} catch (error) {
  console.error(`[smoke] ${error.message}`);
  stop();
  process.exit(1);
}

stop();

const failed = checks.filter((entry) => !entry.ok);
for (const entry of checks) {
  console.log(`${entry.ok ? 'PASS' : 'FAIL'}  ${entry.name}${entry.detail ? `  (${entry.detail})` : ''}`);
}
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`);

if (failed.length > 0) process.exit(1);
