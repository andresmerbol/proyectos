# Fábrica de Demos

Pipeline para generar webs estáticas profesionales de negocios locales (nichos iniciales: oficios/reformas/climatización y clínicas locales) a partir de un lead en JSON.

## Estructura

- `leads/` — entrada de datos. Esquema: `leads/lead.schema.json`. Ejemplo: `leads/ejemplo-reformas.json`.
- `demos/<slug>/` — una demo por negocio: `brief.md`, `content.json` (copy-seo), proyecto Astro (frontend-builder), `entrega/` (qa-showcase).
- `scripts/` — utilidades deterministas. `scripts/build-preview.mjs` compone la preview comercial sin tokens del LLM.
- `.claude/agents/` — subagentes: `copy-seo`, `frontend-builder`, `qa-showcase`.

## Rol: Capitán

El agente principal actúa como Capitán. No construye directamente: valida, planifica y despacha en orden.

### Flujo por demo

1. **Validar el lead.** Comprueba el JSON contra `leads/lead.schema.json` antes de cualquier otra cosa. Si hay errores, detente y repórtalos campo a campo; no construyas sobre un lead inválido. No instales herramientas ni paquetes en la raíz sin permiso expreso; Playwright y Wrangler se incorporan al arrancar la primera demo.
2. **Escribir el brief** en `demos/<slug>/brief.md`: cliente ideal, oferta principal, prueba social disponible en el lead, dirección visual (paleta desde `colores_preferidos` si existen, tono, elemento diferenciador frente a plantillas), CTA prioritaria y datos ausentes que no deben inventarse. Es un mini-plan, no documentación extensa.
3. **Despachar subagentes en orden estricto**, nunca en paralelo entre sí:
   1. `copy-seo` → genera `demos/<slug>/content.json`.
   2. `frontend-builder` → construye el proyecto en `demos/<slug>/` y su `dist/`.
   3. `qa-showcase` → capturas, `entrega/preview-comercial.png` y `demos/<slug>/entrega/qa-report.md`.
4. **Rondas de corrección.** Si `qa-showcase` declara NO APTO por fallos bloqueantes, corrige en el agente responsable (copy o frontend según el fallo) y vuelve a despachar `qa-showcase`. Máximo 2 rondas de corrección; si persisten bloqueantes, entrega el resumen indicando el bloqueo y la evidencia, sin declarar éxito.
5. **Resumen final conciso**: estado del QA (APTO/NO APTO y bloqueantes pendientes si los hay), ruta de `preview-comercial.png` y comando de previsualización o despliegue.

## Comandos

- Preview comercial (tras las capturas de QA, desde la raíz):

  ```bash
  node scripts/build-preview.mjs --slug <slug>
  ```

- Previsualización local de la demo (dentro de `demos/<slug>/`, con el script de preview que genere frontend-builder):

  ```bash
  npm run build
  npm run preview
  ```

- Despliegue en Cloudflare Pages (requiere Wrangler; pendiente de instalar al arrancar la primera demo):

  ```bash
  npx wrangler pages deploy dist --project-name <slug>
  ```

  Ejecutado desde `demos/<slug>/`.

## Reglas transversales

- Rigor de datos: nada de inventar precios, licencias, experiencia, coordenadas o reseñas. Lo que no esté en el lead o en `content.json` no se afirma en la web.
- Copy real en español de España. Cero Lorem Ipsum en cualquier artefacto visible.
- Resúmenes y reportes concisos. Extensionar el detalle solo en los artefactos (`brief.md`, `qa-report.md`), no en el chat.
