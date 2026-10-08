import type { Formato } from './tipos';

// Catálogo completo de formatos publicitarios de TiendaAds: 27 formatos
// (13 onsite / eCommerce, 5 de comunicación directa, 8 in-store, 1 de data).
// Fuente única: docs/prompt-sitio-tiendaads.md, sección "Catálogo completo de formatos".
//
// Normalización del funnel, definida en la spec: "Performance" del deck equivale a
// `conversion`, y el único formato marcado como "Transversal" (la Plataforma de Data)
// lleva las cuatro etapas.
//
// Todo dato que en las tablas de la spec figura como "—" queda como `undefined`.
// Nunca como cero, string vacío ni valor estimado.

// Resultados medibles comunes a los formatos onsite, según la spec:
// "Los resultados medibles comunes a los formatos onsite son: impresiones, clicks,
// CTR, GMV y unidades vendidas."
const RESULTADOS_ONSITE = ['Impresiones', 'Clicks', 'CTR', 'GMV', 'Unidades vendidas'];

export const formatos: Formato[] = [
  // ───────────────────────────────────────────────────────────────────────────
  // Onsite / eCommerce (web y app de Tienda Inglesa) — 13 formatos
  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'banner-home-slider-full',
    nombre: 'Banner Home — Slider Exposición FULL',
    canal: 'onsite',
    ubicacion: 'Carrusel superior del Home',
    descripcion: 'Banner en el carrusel superior del Home de la web y la app, en una rotación de 10 banners.',
    visibilidad: 'alta',
    performance: 'alta',
    impresionesMes: 150_000,
    disponibilidad: '10 banners rotativos',
    medidaWeb: '1920×416',
    medidaMobile: '640×260',
    resultados: RESULTADOS_ONSITE,
    funnel: ['awareness'],
    mockup: { tipo: 'onsite' },
  },
  {
    id: 'banner-home-doble-full',
    nombre: 'Banner Home — Doble Exposición FULL',
    canal: 'onsite',
    ubicacion: 'Parte media superior del Home',
    descripcion: 'Banner en la parte media superior del Home, en una rotación de 2 banners.',
    visibilidad: 'alta',
    performance: 'alta',
    impresionesMes: 215_000,
    disponibilidad: '2 banners rotativos',
    medidaWeb: '590×240',
    medidaMobile: '315×405',
    resultados: RESULTADOS_ONSITE,
    funnel: ['awareness'],
    mockup: { tipo: 'onsite' },
  },
  {
    id: 'banner-home-triple-full',
    nombre: 'Banner Home — Triple Exposición FULL',
    canal: 'onsite',
    ubicacion: 'Parte media superior del Home',
    descripcion: 'Banner en la parte media superior del Home, en una rotación de 3 banners.',
    visibilidad: 'alta',
    performance: 'medio-alta',
    impresionesMes: 215_000,
    disponibilidad: '3 banners rotativos',
    medidaWeb: '390×240',
    medidaMobile: '206×265',
    resultados: RESULTADOS_ONSITE,
    funnel: ['awareness'],
    mockup: { tipo: 'onsite' },
  },
  {
    id: 'banner-home-fijo-full',
    nombre: 'Banner Home Fijo — Exposición FULL',
    canal: 'onsite',
    ubicacion: 'Ubicación flexible en el Home',
    descripcion: 'Banner fijo y fino en el Home, con ubicación flexible dentro de la página.',
    visibilidad: 'medio-alta',
    performance: 'medio-alta',
    impresionesMes: 400_000,
    disponibilidad: '1 banner fijo fino',
    medidaWeb: '1200×62',
    medidaMobile: '640×202',
    resultados: RESULTADOS_ONSITE,
    funnel: ['awareness'],
    mockup: { tipo: 'onsite' },
  },
  {
    id: 'category-brand-home',
    nombre: 'Category Brand Home',
    canal: 'onsite',
    ubicacion: 'Categorías del Home',
    descripcion: 'Marca destacada en las categorías del Home, con una pieza por categoría.',
    visibilidad: 'alta',
    performance: 'baja',
    impresionesMes: 500_000,
    disponibilidad: '1 por categoría',
    // Medidas: "—" en la spec.
    resultados: RESULTADOS_ONSITE,
    funnel: ['awareness'],
    mockup: { tipo: 'onsite' },
  },
  {
    id: 'brand-shelf-home',
    nombre: 'Brand Shelf Home',
    canal: 'onsite',
    ubicacion: 'Home, ligado a los productos de la marca',
    descripcion: 'Espacio de marca en el Home ligado a los productos de la marca: 10 productos más un Banner Home Fijo.',
    visibilidad: 'alta',
    performance: 'alta',
    impresionesMes: 400_000,
    disponibilidad: '10 productos + Banner Home Fijo',
    medidaWeb: '1200×62',
    medidaMobile: '640×202',
    resultados: RESULTADOS_ONSITE,
    funnel: ['awareness', 'conversion'],
    mockup: { tipo: 'onsite' },
  },
  {
    id: 'category-brand-tree',
    nombre: 'Category Brand Tree',
    canal: 'onsite',
    ubicacion: 'Árbol de categorías',
    descripcion: 'Marca destacada en el árbol de categorías, con la misma cantidad de piezas que categorías.',
    visibilidad: 'media',
    performance: 'baja',
    // Imp./mes y Medidas: "—" en la spec.
    disponibilidad: 'Misma cantidad que categorías',
    resultados: RESULTADOS_ONSITE,
    funnel: ['awareness', 'consideracion'],
    mockup: { tipo: 'onsite' },
  },
  {
    id: 'banner-categoria-exposicion-media',
    nombre: 'Banner Categoría — Exposición Media',
    canal: 'onsite',
    ubicacion: 'Página de categoría',
    descripcion: 'Banner de exposición media en la página de categoría, con la misma cantidad de piezas que categorías.',
    visibilidad: 'baja',
    // La spec dice "Medio" para la performance de este formato; se normaliza a 'media',
    // el único valor del tipo Nivel que le corresponde.
    performance: 'media',
    // Imp./mes: "—" en la spec.
    disponibilidad: 'Misma cantidad que categorías',
    medidaWeb: '1390×207',
    resultados: RESULTADOS_ONSITE,
    funnel: ['consideracion'],
    mockup: { tipo: 'onsite' },
  },
  {
    id: 'first-position',
    nombre: 'First Position',
    canal: 'onsite',
    ubicacion: 'Primeras posiciones del listado por categoría',
    descripcion: 'Marca en las primeras posiciones del listado por categoría, con 10 posiciones por categoría.',
    visibilidad: 'baja',
    performance: 'muy-alta',
    ctrEsperado: '3–4%',
    // Imp./mes y Medidas: "—" en la spec.
    disponibilidad: '10 posiciones por categoría',
    resultados: RESULTADOS_ONSITE,
    // La spec dice "Conversión / Performance": ambos normalizan a 'conversion'.
    funnel: ['conversion'],
    mockup: { tipo: 'onsite' },
  },
  {
    id: 'search',
    nombre: 'Search',
    canal: 'onsite',
    ubicacion: 'Resultados de búsqueda',
    descripcion: 'Marca destacada en los resultados de búsqueda del eCommerce, sin límite de piezas.',
    visibilidad: 'baja',
    performance: 'muy-alta',
    ctrEsperado: '1–2%',
    // Imp./mes y Medidas: "—" en la spec.
    disponibilidad: 'Sin límite',
    resultados: RESULTADOS_ONSITE,
    funnel: ['consideracion', 'conversion'],
    mockup: { tipo: 'onsite' },
  },
  {
    id: 'banner-search',
    nombre: 'Banner Search',
    canal: 'onsite',
    ubicacion: 'Parte superior de la página de resultados',
    descripcion: 'Banner en la parte superior de la página de resultados de búsqueda, sin límite de piezas.',
    visibilidad: 'baja',
    performance: 'baja',
    ctrEsperado: '0,5–2%',
    // Imp./mes: "—" en la spec.
    disponibilidad: 'Sin límite',
    medidaWeb: '1390×207',
    resultados: RESULTADOS_ONSITE,
    funnel: ['consideracion'],
    mockup: { tipo: 'onsite' },
  },
  {
    id: 'landing-pantalla-extendida',
    nombre: 'Landing — Pantalla extendida',
    canal: 'onsite',
    ubicacion: 'Página de marca dentro del sitio',
    descripcion: 'Página de marca dentro del sitio, como pantalla extendida y sin límite de piezas.',
    visibilidad: 'baja',
    performance: 'alta',
    // Imp./mes y Medidas: "—" en la spec.
    disponibilidad: 'Sin límite',
    resultados: RESULTADOS_ONSITE,
    // La spec dice "Awareness · Performance"; "Performance" normaliza a 'conversion'.
    funnel: ['awareness', 'conversion'],
    mockup: { tipo: 'onsite' },
  },
  {
    id: 'check-out',
    nombre: 'Check Out',
    canal: 'onsite',
    ubicacion: 'Cierre de compra (Super, Express y Tienda Farma)',
    descripcion: 'Banner fijo en el cierre de compra de Super, Express y Tienda Farma.',
    visibilidad: 'alta',
    performance: 'alta',
    ctrEsperado: '2%',
    // Imp./mes: "—" en la spec.
    disponibilidad: '1 banner fijo',
    // TODO cliente: la spec da una única medida "412×157" sin distinguir web de mobile.
    // Queda cargada como medida web hasta que el cliente confirme a qué canal corresponde.
    medidaWeb: '412×157',
    resultados: RESULTADOS_ONSITE,
    // La spec dice "Conversión / Performance": ambos normalizan a 'conversion'.
    funnel: ['conversion'],
    mockup: { tipo: 'onsite' },
  },

  // ───────────────────────────────────────────────────────────────────────────
  // Comunicación directa (offsite y delivery) — 5 formatos
  // La spec no da visibilidad, performance, impresiones/mes ni medidas para estos
  // formatos: quedan como `undefined`.
  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'push-notification',
    nombre: 'Push Notification',
    canal: 'directa',
    ubicacion: 'App de Tienda Inglesa',
    descripcion: 'Notificación push en la app. Colapsada: título 32 caracteres, descripción 40. Expandida: título 60, descripción 200.',
    segmentacion: ['Demográfica', 'Usuario VIP', 'Historial de compra'],
    resultados: ['Envíos', 'Open rate', '% de mensajes abiertos', 'Tiempo de visualización'],
    funnel: ['consideracion', 'fidelizacion'],
    mockup: { tipo: 'ilustracion' },
  },
  {
    id: 'email-marketing',
    nombre: 'E-mail Marketing',
    canal: 'directa',
    ubicacion: 'Casilla de e-mail del cliente',
    descripcion: 'Una base de clientes fieles para fidelizar. Estrategia de e-mail con mensajes personalizados, conectando directamente con tus clientes.',
    segmentacion: ['Demográfica', 'Usuario Plus', 'Historial de compra'],
    resultados: ['Envíos', 'Open rate', '% de mensajes abiertos', 'Tiempo de visualización'],
    funnel: ['awareness', 'fidelizacion'],
    mockup: { tipo: 'ilustracion' },
  },
  {
    id: 'flyers',
    nombre: 'Flyers',
    canal: 'directa',
    ubicacion: 'Pedidos hechos desde la app',
    descripcion: 'Un folleto sumado a los pedidos que se hacen desde la app. Sirve para campañas omnicanales o para potenciar el sampling.',
    // Segmentación y Resultados: "—" en la spec.
    funnel: ['awareness'],
    mockup: { tipo: 'ilustracion' },
  },
  {
    id: 'sampling',
    nombre: 'Sampling',
    canal: 'directa',
    ubicacion: 'Pedidos hechos desde la app',
    descripcion: 'Muestra de producto dentro del pedido. Factor sorpresa y recompensa inmediata para que el cliente recuerde la marca.',
    // Segmentación y Resultados: "—" en la spec.
    funnel: ['awareness', 'fidelizacion'],
    mockup: { tipo: 'ilustracion' },
  },
  {
    id: 'bolsas-brandeadas',
    nombre: 'Bolsas Brandeadas',
    canal: 'directa',
    ubicacion: 'Entrega en la puerta del cliente',
    descripcion: 'La marca llega a la puerta del cliente. Flexible, segura, para lanzamientos, promociones y recordación, con contacto directo y constante.',
    // Segmentación y Resultados: "—" en la spec.
    funnel: ['awareness'],
    mockup: { tipo: 'ilustracion' },
  },

  // ───────────────────────────────────────────────────────────────────────────
  // In-store (los 20 locales) — 8 formatos
  // La columna "Pricing" de la spec dice "Fijo" para los ocho: va en `comercializacion`.
  // La columna "Rol" de la spec (Visibilidad / Disrupción / Impulso / Audio) no tiene
  // campo en la interfaz `Formato`; queda anotada como comentario en cada registro.
  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'pantallas-de-numeracion',
    nombre: 'Pantallas de numeración',
    canal: 'instore',
    ubicacion: 'Cajas y pasillos de espera',
    descripcion: 'Formato digital en la zona de mayor flujo: cajas y pasillos de espera. Comunica en momentos de alta atención y tiempo detenido, potenciando el recuerdo de marca. Su cercanía al punto de pago lo hace clave para cerrar la compra.',
    comercializacion: 'Fijo', // Rol en la spec: Visibilidad
    funnel: ['conversion'],
    mockup: { tipo: 'instore' },
  },
  {
    id: 'pantallas-verticales',
    nombre: 'Pantallas verticales',
    canal: 'instore',
    ubicacion: 'Pasillos principales, góndolas destacadas y zonas calientes',
    descripcion: 'Inventario digital en áreas de alto tránsito: pasillos principales, góndolas destacadas y zonas calientes. Influye justo antes del momento de elección, combinando segmentación por categoría y proximidad al producto.',
    comercializacion: 'Fijo', // Rol en la spec: Visibilidad
    funnel: ['consideracion', 'conversion'],
    mockup: { tipo: 'instore' },
  },
  {
    id: 'vidrieras-y-fachadas',
    nombre: 'Vidrieras y fachadas',
    canal: 'instore',
    ubicacion: 'Frente de los locales',
    descripcion: 'Superficies de gran visibilidad en el frente de los locales. Captan todos los flujos internos y externos. Ideal para branding masivo, lanzamientos y presencia en tienda.',
    comercializacion: 'Fijo', // Rol en la spec: Visibilidad
    funnel: ['awareness'],
    mockup: { tipo: 'instore' },
  },
  {
    id: 'cubre-alarmas',
    nombre: 'Cubre alarmas',
    canal: 'instore',
    ubicacion: 'Accesos principales',
    descripcion: 'En los accesos principales, garantizan exposición obligatoria a todos los shoppers. Impacto temprano, antes de la experiencia de compra. Para recordación, promociones y lanzamientos.',
    comercializacion: 'Fijo', // Rol en la spec: Disrupción
    funnel: ['awareness'],
    mockup: { tipo: 'instore' },
  },
  {
    id: 'estandartes-exteriores',
    nombre: 'Estandartes exteriores',
    canal: 'instore',
    ubicacion: 'Perímetro y accesos de los locales',
    descripcion: 'Visibilidad al aire libre en el perímetro y los accesos. Amplifica la cobertura más allá del interior y refuerza el reconocimiento de marca antes del ingreso.',
    comercializacion: 'Fijo', // Rol en la spec: Disrupción
    funnel: ['awareness'],
    mockup: { tipo: 'instore' },
  },
  {
    id: 'saliente-de-caja',
    nombre: 'Saliente de caja',
    canal: 'instore',
    ubicacion: 'Línea de cajas',
    descripcion: 'Soporte físico en la línea de cajas, donde se concentran las decisiones de impulso y la recordación de última instancia. Táctico, cercano y efectivo.',
    comercializacion: 'Fijo', // Rol en la spec: Impulso
    funnel: ['conversion'],
    mockup: { tipo: 'instore' },
  },
  {
    id: 'carpa-de-bloqueo-de-cinta',
    nombre: 'Carpa de bloqueo de cinta',
    canal: 'instore',
    ubicacion: 'Bloqueo de cinta de las cajas',
    descripcion: 'Formato exclusivo en el bloqueo de cinta de las cajas, con contacto visual directo y sostenido durante la espera y el pago. Atención plena en un momento de mínima distracción.',
    comercializacion: 'Fijo', // Rol en la spec: Impulso
    funnel: ['conversion'],
    mockup: { tipo: 'instore' },
  },
  {
    id: 'tienda-radio',
    nombre: 'Tienda Radio',
    canal: 'instore',
    ubicacion: 'Canal de audio in-store de Tienda Inglesa',
    descripcion: 'El canal de audio in-store de Tienda Inglesa. Pauta dinámica y contextual para comunicar promociones, lanzamientos y branding directamente en el punto de decisión. Requiere archivo mp4.',
    comercializacion: 'Fijo', // Rol en la spec: Audio
    funnel: ['awareness', 'consideracion'],
    mockup: { tipo: 'instore' },
  },

  // ───────────────────────────────────────────────────────────────────────────
  // Data — 1 formato
  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'plataforma-de-data',
    nombre: 'Plataforma de Data',
    canal: 'data',
    ubicacion: 'Portal de autogestión',
    descripcion: 'Portal de autogestión con la data de negocio para tomar decisiones de marca: dashboard personalizado, inventario, usuarios y su clasificación, top de productos, evolución de facturación y de ventas, unidades, y comparativos contra mes anterior y año anterior.',
    // La spec lo marca "Transversal": lleva las cuatro etapas y aparece en cualquier filtro.
    funnel: ['awareness', 'consideracion', 'conversion', 'fidelizacion'],
    mockup: { tipo: 'ilustracion' },
  },
];
