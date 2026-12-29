import fs from 'node:fs';
import path from 'node:path';

const [slug, canal = 'whatsapp', estado = 'enviado', nota = ''] = process.argv.slice(2);
if (!slug) {
  console.error('Uso: node scripts/registrar-envio.mjs <slug> [whatsapp|email] [enviado|respondio|interesado|descartado] [nota]');
  process.exit(1);
}

const root = path.resolve(import.meta.dirname, '..');
const leadPath = path.join(root, 'leads', `${slug}.json`);
const urlPath = path.join(root, 'demos', slug, 'entrega', 'url.txt');
const csvPath = path.join(root, 'comercial', 'seguimiento.csv');

const lead = fs.existsSync(leadPath) ? JSON.parse(fs.readFileSync(leadPath, 'utf8')) : {};
const url = fs.existsSync(urlPath) ? fs.readFileSync(urlPath, 'utf8').trim() : `https://${slug}.pages.dev`;

const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const fecha = new Date().toISOString().slice(0, 10);
const row = [
  fecha,
  slug,
  lead.nombre || slug,
  lead.nicho || '',
  lead.ciudad || '',
  canal,
  url,
  estado,
  nota,
].map(esc).join(',') + '\n';

if (!fs.existsSync(csvPath)) {
  fs.writeFileSync(csvPath, 'fecha,slug,negocio,nicho,ciudad,canal,url_demo,estado,respuesta_o_objecion\n', 'utf8');
}
fs.appendFileSync(csvPath, row, 'utf8');
console.log(`Registrado en comercial/seguimiento.csv: ${slug} (${canal} - ${estado})`);