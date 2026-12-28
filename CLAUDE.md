# Fábrica de Demos

Pipeline ligero para crear webs estáticas profesionales de negocios locales (oficios/reformas/climatización y clínicas locales) a partir de un `leads/<slug>.json`.

## Reglas de oro (ahorro de tokens y cero atascos)
- Nunca lances subagentes en segundo plano ni dupliques agentes.
- Nunca ejecutes `npm install` ni `npm create astro` dentro de `demos/<slug>/`: Astro, Tailwind v4 y Playwright ya están en la raíz.
- Para inicializar una demo nueva, ejecuta siempre: `node scripts/nueva-demo.mjs <slug>`.
- El build, Playwright, capturas (`desktop.png`, `mobile.png`, `preview-comercial.png`) y `qa-report.md` se generan con `node scripts/cerrar-demo.mjs <slug>` (además, el hook `Stop` lo ejecuta automáticamente al terminar si hubo cambios en `src/`).

## Flujo de creación de una demo (`leads/<slug>.json`)
1. Valida el JSON contra `leads/lead.schema.json` y crea `demos/<slug>/brief.md` (ángulo comercial, paleta y estructura acorde al sector).
2. Ejecuta `node scripts/nueva-demo.mjs <slug>`.
3. Genera `demos/<slug>/content.json` siguiendo `.claude/agents/copy-seo.md` (español de España, sin datos inventados, FAQs GEO y `jsonLd`).
4. Diseña y escribe `demos/<slug>/src/pages/index.astro` (y componentes en `src/components/` si hacen falta) aplicando `frontend-design`, evitando diseños genéricos, mobile-first, con WhatsApp/llamada visibles, reseñas, zonas, FAQs y `jsonLd`.
5. Al terminar, el hook `Stop` compila `dist/` y genera `demos/<slug>/entrega/preview-comercial.png` y `qa-report.md`. Si reporta fallo, corrige (máximo 2 rondas).
6. Devuelve resumen conciso: estado del QA, ruta de `preview-comercial.png` y comando para previsualizar o desplegar en Cloudflare Pages.