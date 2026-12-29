import fs from 'node:fs';
import path from 'node:path';

const slug = process.argv[2];
let url = process.argv[3];

if (!slug) {
  console.error('Uso: node scripts/generar-mensaje.mjs <slug> [url]');
  process.exit(1);
}

const root = path.resolve(import.meta.dirname, '..');
const demoDir = path.join(root, 'demos', slug);
const contentPath = path.join(demoDir, 'content.json');
const entregaDir = path.join(demoDir, 'entrega');
const urlFile = path.join(entregaDir, 'url.txt');
const remitentePath = path.join(root, 'comercial', 'remitente.json');

if (!fs.existsSync(contentPath)) {
  console.error(`No existe ${contentPath}`);
  process.exit(1);
}

const remitente = fs.existsSync(remitentePath)
  ? JSON.parse(fs.readFileSync(remitentePath, 'utf8'))
  : { nombre: '[Tu nombre]', telefono: '[Tu teléfono]', email: '' };

if (!url && fs.existsSync(urlFile)) {
  url = fs.readFileSync(urlFile, 'utf8').trim();
}
if (!url) {
  url = `https://${slug}.pages.dev`;
}

const content = JSON.parse(fs.readFileSync(contentPath, 'utf8'));
const nombre = content.jsonLd?.name || slug;
const ciudad = content.zonas?.[0] || content.jsonLd?.address?.addressLocality || 'tu zona';
const nota = content.nota_media_google;
const numResenas = content.num_resenas;

const mencionResenas =
  nota && numResenas
    ? `Vi vuestra ficha en Google (${nota}★ con ${numResenas} reseñas) y que ahora mismo no tenéis una web moderna que convierta esas búsquedas en llamadas.`
    : `Vi vuestra ficha en Google en ${ciudad} y que ahora mismo no tenéis una web moderna que convierta esas búsquedas en llamadas.`;

const whatsapp = [
  `Hola, buenas. Soy ${remitente.nombre}. ${mencionResenas}`,
  ``,
  `Como ejemplo sin compromiso, he preparado una demo funcional de cómo podría quedar la web de ${nombre} (adaptada a móvil y ordenador, con botones directos a WhatsApp y llamada):`,
  `${url}`,
  ``,
  `Os adjunto una vista previa de cómo se ve en ambos formatos. Si os encaja la idea, podemos dejarla publicada con vuestro dominio propio en pocos días (0 €/mes de servidor; si aún no tenéis dominio, son ~8–15 €/año a vuestro nombre). ¿Os gustaría que lo comentemos 5 minutos?`,
].join('\n');

const email = [
  `Asunto: Propuesta de web demo para ${nombre} (sin compromiso)`,
  ``,
  `Hola, equipo de ${nombre}:`,
  ``,
  `${mencionResenas}`,
  ``,
  `Para que podáis verlo en concreto, he montado una web de demostración funcional y rápida para vuestro negocio, preparada para posicionarse en Google y buscadores de IA:`,
  `${url}`,
  ``,
  `Adjunto una captura con la versión de ordenador y móvil.`,
  ``,
  `Si os gusta el enfoque, podemos adaptarla con vuestras fotos reales y conectarla a vuestro dominio propio (0 €/mes de servidor; si aún no tenéis dominio, son ~8–15 €/año a vuestro nombre). Si queréis, os paso presupuesto cerrado o lo vemos en una llamada de 5 minutos.`,
  ``,
  `Un saludo,`,
  `${remitente.nombre}`,
  `${remitente.telefono}${remitente.email ? ' · ' + remitente.email : ''}`,
].join('\n');

fs.mkdirSync(entregaDir, { recursive: true });
fs.writeFileSync(path.join(entregaDir, 'mensaje-whatsapp.txt'), whatsapp, 'utf8');
fs.writeFileSync(path.join(entregaDir, 'mensaje-email.txt'), email, 'utf8');

console.log(`OK: mensajes personalizados creados en demos/${slug}/entrega/`);