import type { APIRoute } from 'astro';
import { normalizarBase } from '../lib/base';

// `robots.txt` como endpoint, no como archivo estático en `public/`: el
// sitemap que apunta tiene que resolver contra `site` + `base` (el mismo par
// que arma el resto del sitio via `normalizarBase()`), y esos dos valores
// solo se conocen en build time (`SITE_URL` / `BASE_PATH`, ver
// astro.config.mjs). Un `public/robots.txt` fijo no podría apuntar al
// sitemap correcto en las dos formas de deploy (GitHub Pages en la raíz vs.
// servidor propio bajo un subdirectorio) sin editarlo a mano en cada build.
export const GET: APIRoute = ({ site }) => {
  const base = normalizarBase(import.meta.env.BASE_URL);
  const sitemapUrl = new URL(`${base}sitemap-index.xml`, site);

  const cuerpo = `User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`;

  return new Response(cuerpo, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
