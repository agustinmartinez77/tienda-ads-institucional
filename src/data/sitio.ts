// Datos globales del sitio: metadatos y contacto.
// Fuente: docs/prompt-sitio-tiendaads.md.

export const sitio = {
  nombre: 'TiendaAds',
  titulo: 'TiendaAds — Retail Media de Tienda Inglesa',
  descripcion:
    'Tienda Ads es el ecosistema de Retail Media de Tienda Inglesa y Tienda Farma: medios digitales, punto de venta y 1st party data para marcas que quieren vender más.',
  lang: 'es-UY',
};

/**
 * TODO cliente: faltan los datos de contacto comercial, las redes sociales y la URL
 * de Tienda Inglesa. No inventar teléfono, dirección, e-mail ni handles: hasta que el
 * cliente los pase, estos campos quedan en `undefined` y el footer tiene que mostrar
 * solo lo que sí está confirmado.
 */
export const contacto = {
  // TODO cliente: teléfono de contacto comercial
  telefono: undefined as string | undefined,
  // TODO cliente: dirección
  direccion: undefined as string | undefined,
  // Contacto comercial confirmado en la devolución del 14/10/2026.
  email: 'bruno.quartara@thespotlab.com' as string | undefined,
  // TODO cliente: URL del sitio de Tienda Inglesa para el enlace del footer
  urlTiendaInglesa: undefined as string | undefined,
  // TODO cliente: redes sociales de TiendaAds
  redes: [] as { nombre: string; url: string }[],
};
