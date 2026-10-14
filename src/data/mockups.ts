// Datos de presentación de los mockups del Media Kit: qué imagen le
// corresponde a cada formato, sus dimensiones reales y en qué parte de la
// imagen está el soporte publicitario (la "zona" que el resaltado animado
// señala). También las 6 escenas dibujadas en SVG de los formatos
// `mockup.tipo: 'ilustracion'` (`ESCENAS`, más abajo): viven acá y no en
// `MockupIlustracion.astro` porque son la misma clase de dato que `MOCKUPS`
// —cómo se dibuja el mockup, no el catálogo del cliente— y porque
// `zonaDe()` tiene que moverse junto con las escenas que posiciona.
//
// Vive en `src/data/` y no en `src/lib/` (fix ronda 1 de la revisión de
// Task 11): es una tabla de datos de ~250 líneas con un solo helper de una
// línea cada dataset, no una utilidad angosta. `src/lib/` queda para
// funciones como `normalizarBase()`.
//
// Distinto de `src/data/formatos.ts` igual: eso es el catálogo de formatos
// (dato del cliente, verificado celda por celda en la Task 3) y esto es cómo
// se DIBUJA el mockup. `formatos.ts` solo declara el TIPO de mockup
// (`mockup.tipo`); las coordenadas del resaltado son decisión de esta tarea
// y cambian si se recorta distinto una imagen.
//
// Las coordenadas de MOCKUPS son PORCENTAJES de la imagen ya recortada, y
// salen impresas por `tools/curar-mediakit.py` — el mismo script que
// produce los WebP de `public/img/`. Si se cambia un recorte allá, hay que
// copiar de nuevo los porcentajes acá: son la única cosa duplicada entre los
// dos lados, y está duplicada porque el sitio no puede leer un .py en build.
//
// Las ocho capturas mobile se sirven como JPG/PNG originales, sin recorte,
// reducción ni recompresión. `extension` distingue esos archivos de los WebP.
// `ancho`/`alto` son las dimensiones exactas del archivo. Van al `<img>`
// como atributos para que el navegador reserve el espacio antes de bajar la
// imagen (los 27 mockups viven dentro de `<dialog>` cerrados y se bajan
// recién al abrirlos: sin dimensiones explícitas eso sería un salto de
// layout garantizado).

export type FormaMockup = 'celular' | 'notebook';

/** Rectángulo del soporte publicitario, en % de la imagen. */
export interface ZonaMockup {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

/**
 * `pieza` es qué dibuja el sitio ENCIMA de la zona:
 *  - `banner` / `circulo`: una pieza genérica de TiendaAds (azul + coral +
 *    isotipo). Va en las zonas donde el deck traía una creatividad de un
 *    tercero (que `curar-mediakit.py` ya tapó con azul de marca en el
 *    bitmap) y en las que en la captura están vacías.
 *  - `ninguna`: la zona muestra contenido real de Tienda Inglesa que ES el
 *    formato (una fila de productos, un espacio de marca, una landing) y
 *    reemplazarlo por un placeholder destruiría el mockup.
 */
export type PiezaMockup = 'banner' | 'circulo' | 'ninguna';

export interface DatosMockup {
  /** Ruta bajo `public/`, sin extensión ni sufijo de densidad. */
  archivo: string;
  /** Las capturas originales conservan su formato; el resto usa WebP. */
  extension?: 'jpg' | 'png' | 'webp';
  ancho: number;
  alto: number;
  alt: string;
  forma?: FormaMockup;
  zonas: ZonaMockup[];
  pieza: PiezaMockup;
}

const z = (x: number, y: number, ancho: number, alto: number): ZonaMockup => ({ x, y, ancho, alto });

// First Position y Search señalan las mismas posiciones patrocinadas.
const ZONAS_POSICIONES_MOBILE = [z(0.8, 24.3, 48.6, 33), z(50.6, 24.3, 48.6, 33)];

export const MOCKUPS: Record<string, DatosMockup> = {
  // ── Onsite / eCommerce ────────────────────────────────────────────────
  'banner-home-slider-full': {
    archivo: 'img/onsite/banner-home-slider-full',
    extension: 'jpg',
    ancho: 710,
    alto: 1536,
    forma: 'celular',
    alt: 'Home móvil de Tienda Inglesa con el banner principal del Home señalado.',
    zonas: [z(2.5, 43.2, 95, 18)],
    pieza: 'ninguna',
  },
  'banner-home-doble-full': {
    archivo: 'img/onsite/banner-home-doble-full',
    extension: 'jpg',
    ancho: 710,
    alto: 1536,
    forma: 'celular',
    alt: 'Home móvil de Tienda Inglesa con los dos banners superiores: Ofertas tuyas y Nappo.',
    zonas: [z(2.5, 23, 45.5, 27.1), z(52, 23, 45.5, 27.1)],
    pieza: 'ninguna',
  },
  'banner-home-triple-full': {
    archivo: 'img/onsite/banner-home-triple-full',
    extension: 'jpg',
    ancho: 710,
    alto: 1536,
    forma: 'celular',
    alt: 'Home móvil de Tienda Inglesa con los tres banners superiores de categoría señalados.',
    zonas: [z(2.5, 13, 28.5, 16.7), z(35.7, 13, 28.5, 16.7), z(69, 13, 28.5, 16.7)],
    pieza: 'ninguna',
  },
  'banner-home-fijo-full': {
    archivo: 'img/onsite/banner-home-fijo-full',
    extension: 'jpg',
    ancho: 710,
    alto: 1536,
    forma: 'celular',
    alt: 'Home móvil de Tienda Inglesa con el banner fijo de Temporada de Limpieza señalado.',
    zonas: [z(2.5, 61.8, 95, 18)],
    pieza: 'ninguna',
  },
  'category-brand-home': {
    archivo: 'img/onsite/category-brand-home',
    extension: 'jpg',
    ancho: 710,
    alto: 1536,
    forma: 'celular',
    alt: 'Home móvil de Tienda Inglesa con un acceso de categoría señalado.',
    zonas: [z(49.5, 34.7, 17, 7.8)],
    pieza: 'ninguna',
  },
  'brand-shelf-home': {
    archivo: 'img/onsite/brand-shelf-home',
    extension: 'jpg',
    ancho: 710,
    alto: 1536,
    forma: 'celular',
    alt: 'Home móvil de Tienda Inglesa con el Brand Shelf de Dolce Gusto señalado como un único bloque.',
    zonas: [z(2.5, 22.8, 95, 59.5)],
    pieza: 'ninguna',
  },
  'category-brand-tree': {
    archivo: 'img/onsite/category-brand-tree',
    ancho: 560,
    alto: 364,
    forma: 'notebook',
    alt: 'Web de Tienda Inglesa con el árbol de categorías abierto y el panel de marca resaltado.',
    zonas: [z(58.75, 15.66, 23.75, 50.55)],
    pieza: 'banner',
  },
  'banner-categoria-exposicion-media': {
    archivo: 'img/onsite/banner-categoria-exposicion-media',
    ancho: 560,
    alto: 301,
    forma: 'notebook',
    alt: 'Página de categoría de la web de Tienda Inglesa con el banner superior resaltado.',
    zonas: [z(25, 11.63, 57.81, 15.8)],
    pieza: 'banner',
  },
  'first-position': {
    archivo: 'img/onsite/first-position',
    extension: 'png',
    ancho: 946,
    alto: 2048,
    forma: 'celular',
    alt: 'Listado móvil de Tienda Inglesa con las primeras posiciones patrocinadas señaladas.',
    zonas: ZONAS_POSICIONES_MOBILE,
    pieza: 'ninguna',
  },
  // Search reutiliza exactamente el PNG original de First Position.
  // También comparte los recuadros de las posiciones patrocinadas.
  search: {
    archivo: 'img/onsite/first-position',
    extension: 'png',
    ancho: 946,
    alto: 2048,
    forma: 'celular',
    alt: 'Listado móvil de Tienda Inglesa usado como referencia para posiciones patrocinadas en categoría y búsqueda.',
    zonas: ZONAS_POSICIONES_MOBILE,
    pieza: 'ninguna',
  },
  // Mismo origen que `first-position`/`search` (el listado de Aguas), pero
  // con el banner superior tapado y reemplazado por la pieza genérica: el
  // bitmap SÍ difiere de los otros dos, así que tiene su propio archivo. El
  // `alt` tenía el mismo problema que `search` (describía una "página de
  // resultados de búsqueda" que no es lo que la imagen muestra) y se corrige
  // acá también.
  'banner-search': {
    archivo: 'img/onsite/banner-search',
    ancho: 560,
    alto: 364,
    forma: 'notebook',
    alt: 'Listado por categoría en la web de Tienda Inglesa con el banner superior resaltado.',
    zonas: [z(27.5, 18.68, 65, 16.76)],
    pieza: 'banner',
  },
  'landing-pantalla-extendida': {
    archivo: 'img/onsite/landing-pantalla-extendida',
    ancho: 560,
    alto: 287,
    forma: 'notebook',
    alt: 'Landing de marca dentro de la web de Tienda Inglesa. Toda la página corresponde al espacio publicitario.',
    zonas: [],
    pieza: 'ninguna',
  },
  'check-out': {
    archivo: 'img/onsite/check-out',
    extension: 'png',
    ancho: 946,
    alto: 2048,
    forma: 'celular',
    alt: 'Checkout móvil de Tienda Inglesa con el banner promocional del carrito señalado.',
    zonas: [z(30.76, 15.09, 66.7, 11.82)],
    pieza: 'ninguna',
  },

  // ── In-store ──────────────────────────────────────────────────────────
  // Fotos reales de local, sin retoque. Las marcas de terceros que quedan
  // visibles están listadas en el README (decisión explícita del cliente).
  'pantallas-de-numeracion': {
    archivo: 'img/instore/pantallas-de-numeracion',
    ancho: 420,
    alto: 560,
    alt: 'Pantalla digital colgada del techo en el sector de fiambrería de una sucursal de Tienda Inglesa, resaltada sobre la escena.',
    zonas: [z(23.95, 25.98, 55.12, 29.13)],
    pieza: 'ninguna',
  },
  'pantallas-verticales': {
    archivo: 'img/instore/pantallas-verticales',
    ancho: 380,
    alto: 844,
    alt: 'Pantalla vertical colgada sobre un pasillo de heladeras en una sucursal de Tienda Inglesa, resaltada sobre la escena.',
    zonas: [z(50.76, 25, 22.67, 18.75)],
    pieza: 'ninguna',
  },
  'vidrieras-y-fachadas': {
    archivo: 'img/instore/vidrieras-y-fachadas',
    ancho: 420,
    alto: 560,
    alt: 'Vidriera del frente de un local de Tienda Inglesa con una gráfica de gran formato, resaltada sobre la escena.',
    zonas: [z(25, 21.4, 47.6, 41.1)],
    pieza: 'ninguna',
  },
  'cubre-alarmas': {
    archivo: 'img/instore/cubre-alarmas',
    ancho: 380,
    alto: 675,
    alt: 'Cubre alarma brandeado en el acceso de un local de Tienda Inglesa, resaltado sobre la escena.',
    zonas: [z(19.64, 11.06, 49.5, 78.26)],
    pieza: 'ninguna',
  },
  'estandartes-exteriores': {
    archivo: 'img/instore/estandartes-exteriores',
    ancho: 380,
    alto: 843,
    alt: 'Dos estandartes brandeados sobre una columna en el exterior de un local de Tienda Inglesa, resaltados sobre la escena.',
    zonas: [z(7.91, 17, 82.56, 34.88)],
    pieza: 'ninguna',
  },
  'saliente-de-caja': {
    archivo: 'img/instore/saliente-de-caja',
    ancho: 560,
    alto: 420,
    alt: 'Sector de cajas de una sucursal de Tienda Inglesa con un cartel colgante de Smartlife resaltado como soporte de saliente de caja.',
    zonas: [z(36.26, 16.85, 29.01, 40.33)],
    pieza: 'ninguna',
  },
  'carpa-de-bloqueo-de-cinta': {
    archivo: 'img/instore/carpa-de-bloqueo-de-cinta',
    ancho: 560,
    alto: 420,
    alt: 'Cinta de caja de una sucursal de Tienda Inglesa con la carpa de bloqueo de cinta resaltada.',
    zonas: [z(21.41, 57.17, 40.18, 29.73)],
    pieza: 'ninguna',
  },
  'tienda-radio': {
    archivo: 'img/instore/tienda-radio',
    ancho: 520,
    alto: 464,
    alt: 'Ilustración del canal de audio in-store Tienda Radio.',
    zonas: [],
    pieza: 'ninguna',
  },
};


// Las cuatro cards con la etiqueta Tienda Ads comparten captura y recuadros.
const POSICIONES_WEB: DatosMockup = {
  archivo: 'img/onsite/first-position-web-original',
  extension: 'png',
  ancho: 1348,
  alto: 640,
  forma: 'notebook',
  alt: 'Listado web de Copetín con las cuatro cards de productos identificadas como Tienda Ads resaltadas.',
  zonas: [z(26.93, 46.09, 12.09, 50.16), z(39.61, 46.09, 12.09, 50.16), z(52.37, 46.09, 12.09, 50.16), z(65.06, 46.09, 12.09, 50.16)],
  pieza: 'ninguna',
};

export const MOCKUPS_WEB: Partial<Record<string, DatosMockup>> = {
  'banner-home-slider-full': {
    archivo: 'img/onsite/home-web-original',
    extension: 'png',
    ancho: 1352,
    alto: 641,
    forma: 'notebook',
    alt: 'Home web de Tienda Inglesa con el banner principal completo resaltado.',
    zonas: [z(0, 17.94, 100, 44.15)],
    pieza: 'ninguna',
  },
  'category-brand-home': {
    archivo: 'img/onsite/home-web-original',
    extension: 'png',
    ancho: 1352,
    alto: 641,
    forma: 'notebook',
    alt: 'Home web de Tienda Inglesa con el ícono de Bebidas resaltado.',
    zonas: [z(29.96, 67.71, 4.51, 9.52)],
    pieza: 'ninguna',
  },
  'first-position': POSICIONES_WEB,
  search: POSICIONES_WEB,
  'check-out': {
    archivo: 'img/onsite/check-out-web-original',
    extension: 'png',
    ancho: 1364,
    alto: 642,
    forma: 'notebook',
    alt: 'Checkout web de Tienda Inglesa con el banner de Scotiabank dentro del carrito resaltado.',
    zonas: [z(74.27, 20.72, 23.97, 19.31)],
    pieza: 'ninguna',
  },
  'banner-home-doble-full': {
    archivo: 'img/onsite/banner-home-doble-full-web',
    ancho: 480,
    alto: 227,
    forma: 'notebook',
    alt: 'Home web de Tienda Inglesa con los banners Ofertas tuyas y Nappo resaltados.',
    zonas: [z(10.21, 16.3, 39.58, 34.36), z(50, 16.3, 39.79, 34.36)],
    pieza: 'ninguna',
  },
  'banner-home-triple-full': {
    archivo: 'img/onsite/banner-home-triple-full-web',
    ancho: 480,
    alto: 228,
    forma: 'notebook',
    alt: 'Home web de Tienda Inglesa con los tres banners de categoría resaltados.',
    zonas: [z(5.83, 19.74, 29.17, 25.44), z(35.6, 20.28, 28.87, 24.8), z(65, 19.74, 29.17, 25.44)],
    pieza: 'ninguna',
  },
  'banner-home-fijo-full': {
    archivo: 'img/onsite/banner-home-fijo-full-web',
    ancho: 480,
    alto: 227,
    forma: 'notebook',
    alt: 'Home web de Tienda Inglesa con el banner de Temporada de limpieza resaltado.',
    zonas: [z(10.21, 15.42, 79.79, 25.11)],
    pieza: 'ninguna',
  },
  'brand-shelf-home': {
    archivo: 'img/onsite/brand-shelf-home-web',
    ancho: 380,
    alto: 206,
    forma: 'notebook',
    alt: 'Home web de Tienda Inglesa con el Brand Shelf resaltado como un único bloque: banner y carrusel de productos.',
    zonas: [z(8.16, 15.96, 81.22, 76.37)],
    pieza: 'ninguna',
  },
};

// ── Ilustraciones (mockup.tipo: 'ilustracion') ───────────────────────────
// Los 6 formatos sin foto de soporte en el deck: los 5 de comunicación
// directa (push, e-mail, flyers, sampling, bolsas) y la Plataforma de Data.
// Se dibujan en SVG plano, sin bitmaps. `MockupIlustracion.astro` solo
// consume `ESCENAS` y `zonaDe`; la data vive acá por el mismo motivo que
// `MOCKUPS`.

// Todas las escenas comparten el viewBox 200×150 para que la relación de
// aspecto del hueco sea la misma en las 6 y las zonas se lean en la misma
// escala. `r` = rect, `p` = path. `f`/`s` = clase de relleno / de trazo.
export type Forma =
  | { r: [number, number, number, number]; rx?: number; f?: string; s?: string }
  | { p: string; f?: string; s?: string };

export interface Escena {
  descripcion: string;
  formas: Forma[];
  zona: ZonaMockup;
  pieza: PiezaMockup;
}

// Zona en % del viewBox 200×150: x/200, y/150.
export const zonaDe = (x: number, y: number, w: number, h: number): ZonaMockup => ({
  x: (x / 200) * 100,
  y: (y / 150) * 100,
  ancho: (w / 200) * 100,
  alto: (h / 150) * 100,
});

export const ESCENAS: Record<string, Escena> = {
  'push-notification': {
    descripcion:
      'Ilustración de un celular con una notificación push de la marca en la parte superior de la pantalla, resaltada.',
    formas: [
      { r: [68, 8, 64, 134], rx: 11, f: 'blanco', s: 'trazo' },
      { r: [73, 16, 54, 118], rx: 7, f: 'tinte' },
      { r: [90, 20, 20, 3], rx: 2, f: 'trazo-lleno' },
      { r: [79, 60, 42, 4], rx: 2, f: 'trazo-lleno' },
      { r: [79, 70, 30, 4], rx: 2, f: 'trazo-lleno' },
    ],
    zona: zonaDe(77, 26, 46, 26),
    pieza: 'banner',
  },
  'email-marketing': {
    descripcion:
      'Ilustración de una casilla de e-mail con el mensaje de la marca en la primera posición de la lista, resaltado.',
    formas: [
      { r: [22, 20, 156, 110], rx: 9, f: 'blanco', s: 'trazo' },
      { r: [22, 20, 156, 16], rx: 9, f: 'tinte' },
      { r: [32, 26, 34, 4], rx: 2, f: 'trazo-lleno' },
      { r: [32, 82, 136, 18], rx: 4, f: 'tinte' },
      { r: [32, 106, 136, 18], rx: 4, f: 'tinte' },
    ],
    zona: zonaDe(32, 48, 136, 28),
    pieza: 'banner',
  },
  flyers: {
    descripcion:
      'Ilustración de un pedido con un folleto de la marca adentro de la bolsa, resaltado.',
    formas: [
      { r: [26, 52, 74, 84], rx: 5, f: 'tinte', s: 'trazo' },
      { p: 'M26 66 H100', s: 'trazo' },
      { r: [104, 22, 62, 88], rx: 4, f: 'blanco', s: 'trazo' },
      { r: [112, 96, 46, 4], rx: 2, f: 'trazo-lleno' },
    ],
    zona: zonaDe(104, 22, 62, 68),
    pieza: 'banner',
  },
  sampling: {
    descripcion:
      'Ilustración de una caja de pedido con una muestra de producto de la marca al lado, resaltada.',
    formas: [
      { r: [22, 62, 92, 74], rx: 5, f: 'tinte', s: 'trazo' },
      { p: 'M22 78 H114', s: 'trazo' },
      { r: [118, 34, 60, 52], rx: 7, f: 'blanco', s: 'trazo' },
      { p: 'M118 96 H178', s: 'trazo' },
      { r: [126, 104, 44, 4], rx: 2, f: 'trazo-lleno' },
    ],
    zona: zonaDe(118, 34, 60, 52),
    pieza: 'banner',
  },
  'bolsas-brandeadas': {
    descripcion:
      'Ilustración de una bolsa de entrega brandeada con la marca en su cara principal, resaltada.',
    formas: [
      { p: 'M78 44 V30 a22 22 0 0 1 44 0 V44', s: 'trazo' },
      { r: [54, 42, 92, 96], rx: 6, f: 'blanco', s: 'trazo' },
      { r: [66, 128, 68, 4], rx: 2, f: 'trazo-lleno' },
    ],
    zona: zonaDe(62, 54, 76, 64),
    pieza: 'banner',
  },
  'plataforma-de-data': {
    descripcion:
      'Ilustración del portal de autogestión de data: un panel con barras y una barra lateral de navegación, resaltado.',
    formas: [
      { r: [16, 18, 168, 114], rx: 9, f: 'blanco', s: 'trazo' },
      { r: [16, 18, 168, 15], rx: 9, f: 'tinte' },
      // Barra lateral: tres ítems chicos, no un rectángulo alto — un
      // rectángulo se leía como una sexta barra del gráfico.
      { r: [26, 46, 14, 14], rx: 4, f: 'tinte' },
      { r: [26, 66, 14, 14], rx: 4, f: 'tinte' },
      { r: [26, 86, 14, 14], rx: 4, f: 'tinte' },
      { r: [56, 92, 18, 32], rx: 3, f: 'azul' },
      { r: [82, 68, 18, 56], rx: 3, f: 'coral' },
      { r: [108, 82, 18, 42], rx: 3, f: 'azul' },
      { r: [134, 56, 18, 68], rx: 3, f: 'azul' },
      { r: [160, 76, 16, 48], rx: 3, f: 'azul' },
    ],
    zona: zonaDe(16, 18, 168, 114),
    pieza: 'ninguna',
  },
};

