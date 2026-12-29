import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const slug = process.argv[2];
if (!slug) {
  console.error('Uso: node scripts/cerrar-demo.mjs <slug>');
  process.exit(1);
}

const root = path.resolve(import.meta.dirname, '..');
const demoDir = path.join(root, 'demos', slug);

if (!fs.existsSync(path.join(demoDir, 'package.json'))) {
  console.error(`No existe package.json en demos/${slug}/`);
  process.exit(1);
}

const build = spawnSync('npm', ['run', 'build'], {
  cwd: demoDir,
  shell: true,
  encoding: 'utf8',
});

if (build.status !== 0) {
  console.error(`FALLO EN BUILD (${slug}):\n${build.stderr || build.stdout}`);
  process.exit(1);
}

const qa = spawnSync(process.execPath, [path.join(root, 'scripts', 'qa-demo.mjs'), slug], {
  cwd: root,
  encoding: 'utf8',
});

if (qa.status !== 0) {
  console.error(`FALLO EN QA (${slug}):\n${qa.stderr || qa.stdout}`);
  process.exit(1);
}

console.log(`OK: ${slug} compilada. Preview lista en demos/${slug}/entrega/preview-comercial.png`);