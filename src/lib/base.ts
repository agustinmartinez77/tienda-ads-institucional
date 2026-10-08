// Normaliza `import.meta.env.BASE_URL` para que siempre termine en `/`,
// sin importar si Astro la entrega con o sin barra final (depende de
// `base` en astro.config.mjs y de si es la raíz `/` o un subdirectorio
// tipo `/tiendaads/`). Con esto, cualquier ruta interna se arma
// concatenando `${normalizarBase(base)}algo` sin duplicar ni perder la
// barra separadora.
//
// Tercer y cuarto consumidor (Nav.astro, Footer.astro) además de
// Base.astro y Logo.astro, que hasta ahora repetían esta misma lógica
// cada uno por su cuenta.
export function normalizarBase(base: string): string {
  return base.endsWith('/') ? base : `${base}/`;
}
