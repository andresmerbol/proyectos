---
name: produccion-segura
description: Endurece y audita una web Astro + Tailwind v4 en Cloudflare Pages al pasar de demo a produccion definitiva (cabeceras HTTP, formularios, secretos, XSS, limpieza, RGPD y QA sin romper nada). Invocar unicamente al pasar una demo a produccion o cuando se pida auditoria de seguridad.
---

# Patrón de Seguridad y Paso a Producción (Astro + Cloudflare Pages)

Aplica esta lista de verificación únicamente cuando una demo pase a versión definitiva de cliente (Fase 3 / Fase 4). No añadas complejidad innecesaria (no inventes bases de datos, paneles de administración ni sistemas de login en webs estáticas).

## Reglas de operación
- Trabaja en cambios quirúrgicos y cortos por archivo para no saturar el contexto.
- No ejecutes `npm audit fix --force` ni actualices versiones mayores a ciegas.
- No rompas estilos, SEO, JSON-LD ni enlaces funcionales; tras los cambios, valida siempre con `node scripts/cerrar-demo.mjs <slug>`.

## 1. Apagado de modo demo / debug
- Cambia `DEMO_MODE = false`.
- Elimina `<meta name="robots" content="noindex, nofollow">` y cualquier banda o aviso de vista previa temporal.
- Elimina `console.log`, código comentado de pruebas, datos ficticios o textos provisionales.
- Verifica que no se generen ni expongan *source maps* innecesarios en producción.

## 2. Secretos, variables de entorno y Git
- Verifica que no haya API keys privadas, tokens de Cloudflare/Wrangler, contraseñas ni credenciales hardcodeadas en `src/`, `public/` o `content.json`.
- Comprueba que `.gitignore` cubra `.env`, `.env.*`, archivos temporales de auditoría (`*-web-actual.html`) y credenciales locales.
- Si existe algún endpoint o Worker que use claves secretas, usa exclusivamente variables de entorno en Cloudflare (nunca prefijadas con `PUBLIC_` si son privadas).

## 3. Cabeceras de seguridad en Cloudflare Pages (`public/_headers`)
Crea o actualiza `demos/<slug>/public/_headers` ajustando `connect-src`, `frame-src` y `form-action` únicamente a los dominios reales que use la web:

```text
/*
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' [https://challenges.cloudflare.com](https://challenges.cloudflare.com); style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' [https://api.web3forms.com](https://api.web3forms.com) [https://formspree.io](https://formspree.io); frame-src [https://www.google.com](https://www.google.com) [https://challenges.cloudflare.com](https://challenges.cloudflare.com); frame-ancestors 'none'; base-uri 'self'; form-action 'self' [https://api.web3forms.com](https://api.web3forms.com) [https://formspree.io](https://formspree.io)