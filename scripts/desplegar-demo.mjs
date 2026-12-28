import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const slug = process.argv[2];
if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
  console.error('Uso: node scripts/desplegar-demo.mjs <slug-en-minusculas>');
  process.exit(1);
}

const root = path.resolve(import.meta.dirname, '..');
const demoDir = path.join(root, 'demos', slug);
const distDir = path.join(demoDir, 'dist');
const entregaDir = path.join(demoDir, 'entrega');

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.log('dist/ no encontrado. Ejecutando cerrar-demo.mjs primero...');
  const cerrar = spawnSync(process.execPath, [path.join(root, 'scripts', 'cerrar-demo.mjs'), slug], {
    cwd: root,
    stdio: 'inherit',
  });
  if (cerrar.status !== 0) process.exit(cerrar.status || 1);
}

// Crea el proyecto en Cloudflare Pages si aún no existe (ignora error si ya existe)
spawnSync(
  'npx',
  ['--yes', 'wrangler', 'pages', 'project', 'create', slug, '--production-branch', 'main'],
  { cwd: root, shell: true, stdio: 'ignore' }
);

console.log(`Desplegando demos/${slug}/dist en Cloudflare Pages...`);
const deploy = spawnSync(
  'npx',
  ['--yes', 'wrangler', 'pages', 'deploy', distDir, '--project-name', slug, '--branch', 'main', '--commit-dirty=true'],
  { cwd: root, shell: true, encoding: 'utf8' }
);

process.stdout.write(deploy.stdout || '');
process.stderr.write(deploy.stderr || '');

if (deploy.status !== 0) {
  console.error('\nSi es tu primera vez con Wrangler, ejecuta primero: npx wrangler login');
  process.exit(deploy.status || 1);
}

const combined = `${deploy.stdout || ''}\n${deploy.stderr || ''}`;
const matches = combined.match(/https:\/\/[a-z0-9-]+\.pages\.dev/gi);
const liveUrl = matches ? matches[matches.length - 1] : `https://${slug}.pages.dev`;

fs.mkdirSync(entregaDir, { recursive: true });
fs.writeFileSync(path.join(entregaDir, 'url.txt'), liveUrl + '\n', 'utf8');
console.log(`\nURL pública guardada en demos/${slug}/entrega/url.txt -> ${liveUrl}`);

spawnSync(process.execPath, [path.join(root, 'scripts', 'generar-mensaje.mjs'), slug, liveUrl], {
  cwd: root,
  stdio: 'inherit',
});