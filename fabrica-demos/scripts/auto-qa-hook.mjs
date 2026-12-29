import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const demosDir = path.join(root, 'demos');

let hookInput = {};
try {
  const raw = fs.readFileSync(0, 'utf8').trim();
  if (raw) hookInput = JSON.parse(raw);
} catch {
  // Sin JSON en stdin
}

// Evita bucles infinitos si el hook ya reactivo a Claude en este turno
if (hookInput.stop_hook_active) process.exit(0);
if (!fs.existsSync(demosDir)) process.exit(0);

function newestMtime(target) {
  if (!fs.existsSync(target)) return 0;
  const stat = fs.statSync(target);
  if (stat.isFile()) return stat.mtimeMs;
  let max = 0;
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    const m = newestMtime(path.join(target, entry.name));
    if (m > max) max = m;
  }
  return max;
}

const slugs = fs
  .readdirSync(demosDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

const updated = [];
const errors = [];

for (const slug of slugs) {
  const demoDir = path.join(demosDir, slug);
  const indexAstro = path.join(demoDir, 'src', 'pages', 'index.astro');
  const pkgJson = path.join(demoDir, 'package.json');
  if (!fs.existsSync(indexAstro) || !fs.existsSync(pkgJson)) continue;

  const srcMtime = Math.max(
    newestMtime(path.join(demoDir, 'src')),
    newestMtime(path.join(demoDir, 'content.json'))
  );
  const previewPath = path.join(demoDir, 'entrega', 'preview-comercial.png');
  const previewMtime = newestMtime(previewPath);

  if (srcMtime > previewMtime) {
    const res = spawnSync(
      process.execPath,
      [path.join(root, 'scripts', 'cerrar-demo.mjs'), slug],
      { cwd: root, encoding: 'utf8' }
    );
    if (res.status !== 0) {
      errors.push(res.stderr || res.stdout || `Error cerrando ${slug}`);
    } else {
      updated.push(slug);
    }
  }
}

if (errors.length > 0) {
  console.error(`Hook auto-QA detecto errores al compilar/verificar:\n${errors.join('\n')}`);
  process.exit(2);
}

if (updated.length > 0) {
  console.log(`Auto-QA completado para: ${updated.join(', ')}. Revisa entrega/preview-comercial.png y entrega/qa-report.md.`);
}
process.exit(0);