// One-off: render the resume route to public/resume.pdf using cached Playwright Chromium.
// Run: node scripts/render-resume-pdf.mjs  (dev server must be up on :3000)
// Note: the single-page rebuild retired /resume as a route, so this only produces a
// fresh PDF if that route is restored or RESUME_URL points at an equivalent page.
// The committed public/resume.pdf stays downloadable at /resume.pdf meanwhile.
import { chromium } from 'playwright-core';

const EXECUTABLE =
  '/home/manolito/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome';
const PAGE_URL = process.env.RESUME_URL ?? 'http://localhost:3000/resume';
const OUT = new URL('../public/resume.pdf', import.meta.url).pathname;

const browser = await chromium.launch({
  executablePath: EXECUTABLE,
  args: ['--no-sandbox'],
});

const context = await browser.newContext({
  viewport: { width: 794, height: 1123 }, // A4 @ 96dpi
  colorScheme: 'light',
});
// Force light theme before app code runs (CustomThemeProvider reads localStorage.theme)
await context.addInitScript(() => localStorage.setItem('theme', 'light'));

const page = await context.newPage();
await page.goto(PAGE_URL, { waitUntil: 'networkidle', timeout: 120_000 });

// framer-motion whileInView (once:true) — scroll through the page so every
// section animates in and stays visible, then print from the top.
await page.evaluate(async () => {
  await new Promise((resolve) => {
    let y = 0;
    const step = () => {
      y += 250;
      window.scrollTo(0, y);
      if (y < document.body.scrollHeight) setTimeout(step, 100);
      else resolve();
    };
    step();
  });
});
await page.waitForTimeout(1500); // longest remaining animation: 0.06*n delay + 0.4s
await page.evaluate(() => window.scrollTo(0, 0));

// Print-only cleanup the app's @media print block doesn't cover:
// 1) site layout header is `sticky` (the resume's own <header> is not)
// 2) skills marquee: hide the animated loop + fade edges, keep the static print fallback
await page.addStyleTag({
  content: `
    @media print {
      header.sticky { display: none !important; }
      .resume-document .overflow-hidden.rounded-xl > .w-max,
      .resume-document .overflow-hidden.rounded-xl > .pointer-events-none { display: none !important; }
    }
  `,
});

await page.pdf({
  path: OUT,
  format: 'A4',
  printBackground: true,
  preferCSSPageSize: true, // honors @page { size: A4; margin: 0.6in 0.7in }
});

await browser.close();
console.log('Wrote', OUT);
