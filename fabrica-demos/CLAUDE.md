# Fábrica de Demos

Pipeline ligero para crear, verificar y desplegar webs estáticas profesionales de negocios locales (oficios/reformas/climatización y clínicas locales) a partir de `leads/<slug>.json`.

## Reglas de oro (ahorro de tokens y cero atascos)
- Nunca lances subagentes en segundo plano ni dupliques agentes.
- Nunca ejecutes `npm install` ni `npm create astro` dentro de `demos/<slug>/`: Astro, Tailwind v4 y Playwright ya están en la raíz.
- Inicializa toda demo nueva con: `node scripts/nueva-demo.mjs <slug>`.
- El build, Playwright, capturas (`desktop.png`, `mobile.png`, `preview-comercial.png`) y `qa-report.md` se ejecutan con `node scripts/cerrar-demo.mjs <slug>` (el hook `Stop` lo lanza automáticamente si hubo cambios en `src/` o `content.json`).
- Despliegue gratis y generación de mensajes de contacto: `node scripts/desplegar-demo.mjs <slug>`.
- Modo demo obligatorio: incluye `const DEMO_MODE = true;` en `src/pages/index.astro` (añade `<meta name="robots" content="noindex, nofollow" />`, banda discreta de demostración temporal y simula el envío de formularios sin hacer POST real hasta pasar a `false`).

## Reglas de diseño y conversión
- **Estética:** diseño editorial cuidado y distinto según nicho, mobile-first, sin aspecto genérico.
- **CTAs principales:** si el lead tiene WhatsApp, usa botones visibles de WhatsApp + llamada. Si NO tiene WhatsApp público, usa `mailto:` + `tel:` (+ redes sociales o formulario si existen).
- **Ubicación y mapa (solo si el lead tiene dirección física completa con calle y número):**
  - Incluye una sección/bloque de ubicación con dirección literal, horario (si consta), botón «Cómo llegar en Google Maps» y un `<iframe>` gratuito (`https://www.google.com/maps?q=<direccion_codificada>&output=embed`) con `loading="lazy"` y `referrerpolicy="no-referrer-when-downgrade"`.
  - Intégralo visualmente con la estética de la web (contenedor con bordes acordes a la paleta y filtro CSS suave tipo `grayscale-[30%] hover:grayscale-0 transition`).
  - Si el negocio trabaja a domicilio sin local público, NO pongas mapa; muestra únicamente sus zonas de servicio.
- **Datos y SEO/GEO:** sin datos inventados ni reseñas falsas; incluye reseñas verificables, zonas de servicio, FAQs GEO y `jsonLd` (`LocalBusiness` / `HomeAndConstructionBusiness` / `MedicalClinic` según nicho).

## Flujo de creación de una demo (`leads/<slug>.json`)
1. Valida el JSON contra `leads/lead.schema.json` y crea `demos/<slug>/brief.md` (ángulo comercial, paleta y estructura acorde al sector).
2. Ejecuta `node scripts/nueva-demo.mjs <slug>`.
3. Genera `demos/<slug>/content.json` siguiendo `.claude/agents/copy-seo.md` (español de España, sin datos inventados, FAQs GEO y `jsonLd`).
4. Diseña y escribe `demos/<slug>/src/pages/index.astro` aplicando `frontend-design` y las reglas de diseño y conversión de este documento.
5. Al terminar, el hook `Stop` compila y actualiza `entrega/preview-comercial.png` y `entrega/qa-report.md`. Si reporta fallo, corrige (máx. 2 rondas).
6. Devuelve resumen conciso: estado del QA, ruta de `preview-comercial.png` y el comando `node scripts/desplegar-demo.mjs <slug>`.
- **Seguridad basica (siempre, incluso en demos):** Nunca escribas API keys, tokens, contrasenas ni credenciales en el codigo, en content.json ni en public/. Usa siempre variables de entorno (.env ignorado en Git) y manten rel="noopener noreferrer" en todo target="_blank".
