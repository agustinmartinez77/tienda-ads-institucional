import type { Caso, CasoCampana } from './tipos';

// Avanti: docs/prompt-sitio-tiendaads.md, sección "5. Resultados / Casos de éxito".
// Nestlé y Pato: reportes del cliente, trazados en docs/casos-reales-fuentes.md.
//
// El caso Avanti es real y sus cifras son verificables: los totales del desglose
// por formato cierran exactamente en 200.403 impresiones y 2.197 clicks.
// Nestlé y Pato se publican en casosCampana, con métricas propias de sus reportes.

export const casos: Caso[] = [
  {
    id: 'avanti',
    marca: 'Avanti',
    campana: 'Doble Bolsa',
    categoria: 'Ravioles',
    periodo: 'Junio, 30 días',
    objetivo: 'Consideración y performance',
    impresiones: 200_403,
    clicks: 2_197,
    ctr: 1.1,
    resumen:
      'La campaña logró al cierre del mes la mejor performance de facturación de la categoría Ravioles entre 2025 y 2026, empujando las ventas de la categoría casi 190% por encima del mes anterior y 65% por encima del mismo período del año pasado. En el acumulado del año, Avanti en Ravioles venía 3% abajo; junio revirtió la tendencia y la dejó 10% positiva.',
    // Cifras del reporte de campaña (resources/Avanti Reporte...pdf, pag. 6),
    // las mismas que ya estan en `resumen`. El test de casos.test.ts verifica
    // que no se despeguen del texto.
    impacto: {
      titular:
        'La mejor performance de facturación de la categoría Ravioles entre 2025 y 2026.',
      vsMesAnterior: { porcentaje: 190, aproximado: true },
      vsAnioAnterior: { porcentaje: 65, aproximado: false },
    },
    desglose: [
      { formato: 'Brand Shelf Home', impresiones: 78_486, clicks: 186, ctr: 0.23 },
      { formato: 'First Position — Big Category (Almacén)', impresiones: 63_862, clicks: 1_330, ctr: 2.0 },
      { formato: 'Banner Home Slider', impresiones: 23_007, clicks: 349, ctr: 1.5 },
      { formato: 'Banner Home Fijo', impresiones: 16_697, clicks: 49, ctr: 0.3 },
      { formato: 'Banner Check Out', impresiones: 9_891, clicks: 96, ctr: 1.0 },
      { formato: 'Search (por género y rango etario)', impresiones: 7_732, clicks: 169, ctr: 2.1 },
      { formato: 'Search Banner', impresiones: 728, clicks: 18, ctr: 2.4 },
    ],
    ilustrativo: false,
  },

];

// Giro del acumulado de Avanti en Ravioles YTD (spec, sección 5, y el propio
// `resumen` del caso: "venía 3% abajo... la dejó 10% positiva"). No es un
// campo de `Caso` porque es un dato específico del caso Avanti — el giro de
// SU categoría en el año — sin equivalente que tenga sentido pedirle a los
// demás casos de campaña. Vive acá, junto al caso, en vez de en un archivo
// propio (a diferencia de `search.ts`) porque es un único par de números que
// solo tiene un consumidor: `LineaGiroYTD` en `CasoDestacado.astro`.
export interface GiroAcumulado {
  desde: number;
  hasta: number;
}

export const giroAvantiYtd: GiroAcumulado = { desde: -3, hasta: 10 };

// Fuentes y salvedades documentadas en docs/casos-reales-fuentes.md.
export const casosCampana: CasoCampana[] = [
  {
    id: 'nestle-una-buena-promo', marca: 'Nestlé', campana: 'Una Buena Promo',
    periodo: 'Agosto 2026', categoria: 'Café', objetivo: 'Campaña omnicanal',
    titular: 'Una promo en todo el recorrido. Más unidades vendidas.',
    resumen: 'Nescafé, Bracafé y Dolce Gusto combinaron la Home de la web y la app con pantallas en los locales de Tienda Inglesa.',
    resultados: [
      { valor: 40, prefijo: '+', sufijo: '%', etiqueta: 'Unidades vendidas', contexto: 'Nestlé · agosto vs. julio 2026' },
      { valor: 22, prefijo: '+', sufijo: '%', etiqueta: 'Facturación', contexto: 'Nestlé · agosto vs. julio 2026' },
      { valor: 25, prefijo: '+', sufijo: 'pp', etiqueta: 'Participación en unidades', contexto: 'Productos de la promo: del 48% al 73% del total Nestlé · junio vs. agosto' },
    ],
    alcance: [
      { valor: 267918, etiqueta: 'Impresiones online' },
      { valor: 262000, etiqueta: 'Impactos in-store' },
      { valor: 15, sufijo: '%', etiqueta: 'Clientes alcanzados en eCommerce' },
    ],
    desafio: 'Activar una promoción cuya participación sucedía por WhatsApp justo en el momento de elegir el café.',
    estrategia: 'Banners slider, fijo y doble en la Home de la web y la app, más pantallas verticales en accesos y pasillos y pantallas de numeración en mostradores.',
    comparaciones: [
      { etiqueta: 'Participación en facturación', desde: 52, hasta: 70 },
      { etiqueta: 'Participación en unidades', desde: 48, hasta: 73 },
    ],
    contextoComparaciones: 'Productos promocionados sobre el total de Nestlé. Junio vs. agosto 2026.',
    audiencia: [
      { etiqueta: 'Género', valor: '60% mujeres' },
      { etiqueta: 'Edad principal', valor: '36 a 45 años' },
      { etiqueta: 'Canal destacado', valor: 'eCommerce' },
    ],
    imagen: { archivo: 'img/casos/nestle-una-buena-promo.jpg', ancho: 1155, alto: 521, alt: 'Una Buena Promo de Nestlé en la Home de Tienda Inglesa', pie: 'Pieza de la campaña en la Home de Tienda Inglesa.' },
    fuente: 'Fuente: Tienda Ads · reporte de campaña Nestlé, agosto 2026. Ventas y facturación vs. julio; participación vs. junio.',
  },
  {
    id: 'pato-spray-block', marca: 'Pato', campana: 'Lanzamiento Purific Spray & Block',
    periodo: 'Julio y agosto 2026', categoria: 'Cuidado del hogar', objetivo: 'Lanzamiento · web y app',
    titular: 'Un lanzamiento que sumó nuevos compradores a la marca.',
    resumen: 'S.C. Johnson combinó visibilidad en el recorrido de compra con un incentivo de 10% OFF exclusivo de web y app para impulsar la prueba del producto.',
    resultados: [
      { valor: 71, sufijo: '%', etiqueta: 'New to Brand', contexto: 'Compradores que no habían comprado Pato en Tienda Inglesa' },
      { valor: 75, sufijo: '%', etiqueta: 'Nuevos compradores del producto', contexto: 'Entre quienes compraron Spray & Block durante la campaña' },
      { valor: 9, sufijo: '%', etiqueta: 'Volvieron a comprarlo', contexto: 'Entre quienes compraron Pato Spray & Block' },
    ],
    alcance: [
      { valor: 1.2, sufijo: 'M', etiqueta: 'Impresiones en campaña' },
      { valor: 32, sufijo: '%', etiqueta: 'Usuarios impactados', contexto: 'Sobre los usuarios que ingresaron' },
      { valor: 38, sufijo: '%', etiqueta: 'Nuevos clientes de Pato', contexto: 'Ingresaron a la marca por Spray & Block' },
    ],
    desafio: 'Dar a conocer un producto nuevo para bloquear olores del inodoro y lograr que el cliente entendiera rápidamente qué era y por qué probarlo.',
    estrategia: 'Formatos de awareness, consideración y conversión en web y app: presencia en la Home, la categoría, la góndola digital y el carrito, con un incentivo de 10% OFF.',
    audiencia: [
      { etiqueta: 'Género', valor: '65% mujeres' },
      { etiqueta: 'Edad principal', valor: '36 a 45 años', contexto: '25% de los compradores' },
      { etiqueta: 'Día de mayor venta', valor: 'Miércoles', contexto: '31% de los compradores' },
      { etiqueta: 'Tipo de compra', valor: 'Planificada' },
    ],
    imagen: { archivo: 'img/casos/pato-spray-block.jpg', ancho: 1163, alto: 528, alt: 'Lanzamiento de Pato Spray & Block en la Home de Tienda Inglesa', pie: 'Creatividad de lanzamiento en la Home de Tienda Inglesa.' },
    fuente: 'Fuente: Tienda Ads · reporte Pato Purific Spray & Block. Campaña de julio y agosto 2026; resultados y alcance reportados para julio 2026.',
  },
];
