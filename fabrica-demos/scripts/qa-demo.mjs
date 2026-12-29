import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';

const slug = process.argv[2] || 'reformas-vega-del-henares';
const demoDir = path.resolve('demos', slug);
const distDir = path.join(demoDir, 'dist');
const entregaDir = path.join(demoDir, 'entrega');
fs.mkdirSync(entregaDir, { recursive: true });

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
};

const server = http.createServer((req, res) => {
  const cleanUrl = (req.url || '/').split('?')[0];
  let filePath = path.join(distDir, cleanUrl === '/' ? 'index.html' : cleanUrl);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}/`;

const browser = await chromium.launch();
const consoleErrors = [];
const pageErrors = [];
const brokenLinks = [];
let desktopOverflow = false;
let mobileOverflow = false;

try {
  const ctxDesk = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pageDesk = await ctxDesk.newPage();
  pageDesk.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()));
  pageDesk.on('pageerror', (e) => pageErrors.push(e.message));
  await pageDesk.goto(baseUrl, { waitUntil: 'networkidle' });
  desktopOverflow = await pageDesk.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth
  );
  await pageDesk.screenshot({ path: path.join(entregaDir, 'desktop.png'), fullPage: false });

  const links = await pageDesk.evaluate(() =>
    Array.from(document.querySelectorAll('a[href]')).map((a) => a.getAttribute('href'))
  );
  for (const href of links) {
    if (!href || href.startsWith('#') || href.startsWith('tel:') || href.startsWith('mailto:') || href.startsWith('https://wa.me/')) {
      continue;
    }
    const resp = await ctxDesk.request.get(new URL(href, baseUrl).toString());
    if (resp.status() >= 400) brokenLinks.push(`${href} (${resp.status()})`);
  }

  const ctxMob = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const pageMob = await ctxMob.newPage();
  await pageMob.goto(baseUrl, { waitUntil: 'networkidle' });
  mobileOverflow = await pageMob.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth
  );
  await pageMob.screenshot({ path: path.join(entregaDir, 'mobile.png'), fullPage: false });
} finally {
  await browser.close();
  server.close();
}

const previewRes = spawnSync(process.execPath, ['scripts/build-preview.mjs', '--slug', slug], {
  stdio: 'inherit',
});

const report = [
  `# QA Report — ${slug}`,
  `- Console errors: ${consoleErrors.length}`,
  `- Page errors: ${pageErrors.length}`,
  `- Broken links: ${brokenLinks.length}`,
  `- Desktop overflow (1440x900): ${desktopOverflow}`,
  `- Mobile overflow (390x844): ${mobileOverflow}`,
  `- build-preview.mjs exit code: ${previewRes.status}`,
  '',
  ...(consoleErrors.length ? ['## Console errors', ...consoleErrors.map((e) => `- ${e}`)] : []),
  ...(brokenLinks.length ? ['## Broken links', ...brokenLinks.map((e) => `- ${e}`)] : []),
].join('\n');

fs.writeFileSync(path.join(entregaDir, 'qa-report.md'), report, 'utf8');
console.log(report);