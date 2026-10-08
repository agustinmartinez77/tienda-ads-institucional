// Métricas de audiencia y 1st party data. Fuente única: docs/prompt-sitio-tiendaads.md,
// sección "3. Audiencias & 1st Party Data".
//
// Todas las cifras son reales y verificables: no redondear, no "mejorar", no promediar.
// Si un dato falta, va como TODO visible, nunca como estimación.

/** Datos concretos del ecosistema Tienda Inglesa. */
export const ecosistema = {
  /** Clientes identificados dentro de planes de fidelización. */
  clientesIdentificados: 600_000,
  /** Tickets anuales de fidelización. */
  ticketsAnuales: 12_000_000,
  /** Facturación promedio por cliente, en pesos uruguayos. */
  facturacionPromedioPorCliente: 30_000,
  /** Tickets por cliente, en promedio. */
  ticketsPorCliente: 20,
  /** Visitas fidelizadas anuales en tiendas. */
  visitasFidelizadasAnuales: 4_000_000,
  /** Sucursales en las principales zonas comerciales del país. */
  sucursales: 20,
  /**
   * El principio de concentración: los clientes de RFM 4 y 5 son el 30% de los
   * clientes y explican el 87% de la facturación y el 84% de los tickets.
   */
  concentracion: { clientes: 30, facturacion: 87, tickets: 84 },
};

/** Metodología de segmentación RFM: las tres variables, con la definición del deck. */
export const rfm = [
  { nombre: 'Recencia', descripcion: 'Cantidad de días desde la última compra.' },
  { nombre: 'Frecuencia', descripcion: 'Cantidad de tickets en los últimos 12 meses.' },
  { nombre: 'Valor monetario', descripcion: 'Facturación en los últimos 12 meses.' },
];

/** Ejes por los que TiendaAds segmenta su base. */
export const ejesSegmentacion = [
  'Audiencias por categoría',
  'Demográficas (edad, género)',
  'Nivel socioeconómico',
  'Estructura familiar',
  'Día y horario',
  'Conducta',
  'Modelo RFM',
  'Lookalikes: potenciales clientes en base a clientes fidelizados',
];

/** Ejemplos reales de segmentos, tal como los nombra el deck. */
export const segmentos = [
  'Clientes "fieles al perfume"',
  'Consumidores de cuidado capilar',
  'Amantes de las cremas corporales',
  'Clientes de stockeo',
  'Coquetas',
  'Lookalikes',
];

/** Perfil del cliente de Tienda Inglesa. Valores en porcentaje. */
export const perfil = {
  /** Clases media, media alta y alta. */
  abc1: 65,
  /** Clientes de Montevideo. */
  montevideo: 75,
  /** Clientes de Punta del Este y Atlántida. */
  puntaDelEsteYAtlantida: 25,
  /** Clientes entre 35 y 54 años. */
  entre35y54: 42,
  /**
   * Distribución por sexo in-store: 58% / 42%.
   * TODO cliente: el deck no indica a qué sexo corresponde cada porcentaje.
   */
  sexoInstore: [58, 42],
};

/** Clientes TOP: 9% de la base. */
export const clientesTop = {
  porcentajeBase: 9,
  personas: 54_000,
  categoriasPreferidas: ['Almacén', 'Frescos', 'Bebidas sin alcohol', 'Limpieza', 'Congelados'],
  /** Porcentaje de los clientes TOP que compra en eCommerce. */
  compranEnEcommerce: 10,
};

/** Clientes VIP: 2% de la base. Se eligen los mejores 10.000 por año. */
export const clientesVip = {
  porcentajeBase: 2,
  personas: 10_000,
  categoriasPreferidas: ['Frescos', 'Almacén', 'Bebidas sin alcohol', 'Perfumería', 'Congelados'],
  /** Porcentaje de los clientes VIP que compra en eCommerce. */
  compranEnEcommerce: 13,
};

/** eCommerce de Tienda Inglesa. */
export const ecommerce = {
  /** Porcentaje de las ventas totales de Tienda que representa el canal. */
  porcentajeVentasTotales: 8,
  posicionMercado: 'Top 5 de eCommerce en Uruguay',
  sesiones2025: 20_000_000,
  ordenes2025: 460_000,
  /** Crecimiento, en porcentaje. */
  crecimiento: 25,
  /**
   * Ticket promedio en pesos uruguayos.
   * TODO cliente: el deck declara estas cifras dos veces con valores distintos
   * ($5.000 / $2.500 en la sección de eCommerce, $4.5k / $2k en la de propuesta de
   * valor). Se cargan las primeras, que están en el contexto más claro. Confirmar
   * antes de publicar.
   */
  ticketPromedioSuper: 5_000,
  ticketPromedioExpress: 2_500,
  /** El mismo patrón de concentración que el ecosistema, medido en eCommerce. */
  concentracion: { clientes: 25, facturacion: 75, tickets: 79 },
  /**
   * Distribución por sexo: 65% / 35%.
   * TODO cliente: el deck no indica a qué sexo corresponde cada porcentaje.
   */
  sexo: [65, 35],
  /** Cortes de edad, en porcentaje. Suman 100. */
  edad: [
    { nombre: 'Menos de 30', valor: 10 },
    { nombre: '31 a 50', valor: 46 },
    { nombre: '51 a 70', valor: 29 },
    { nombre: 'Más de 70', valor: 15 },
  ],
};

/**
 * Mix de categorías, en porcentaje, para comparar los dos canales.
 * El deck redondea: la serie de eCommerce suma 96 y la de in-store suma 100.
 * Las dos series se cargan en el orden en que las presenta el deck.
 */
export const categorias = {
  /** Mix por órdenes en eCommerce. */
  ecommerce: [
    { nombre: 'Frescos', valor: 38 },
    { nombre: 'Almacén', valor: 32 },
    { nombre: 'Bebidas', valor: 8 },
    { nombre: 'Limpieza & Perfumería', valor: 8 },
    { nombre: 'Lácteos', valor: 6 },
    { nombre: 'Electros', valor: 2 },
    { nombre: 'Bebidas con alcohol', valor: 2 },
  ],
  /** Mix in-store. */
  instore: [
    { nombre: 'Frescos', valor: 45 },
    { nombre: 'Almacén', valor: 18 },
    { nombre: 'Electros', valor: 10 },
    { nombre: 'Bebidas', valor: 8 },
    { nombre: 'Bebidas con alcohol', valor: 7 },
    { nombre: 'Perfumería & Limpieza', valor: 6 },
    { nombre: 'Lácteos', valor: 6 },
  ],
};

/**
 * TODO cliente: split de búsquedas en Search — el deck da dos versiones que no cierran entre sí.
 * Versión A (por porcentaje): 70% consideración (búsquedas por categoría o producto) / 30%
 * conversión (búsquedas por marca).
 * Versión B (por volumen): ~75.000 búsquedas por categoría o producto / ~5.000 búsquedas por
 * marca, que da 93,75% / 6,25%, no 70% / 30%.
 * Ninguna de las dos versiones se carga acá: son incompatibles entre sí y no hay forma de
 * reconciliarlas sin una definición del cliente. La Task que renderice el gráfico de Search
 * (Task 10) tiene que elegir una fuente —o pedir la reconciliación— antes de graficar; no
 * asumir ninguna de las dos en silencio.
 */

/** Qué incluye el portal de autogestión de data. */
export const plataformaData = [
  'Dashboard personalizado',
  'Inventario',
  'Usuarios',
  'Clasificación de usuarios',
  'Top de productos',
  'Evolución de facturación',
  'Evolución de ventas',
  'Unidades',
  'Comparativo contra mes anterior',
  'Comparativo contra año anterior',
];
