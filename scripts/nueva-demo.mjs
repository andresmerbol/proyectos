import fs from 'node:fs';
import path from 'node:path';

const slug = process.argv[2];
if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
  console.error('Uso: node scripts/nueva-demo.mjs <slug-en-minusculas>');
  process.exit(1);
}

const root = process.cwd();
const tplDir = path.join(root, 'template-astro');
const demoDir = path.join(root, 'demos', slug);

fs.mkdirSync(path.join(demoDir, 'src', 'pages'), { recursive: true });
fs.mkdirSync(path.join(demoDir, 'src', 'styles'), { recursive: true });
fs.mkdirSync(path.join(demoDir, 'entrega'), { recursive: true });

fs.copyFileSync(path.join(tplDir, 'astro.config.mjs'), path.join(demoDir, 'astro.config.mjs'));
fs.copyFileSync(path.join(tplDir, 'src', 'styles', 'global.css'), path.join(demoDir, 'src', 'styles', 'global.css'));

const pkg = fs.readFileSync(path.join(tplDir, 'package.json'), 'utf8').replace('__SLUG__', slug);
fs.writeFileSync(path.join(demoDir, 'package.json'), pkg, 'utf8');

console.log(`OK: plantilla preparada en demos/${slug}/`);