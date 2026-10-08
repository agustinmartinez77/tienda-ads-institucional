import type { Caso } from './tipos';

// Casos de éxito. Fuente única: docs/prompt-sitio-tiendaads.md,
// sección "5. Resultados / Casos de éxito".
//
// El caso Avanti es real y sus cifras son verificables: los totales del desglose
// por formato cierran exactamente en 200.403 impresiones y 2.197 clicks.
// Los otros dos casos son ilustrativos y están marcados como tales.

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

  // TODO cliente: reemplazar por caso real
  // Marca genérica y cifras ilustrativas, coherentes con los rangos de CTR del catálogo.
  // No son datos de un anunciante real.
  {
    id: 'caso-ilustrativo-cuidado-capilar',
    marca: 'Marca de cuidado capilar',
    campana: 'Campaña ilustrativa',
    categoria: 'Cuidado capilar',
    periodo: '30 días',
    objetivo: 'Consideración y performance',
    impresiones: 187_000,
    clicks: 2_831,
    ctr: 1.5,
    resumen:
      'Caso ilustrativo: combinación de formatos de alcance masivo en el Home con formatos de alta intención en el listado y la búsqueda. Las cifras son de ejemplo y están pendientes de reemplazo por un caso real.',
    desglose: [
      { formato: 'Banner Home — Slider Exposición FULL', impresiones: 120_000, clicks: 1_440, ctr: 1.2 },
      { formato: 'First Position', impresiones: 30_000, clicks: 1_050, ctr: 3.5 },
      { formato: 'Banner Categoría — Exposición Media', impresiones: 25_000, clicks: 125, ctr: 0.5 },
      { formato: 'Search', impresiones: 12_000, clicks: 216, ctr: 1.8 },
    ],
    ilustrativo: true,
  },

  // TODO cliente: reemplazar por caso real
  // Marca genérica y cifras ilustrativas, coherentes con los rangos de CTR del catálogo.
  // No son datos de un anunciante real.
  {
    id: 'caso-ilustrativo-bebidas-sin-alcohol',
    marca: 'Marca de bebidas sin alcohol',
    campana: 'Campaña ilustrativa',
    categoria: 'Bebidas sin alcohol',
    periodo: '30 días',
    objetivo: 'Awareness y conversión',
    impresiones: 270_000,
    clicks: 1_790,
    ctr: 0.7,
    resumen:
      'Caso ilustrativo: presencia sostenida en el Home más un cierre en el check out para capturar la decisión final. Las cifras son de ejemplo y están pendientes de reemplazo por un caso real.',
    desglose: [
      { formato: 'Banner Home — Doble Exposición FULL', impresiones: 160_000, clicks: 1_120, ctr: 0.7 },
      { formato: 'Brand Shelf Home', impresiones: 90_000, clicks: 270, ctr: 0.3 },
      { formato: 'Check Out', impresiones: 20_000, clicks: 400, ctr: 2.0 },
    ],
    ilustrativo: true,
  },
];

// Giro del acumulado de Avanti en Ravioles YTD (spec, sección 5, y el propio
// `resumen` del caso: "venía 3% abajo... la dejó 10% positiva"). No es un
// campo de `Caso` porque es un dato específico del caso Avanti — el giro de
// SU categoría en el año — sin equivalente que tenga sentido pedirle a los
// dos casos ilustrativos. Vive acá, junto al caso, en vez de en un archivo
// propio (a diferencia de `search.ts`) porque es un único par de números que
// solo tiene un consumidor: `LineaGiroYTD` en `CasoDestacado.astro`.
export interface GiroAcumulado {
  desde: number;
  hasta: number;
}

export const giroAvantiYtd: GiroAcumulado = { desde: -3, hasta: 10 };
