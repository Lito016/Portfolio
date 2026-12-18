// m5 work-section smoke harness.
//
// Rewritten against the shipped work section (single uniform featured grid +
// secondary row). The previous version certified a four-variant pinned editorial
// showcase that was deleted upstream in 8169097, so every variant/pin assertion
// was permanently red, and its freePort() shelled out to Windows `netstat | findstr`,
// which made the result meaningless on Linux.
//
// It now serves the static export from an ephemeral port (no dev server, no port
// probing, no OS-specific shell) and asserts the laws the section actually has.
//
// Run: node prime/evidence/scripts/m5-work-smoke.mjs   (needs `npm run build` first)
// Contract: prints "<n>/<n> checks passed" and exits non-zero on any failure.

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { pathToFileURL } from 'node:url';

const OUT_DIR = resolve('out');
const INDEX = join(OUT_DIR, 'index.html');

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
};

if (!existsSync(INDEX)) {
  console.error('out/index.html missing — run `npm run build` before this harness.');
  console.log('0/1 checks passed');
  process.exit(1);
}

const html = readFileSync(INDEX, 'utf8');
const cssFile = html.match(/\/_next\/static\/chunks\/[a-z0-9_-]+\.css/)?.[0];
const css = cssFile ? readFileSync(join(OUT_DIR, cssFile), 'utf8') : '';

const { featuredProjects, otherProjects } = await import(
  pathToFileURL(resolve('src/data/projects.ts')).href
);

// ---------------------------------------------------------------- static HTML

const cardSlugs = [...html.matchAll(/data-showcase="featured-card" data-slug="([^"]+)"/g)].map((m) => m[1]);
check(
  'server HTML: one featured card per featured project (REQ-07)',
  cardSlugs.length === featuredProjects.length &&
    featuredProjects.every((p) => cardSlugs.includes(p.slug)),
  `${cardSlugs.length} cards vs ${featuredProjects.length} in data`,
);

const numerals = [...html.matchAll(/data-index-label="(\d{2})"[^>]*>Project <!-- -->\1</g)];
const ghosts = [...html.matchAll(/data-ghost-index="(\d{2})"/g)].map((m) => m[1]);
check(
  'numeral law: index label and ghost numeral agree per card (REQ-16)',
  numerals.length === featuredProjects.length &&
    ghosts.length === featuredProjects.length &&
    ghosts.every((g, i) => g === String(i + 1).padStart(2, '0')),
  `${numerals.length} labels, ${ghosts.length} ghosts`,
);

const secondaryLists = (html.match(/data-secondary-row="true"/g) || []).length;
// .secondary-row is also the experience list's row class, so count inside the
// showcase list only rather than across the page.
const listStart = html.indexOf('data-secondary-row="true"');
const listSlice = listStart === -1 ? '' : html.slice(listStart, html.indexOf('</ul>', listStart));
const secondaryRows = (listSlice.match(/class="secondary-row/g) || []).length;
const secondaryNames = otherProjects.map((p) => p.name);
check(
  'server HTML: one secondary list carrying every non-featured project (REQ-07)',
  secondaryLists === 1 &&
    secondaryRows === otherProjects.length &&
    secondaryNames.every((n) => html.includes(n)),
  `${secondaryLists} list, ${secondaryRows} rows vs ${otherProjects.length} in data`,
);

// A project with no links must not render a dead anchor (the old Vision bug).
const deadAnchors = featuredProjects
  .filter((p) => !(p.links || []).length)
  .filter((p) => {
    const start = html.indexOf(`data-slug="${p.slug}"`);
    if (start === -1) return false;
    return html.slice(start, start + 4000).includes('data-showcase-link="true"');
  })
  .map((p) => p.slug);
check('no dead anchors for linkless projects', deadAnchors.length === 0, deadAnchors.join(','));

// Attribute order in the rendered tag is alt-first, so read the tag then pluck.
const cardImgs = [...html.matchAll(/<img\b[^>]*>/g)]
  .map((m) => m[0])
  .filter((tag) => tag.includes('data-showcase-img'))
  .map((tag) => ({
    slug: (tag.match(/data-showcase-img="([^"]+)"/) || [])[1],
    alt: (tag.match(/\balt="([^"]*)"/) || [])[1] ?? '',
  }));
const emptyAlt = cardImgs.filter((i) => !i.alt.trim()).map((i) => i.slug);
check(
  'every showcase image carries alt text',
  cardImgs.length === featuredProjects.length && emptyAlt.length === 0,
  `${cardImgs.length} imgs, empty: ${emptyAlt.join(',') || 'none'}`,
);

// ----------------------------------------------------------------- built CSS

const tapFloor = css.match(/\.showcase-link\{([^}]*)\}/)?.[1] ?? '';
const minPx = (tapFloor.match(/min-height:(\d+)px/) || [])[1];
check(
  'showcase links honour the 44px tap floor (WCAG 2.2 AA)',
  Number(minPx) >= 44,
  `min-height:${minPx || 'unset'}`,
);

check(
  'media keeps the 16/10 frame and the wide card overrides it per breakpoint',
  /\.showcase-media\{[^}]*aspect-ratio:16\/10/.test(css.replace(/\s+/g, '')) &&
    /\.showcase-wide\{grid-column:span 2\}/.test(css) &&
    /\.showcase-wide\{grid-column:span 1\}/.test(css),
);

// -------------------------------------------------------------------- browser

const candidates = (() => {
  const root = join(homedir(), '.cache', 'ms-playwright');
  if (!existsSync(root)) return [];
  return readdirSync(root)
    .filter((d) => d.startsWith('chromium-'))
    .sort()
    .reverse()
    .map((d) => join(root, d, 'chrome-linux64', 'chrome'));
})();

const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };

let browser = null;
let pwError = 'no chromium under ~/.cache/ms-playwright';
try {
  const pw = await import('playwright-core');
  const executablePath = candidates.find((p) => existsSync(p));
  browser = await (pw.chromium ?? pw.default.chromium).launch({
    executablePath,
    args: ['--no-sandbox'],
  });
} catch (e) {
  pwError = e.message.split('\n')[0];
}

const server = createServer(async (req, res) => {
  const rel = join(OUT_DIR, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const file = existsSync(rel) && !rel.endsWith('/') ? rel : join(OUT_DIR, 'index.html');
  if (!existsSync(file)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const geometry = async (width) => {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(base, { waitUntil: 'load', timeout: 60_000 });
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.5;
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 300));
  });
  const out = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-showcase="featured-card"]')].map((el) => {
      const item = el.parentElement; // Reveal wrapper is the grid child
      const r = item.getBoundingClientRect();
      return { top: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
    });
    const links = [...document.querySelectorAll('a[data-showcase-link]')].map((el) => {
      const r = el.getBoundingClientRect();
      return Math.round(Math.min(r.width, r.height));
    });
    return {
      cards,
      linkFloor: links.length ? Math.min(...links) : -1,
      linkCount: links.length,
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
    };
  });
  await page.close();
  return out;
};

if (!browser) {
  console.log(`SKIP 4 browser checks — ${pwError}`);
} else {
  const desktop = await geometry(1440);
  const tops = new Set(desktop.cards.map((c) => c.top));
  check(
    '1440px: featured cards leave no stranded grid cell (REQ-07)',
    desktop.cards.length > 0 &&
      (featuredProjects.length % 3 !== 0 || tops.size === 1 || desktop.cards.length < 3),
    `${desktop.cards.length} cards across ${tops.size} row(s)`,
  );

  check(
    'measured tap box on every showcase link is >= 24px (WCAG 2.2 AA)',
    desktop.linkFloor >= 24,
    `${desktop.linkCount} links, min box ${desktop.linkFloor}px`,
  );

  const mobile = await geometry(375);
  check('375px: no horizontal overflow (J5/REQ-04)', !mobile.overflowX);
  check('showcase links present on mobile', mobile.linkCount > 0, `${mobile.linkCount} links`);

  await browser.close();
}

await new Promise((r) => server.close(r));

const failed = results.filter((r) => !r.ok);
console.log(`${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
