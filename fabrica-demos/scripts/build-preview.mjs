#!/usr/bin/env node
/**
 * Compone demos/<slug>/entrega/preview-comercial.png colocando la captura
 * de escritorio y la de móvil una junto a la otra.
 *
 * Sin sharp: la composición se hace con el propio Playwright, renderizando
 * un HTML mínimo con las dos imágenes incrustadas como data URL y
 * capturando la página. Determinista y sin gasto de tokens del LLM.
 *
 * Uso:
 *   node scripts/build-preview.mjs --slug <slug> [--dry-run]
 *   node scripts/build-preview.mjs --desktop <png> --mobile <png> --out <png>
 */

import { access, mkdir, readFile, open } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const REPO_ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PADDING = 40;
const LABEL_HEIGHT = 36;
const GAP = 40;
const BACKGROUND = "#101418";

async function fileExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

/** Lee ancho/alto desde la cabecera IHDR del PNG (bytes 16-24), sin dependencias. */
async function readPngSize(filePath) {
  const handle = await open(filePath, "r");
  try {
    const buffer = Buffer.alloc(24);
    const { bytesRead } = await handle.read(buffer, 0, 24, 0);
    if (bytesRead < 24 || buffer.toString("hex", 0, 8) !== "89504e470d0a1a0a") {
      throw new Error(`No es un PNG válido: ${filePath}`);
    }
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  } finally {
    await handle.close();
  }
}

function layout(desktopSize, mobileSize) {
  const width = PADDING * 2 + desktopSize.width + GAP + mobileSize.width;
  const height = PADDING * 2 + LABEL_HEIGHT + Math.max(desktopSize.height, mobileSize.height);
  return { width, height };
}

function buildHtml(desktopDataUrl, mobileDataUrl) {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    background: ${BACKGROUND};
    font-family: system-ui, "Segoe UI", Arial, sans-serif;
    display: flex;
    gap: ${GAP}px;
    padding: ${PADDING}px;
    width: max-content;
  }
  figure { margin: 0; }
  figcaption {
    color: #f2f4f6;
    font-size: 20px;
    font-weight: 600;
    line-height: ${LABEL_HEIGHT}px;
    height: ${LABEL_HEIGHT}px;
  }
  img { display: block; }
</style>
</head>
<body>
  <figure>
    <figcaption>Escritorio</figcaption>
    <img src="${desktopDataUrl}" alt="Captura de escritorio">
  </figure>
  <figure>
    <figcaption>Móvil</figcaption>
    <img src="${mobileDataUrl}" alt="Captura de móvil">
  </figure>
</body>
</html>`;
}

async function main() {
  const { values } = parseArgs({
    options: {
      slug: { type: "string" },
      desktop: { type: "string" },
      mobile: { type: "string" },
      out: { type: "string" },
      "dry-run": { type: "boolean", default: false },
    },
    strict: true,
  });

  if (values.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.slug)) {
    throw new Error(`Slug inválido: ${values.slug}`);
  }
  if (!values.slug && !(values.desktop && values.mobile && values.out)) {
    throw new Error(
      "Falta --slug <slug>, o las tres rutas --desktop, --mobile y --out."
    );
  }

  const entregaDir = values.slug
    ? path.join(REPO_ROOT, "demos", values.slug, "entrega")
    : null;
  const desktopPath = values.desktop
    ? path.resolve(values.desktop)
    : path.join(entregaDir, "desktop.png");
  const mobilePath = values.mobile
    ? path.resolve(values.mobile)
    : path.join(entregaDir, "mobile.png");
  const outPath = values.out
    ? path.resolve(values.out)
    : path.join(entregaDir, "preview-comercial.png");

  for (const [label, filePath] of [
    ["captura de escritorio", desktopPath],
    ["captura de móvil", mobilePath],
  ]) {
    if (!(await fileExists(filePath))) {
      throw new Error(`No existe la ${label}: ${filePath}`);
    }
  }

  const desktopSize = await readPngSize(desktopPath);
  const mobileSize = await readPngSize(mobilePath);
  const canvas = layout(desktopSize, mobileSize);

  if (values["dry-run"]) {
    console.log(
      JSON.stringify(
        {
          modo: "dry-run",
          desktop: desktopPath,
          mobile: mobilePath,
          salida: outPath,
          ancho: canvas.width,
          alto: canvas.height,
        },
        null,
        2
      )
    );
    return;
  }

  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    throw new Error(
      "Playwright no está instalado. Instálalo al arrancar la primera demo y ejecuta de nuevo."
    );
  }

  const [desktopData, mobileData] = await Promise.all([
    readFile(desktopPath),
    readFile(mobilePath),
  ]);
  const html = buildHtml(
    `data:image/png;base64,${desktopData.toString("base64")}`,
    `data:image/png;base64,${mobileData.toString("base64")}`
  );

  await mkdir(path.dirname(outPath), { recursive: true });

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: canvas.width, height: canvas.height },
    });
    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate(() =>
      Promise.all([...document.images].map((img) => img.decode()))
    );
    await page.screenshot({ path: outPath, type: "png", clip: { x: 0, y: 0, ...canvas } });
  } finally {
    await browser.close();
  }

  console.log(
    JSON.stringify(
      { ok: true, preview: outPath, ancho: canvas.width, alto: canvas.height },
      null,
      2
    )
  );
}

main().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
});
