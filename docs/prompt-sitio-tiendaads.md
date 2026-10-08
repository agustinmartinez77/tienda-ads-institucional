# Prompt maestro — Sitio web TiendaAds

> **Cómo usar este archivo**
> Todo lo que está debajo de la línea `=== INICIO DEL PROMPT ===` es autocontenido: se puede pegar
> tal cual en v0, Lovable, ChatGPT, Claude o cualquier otra herramienta generativa, sin adjuntar
> ningún archivo. No depende de los PDFs de `resources/`.
> Si en cambio se va a correr con Claude Code en este repo, pegar el mismo prompt y agregar
> `docs/anexo-claude-code.md`, que suma la extracción de assets reales y el setup del repositorio.

---

=== INICIO DEL PROMPT ===

# Rol

Sos un equipo de diseño y desarrollo web de primer nivel: dirección de arte con sensibilidad
editorial y motion, más ingeniería frontend obsesionada con la performance. Vas a construir un
sitio web completo, terminado y listo para publicar. No un boceto, no un esqueleto: el sitio final.

# Qué vas a construir

El sitio web de **TiendaAds**, la unidad de Retail Media de **Tienda Inglesa** (Uruguay). El sitio
le vende espacios publicitarios a marcas anunciantes: proveedores de Tienda Inglesa y también
anunciantes de audiencias de otros rubros (universidades, automotrices, proyectos inmobiliarios).

El cliente lo definió textualmente como **"puro show"**: la función principal del sitio es
impresionar. Tiene que verse como una pieza publicitaria, no como un folleto institucional. Al mismo
tiempo, todo lo que muestra son datos de negocio reales, así que la data tiene que leerse creíble y
precisa. Ese es el equilibrio: **espectáculo en la forma, rigor en los números.**

- **Formato:** one-page con scroll, navegación sticky con anclas.
- **Idioma:** español rioplatense (voseo: "conectá", "sumate", "contanos"). Un solo idioma, sin i18n.
- **Público:** gerentes de marketing y trade marketing de marcas. Deciden inversión publicitaria.

# Stack y restricciones técnicas

- **Astro + Tailwind CSS.** Salida 100% estática (`output: 'static'`).
- **Sin backend, sin base de datos, sin serverless functions.** El sitio se hostea en GitHub Pages o
  en un servidor de archivos estáticos. Configurá `base` en `astro.config.mjs` mediante una variable
  para que funcione tanto en la raíz de un dominio como en un subdirectorio tipo
  `usuario.github.io/tiendaads/`. Todas las rutas de assets tienen que respetar ese `base`.
- **Sin dependencias pesadas.** Nada de Three.js, GSAP, Lottie, ni librerías de charts (Chart.js,
  Recharts, D3). Las animaciones se hacen con CSS, Web Animations API e `IntersectionObserver`. Las
  gráficas se dibujan como SVG a mano, animando `stroke-dasharray`, `transform` y variables CSS.
  Podés usar un `<canvas>` liviano y propio si hace falta para partículas o formas.
- **Sin JavaScript de framework en el cliente** salvo donde sea imprescindible. Astro entrega HTML;
  la interactividad va en islas o en scripts vanilla pequeños y bien acotados.
- **Contenido en datos, no hardcodeado en el markup.** Los formatos publicitarios, las métricas y
  los casos de éxito viven en archivos `.json` o `.ts` bajo `src/data/`, y los componentes iteran
  sobre ellos. El cliente va a querer editar cifras sin tocar HTML.
- **Componentes chicos y con una sola responsabilidad**, en `src/components/`. Si un archivo pasa de
  ~200 líneas, partilo.

# Identidad de marca (respetar al pie de la letra)

## Colores oficiales

| Rol | Hex | Notas |
|---|---|---|
| Azul TiendaAds | `#0047BA` | Pantone 2728 C. Color primario, dominante en el sitio. |
| Coral TiendaAds | `#F6323E` | Pantone 032 C. **Solo acentos**: CTAs, subrayados, datos clave, hover. Nunca como fondo de secciones enteras. |

## Paleta de apoyo (derivada, para dar aire y profundidad)

| Rol | Hex |
|---|---|
| Azul profundo (fondos, degradados) | `#003A99` |
| Azul medio (gráficas, ilustración) | `#4B86D8` |
| Azul tinte (fondos suaves, chips) | `#E8F0FC` |
| Coral tinte (badges, highlights) | `#FFE8EA` |
| Tinta (texto sobre claro) | `#101828` |
| Gris texto secundario | `#667085` |
| Off-white cálido (fondo base) | `#FBFAF8` |
| Blanco | `#FFFFFF` |

Serie para gráficas, en este orden: `#0047BA`, `#F6323E`, `#4B86D8`, `#FF8A93`, `#A7B8D6`, `#003A99`.

## Logo

El logotipo es **"TiendaAds"**: "Tienda" en geométrica bold, "Ads" en el mismo peso pero en trazo
fino/outline, y un remate de cuatro pétalos tipo asterisco arriba a la derecha, en coral.

Reglas, tomadas del manual de marca:

- **Versión principal:** logo a color (azul + coral) **sobre fondo blanco**.
- **Versión secundaria:** logo **enteramente blanco sobre fondo azul** `#0047BA`. Es la única
  alternativa permitida. Sobre azul, el asterisco también va blanco.
- Prohibido: inclinarlo, expandirlo o aplastarlo, alterar o invertir sus colores, aplicarle
  degradados, aplicarle sombras, o ponerlo sobre fondos de bajo contraste.
- Dejale un área de respeto generosa. Nunca lo pongas encima de una foto o de un patrón sin una base
  sólida detrás.
- Existe un **isotipo suelto**: el asterisco de cuatro pétalos. Usalo como favicon, como bullet de
  listas, como separador entre secciones y como spinner/loader (rotándolo). Es el mejor elemento
  gráfico para reforzar marca sin repetir el logotipo.

## Patrón de marca

El manual define un patrón hecho con los caracteres **`∧ > ∧ <`** repetidos en filas alternadas y
desfasadas, en azul de trazo fino sobre blanco. Es un activo gráfico fuerte y poco explotado:
usalo como textura de fondo en secciones, como máscara de texto, y **animalo** (deriva lenta y
continua, o un desplazamiento sutil al scroll). Que se lea como una trama, nunca como ruido que
compita con el texto: bajale la opacidad (5–12%) cuando haya contenido encima.

## Tipografía

El manual de marca **no define tipografía**. Se fija acá:

- **Titulares:** `Bricolage Grotesque` (variable, Google Fonts), pesos 700–800. Expresiva, con
  carácter, moderna. Alternativa si no está disponible: `Archivo Black`.
- **Cuerpo, UI y datos:** `Poppins` (400 / 500 / 600). Es geométrica como el logo y es la tipografía
  que el cliente ya usa en sus documentos.
- Titulares **grandes de verdad**: `clamp()` desde ~2.5rem en mobile hasta 6–8rem en desktop para el
  hero. `line-height` ajustado (0.95–1.05) y `letter-spacing` levemente negativo en los tamaños
  grandes.
- Números y métricas en Poppins 600, con `font-variant-numeric: tabular-nums` para que no bailen
  mientras se animan los contadores.
- Cargá las fuentes con `font-display: swap` y solo los pesos que uses.

# Dirección de arte

El cliente mencionó dos sitios de referencia: **genuinebee.com** y **pwc.com**. Priorizá
**genuinebee**: juguetón, colorido, con mucho movimiento, formas orgánicas, personalidad fuerte,
scroll como experiencia. De PwC tomá solamente la disciplina: jerarquía tipográfica clara y respeto
por la data.

Traducido a decisiones concretas:

- **Secciones a sangre completa que alternan fondo**, en este ritmo: off-white → azul profundo →
  off-white → azul → off-white → azul. Cada cambio de fondo es un cambio de escena.
- **Formas orgánicas en movimiento**: blobs SVG con `border-radius` irregular y deriva lenta,
  arcos, pétalos del isotipo flotando, líneas curvas que conectan secciones. Todo en azules y coral.
- **Transiciones de sección con carácter**: bordes curvos, diagonales o formas recortadas entre
  bloques, en lugar de cortes rectos.
- **Hover con personalidad**: tarjetas que se levantan y rotan 1–2°, botones con relleno que barre,
  imágenes que hacen un zoom mínimo, el asterisco que gira.
- **Ritmo visual variado**: alternar bloques de texto grande, grillas densas, una cifra sola gigante
  ocupando la pantalla, un marquee horizontal. Que ninguna pantalla se parezca a la anterior.
- **Coral con disciplina**: es el acento. Botones principales, subrayados a mano alzada, la cifra
  clave de cada bloque, el estado activo de los filtros. Si se usa en todo, deja de funcionar.
- **Espacio en blanco generoso.** El show viene del movimiento y la escala, no de saturar.

# Motion (el cliente lo pidió explícitamente)

Especificado, no a criterio:

1. **Hero:** entrada escalonada del titular por palabras o líneas (60–80 ms de diferencia entre
   cada una), blobs derivando en loop infinito, patrón `∧><` desplazándose muy lento de fondo.
2. **Contadores:** toda métrica numérica cuenta desde 0 hasta su valor cuando entra al viewport, con
   easing de salida, en 1.2–1.8 s. Una sola vez, no en cada scroll. Mantené el ancho reservado para
   que no haya salto de layout.
3. **Gráficas SVG:** se dibujan al entrar en pantalla. Las barras crecen desde la base, las donas y
   anillos se trazan animando `stroke-dasharray`, las líneas se dibujan de izquierda a derecha. Con
   un stagger de ~80 ms entre series.
4. **Funnel:** las cuatro etapas (Awareness → Consideración → Conversión → Fidelización) se
   iluminan en secuencia al hacer scroll, o al pasar el mouse.
5. **Marquee:** una cinta horizontal en loop con las categorías del negocio (Frescos, Almacén,
   Bebidas, Limpieza & Perfumería, Lácteos, Electros, Congelados), en azul sobre coral o al revés,
   con el asterisco como separador. Que se pause en hover.
6. **Media Kit:** al filtrar, las tarjetas hacen un reflow animado (aparecen/desaparecen con fade y
   desplazamiento, no un corte seco). Al abrir el detalle de un formato, su mockup se anima
   mostrando dónde aparece el aviso en la pantalla o en el local.
7. **Parallax sutil:** capas de fondo se mueven a distinta velocidad que el contenido. Sutil, con
   `transform` únicamente.
8. **Reglas duras de motion:**
   - Todo animable vía `transform` y `opacity`. Nada de animar `width`, `height`, `top` o `left`.
   - `prefers-reduced-motion: reduce` desactiva loops, parallax y counters (los números aparecen ya
     en su valor final). El sitio tiene que ser perfectamente usable y legible sin una sola
     animación.
   - Nada de animación que bloquee la lectura o retrase el contenido más de 400 ms.
   - 60 fps en un notebook de gama media. Si algo no llega, simplificalo.

# Arquitectura de la página

Nav sticky con el logo a la izquierda, anclas al centro (`Nosotros`, `Audiencias`, `Media Kit`,
`Resultados`) y un CTA coral a la derecha (`Quiero anunciar`). Que indique la sección activa
mientras se scrollea. En mobile, menú desplegable a pantalla completa.

Secciones, en orden:

1. Hero
2. Nosotros / El ecosistema
3. Audiencias & 1st Party Data
4. Media Kit
5. Resultados / Casos de éxito
6. Empezá a anunciar (formulario)
7. Footer

---

## 1. Hero

**Titular:**
> Conectá tu marca con los clientes de Tienda Inglesa, en el momento exacto en que deciden qué comprar.

**Bajada:**
> Tienda Ads es el ecosistema de Retail Media de Tienda Inglesa y Tienda Farma: medios digitales,
> punto de venta y 1st party data para marcas que quieren vender más.

**CTAs:** `Quiero anunciar` (coral, va al formulario) y `Ver el media kit` (secundario).

Debajo del pliegue, una banda con cuatro cifras ancla que ya arrancan a contar:
`600 mil clientes identificados` · `12 millones de tickets anuales` · `20 sucursales` ·
`20 millones de sesiones en eCommerce`.

Fondo: azul profundo con el patrón `∧><` en movimiento y blobs corales derivando. El logo en blanco.

---

## 2. Nosotros / El ecosistema

**Texto principal:**
> Tienda Ads es el área que ayuda a las marcas a encontrar los momentos perfectos para que sus
> productos se crucen con el momento de compra de los usuarios compradores dentro de Tienda Inglesa
> y Tienda Farma. Generamos estrategias concretas en todos los canales publicitarios de Tienda para
> que tus marcas tengan mayores oportunidades de impactar a tus compradores reales.

**Texto de apoyo:**
> Somos la unidad de negocio de Tienda Inglesa que comercializa los espacios para que las marcas
> tengan mayores oportunidades. Centralizamos la publicidad como hub de audiencias para Tienda
> Inglesa y sus negocios anexos, captando diferentes segmentos en públicos masivos y personalizados.

**Bloque "Por qué pautar en Tienda Ads"** — cinco pilares en tarjetas, cada uno con un ícono
dibujado a mano en SVG (no íconos de librería genérica):

| Pilar | Desarrollo |
|---|---|
| Mindset de compra | Los usuarios de Tienda tienen el mayor ticket promedio del mercado. Estar presente en la cabeza del cliente en el momento exacto de la decisión. |
| Omnicanalidad 360° | Campañas que impactan en todo el ecosistema de Tienda Inglesa, físico y digital, capturando la forma en que cada cliente decide interactuar. |
| 1st party data | Más de 10 años de historial de compra real. No solo encontramos un segmento e impactamos: conocemos a tus clientes. |
| Posicionamiento | La posibilidad de ganarle a la competencia los principales espacios dentro de las categorías objetivo. |
| Entorno premium y brand safe | Un entorno seguro, curado y con percepción de calidad. |

**Los negocios del ecosistema:** dos tarjetas. **Tienda Inglesa** con sus métricas reales (las de la
sección 3). **Tienda Farma** nombrada como parte del ecosistema, con una tarjeta más sobria y **sin
cifras inventadas** — dejá un comentario HTML `<!-- TODO cliente: métricas de Tienda Farma -->` y una
línea del tipo "Alcance y métricas de Tienda Farma disponibles a pedido".

**Cierre de sección**, como frase grande a toda pantalla:
> Tienda Ads genera influencia directa sobre la compra real.

---

## 3. Audiencias & 1st Party Data

La sección más data-driven, y la que más se tiene que lucir en animación. Todas las cifras son
reales; usalas exactamente como están.

### Datos concretos del ecosistema

- **600.000** clientes identificados dentro de planes de fidelización
- **12.000.000** de tickets anuales de fidelización
- **$30.000** de facturación promedio por cliente
- **20** tickets por cliente en promedio
- **4.000.000** de visitas fidelizadas anuales en tiendas
- **20** sucursales en las principales zonas comerciales del país
- El mayor ticket promedio del mercado

### El principio de concentración (dato estrella, merece una gráfica propia)

Los clientes de **RFM 4 y 5** son el **30% de los clientes** y explican el **87% de la facturación**
y el **84% de los tickets**. Mostralo como tres anillos o barras que se llenan en secuencia: la
brecha entre 30% y 87% es el argumento de venta más potente del sitio.

En eCommerce el mismo patrón: **25% de los clientes** generan el **75% de la facturación** y el
**79% de los tickets**.

### Metodología de segmentación (RFM)

Explicá las tres variables en tarjetas:
- **Recencia:** cantidad de días desde la última compra.
- **Frecuencia:** cantidad de tickets en los últimos 12 meses.
- **Valor monetario:** facturación en los últimos 12 meses.

> Variables preestablecidas en base a metodología definida por Tienda Ads para encontrar los mejores
> segmentos para cada anunciante.

### Cómo se segmenta

Mostrá los ejes de segmentación de forma visual y jugada (nube de chips, constelación, o un
diagrama de ramas animado): audiencias por categoría, demográficas (edad, género), nivel
socioeconómico, estructura familiar, día y horario, conducta, modelo RFM, y lookalikes
("potenciales clientes en base a clientes fidelizados").

Con ejemplos reales de segmentos, que son muy vendedores por lo específicos que son:
`Clientes "fieles al perfume"` · `Consumidores de cuidado capilar` · `Amantes de las cremas
corporales` · `Clientes de stockeo` · `Coquetas` · `Lookalikes`.

> Conocer a nuestros usuarios nos permite estar presentes en el canal donde ellos eligen interactuar.

### Perfil del cliente

- **65%** clases media, media alta y alta
- **75%** clientes de Montevideo · **25%** Punta del Este y Atlántida
- **42%** entre 35 y 54 años
- Distribución por sexo in-store: **58% / 42%**

### Clientes TOP y VIP

- **Clientes TOP:** 9% de la base, **54.000** personas. Categorías preferidas: Almacén, Frescos,
  Bebidas sin alcohol, Limpieza y Congelados.
- **Clientes VIP:** 2% de la base, **10.000** personas (se eligen los mejores 10.000 por año).
  Categorías preferidas: Frescos, Almacén, Bebidas sin alcohol, Perfumería y Congelados.
- El **10%** de los clientes TOP y el **13%** de los VIP compran en eCommerce.

### eCommerce

- Representa el **8%** de las ventas totales de Tienda, consolidándose como el canal con mayor
  proyección. **Top 5 de eCommerce en Uruguay.**
- **20.000.000** de sesiones en 2025 · **460.000** órdenes en 2025 · **+25%** de crecimiento
- Ticket promedio super eCommerce **$5.000** · ticket promedio Express **$2.500**
- Sexo: **65% / 35%** · Edad: **<30: 10%** · **31 a 50: 46%** · **51 a 70: 29%** · **>70: 15%**

**Mix de categorías por órdenes en eCommerce** (gráfica animada): Frescos 38%, Almacén 32%,
Bebidas 8%, Limpieza & Perfumería 8%, Lácteos 6%, Electros 2%, Bebidas con alcohol 2%.

**Mix de categorías in-store** (gráfica animada, comparable con la anterior): Frescos 45%,
Almacén 18%, Electros 10%, Bebidas 8%, Bebidas con alcohol 7%, Perfumería & Limpieza 6%,
Lácteos 6%.

Presentá las dos gráficas lado a lado o con un toggle animado entre canales: el contraste
in-store vs. eCommerce es en sí mismo un insight.

### Plataforma de data

> Acercamos la data de negocio para tomar decisiones de marca en un portal de autogestión.

Mostrá un mockup de dashboard dibujado en SVG/CSS, con gráficas que se animan solas, listando lo
que incluye: dashboard personalizado, inventario, usuarios, clasificación de usuarios, top de
productos, evolución de facturación, evolución de ventas, unidades, y comparativos contra mes
anterior y contra año anterior.

---

## 4. Media Kit

**Intro:**
> Desde el punto de venta hasta la pantalla del celular: armaremos una estrategia la cual será
> visible mediante formatos que conectarán de la mejor forma con tu objetivo de marca.

Antes de la grilla, presentá el enfoque **full funnel** con las cuatro etapas animadas:

> El enfoque full funnel nos permite acompañar al usuario en cada etapa de su recorrido: desde la
> generación de awareness y consideración, hasta la conversión y fidelización. De esta forma, las
> marcas no solo logran mayor visibilidad, sino también impactar en el momento adecuado, potenciar
> la decisión de compra y construir relaciones duraderas que generan valor a largo plazo.

`Awareness` → `Consideración` → `Conversión` → `Fidelización`

### Requerimiento central: catálogo interactivo

Una **grilla de tarjetas filtrable** con los 27 formatos de abajo. Requisitos:

- **Doble filtro combinable:** por canal (`Onsite / eCommerce`, `Comunicación directa`, `In-store`,
  `Data`) y por etapa de funnel (`Awareness`, `Consideración`, `Conversión`, `Fidelización`). Más un
  botón `Todos`. Los filtros van con estado en la URL (`?canal=&funnel=`) para poder compartir una
  vista.
- **Cómo modelar el funnel en los datos:** cada formato lleva un **array** de etapas, no un string.
  Un formato aparece en el filtro si su array incluye esa etapa. Normalizá los valores de las tablas
  de abajo a estas cuatro claves exactas: `awareness`, `consideracion`, `conversion`,
  `fidelizacion`. "Performance" del deck equivale a `conversion`. El único formato marcado como
  `Transversal` (la Plataforma de Data) lleva las cuatro etapas y aparece en cualquier filtro.
- **Contador vivo** del tipo "12 formatos disponibles" que se actualiza al filtrar.
- **La tarjeta** muestra: nombre, canal, chip de etapa de funnel, y los indicadores de visibilidad y
  performance como medidores visuales (no como texto suelto).
- **El detalle** se abre en un panel o modal accesible, con la descripción completa, la
  disponibilidad, las medidas, las impresiones estimadas por mes, el CTR esperado si lo tiene, los
  resultados medibles, y **un mockup animado que muestra exactamente dónde aparece el aviso**: una
  pantalla de celular con la app de Tienda Inglesa para los formatos onsite, una ilustración del
  local para los in-store. Dibujados, no fotografiados.
- El cliente pidió textualmente un media kit **"actualizado y con movimiento, no estático, donde los
  usuarios puedan entender de forma real de qué formato estamos hablando en cada caso"**. El mockup
  animado por formato es el corazón de este pedido: no lo omitas.
- Cada tarjeta cierra con un CTA `Consultar por este formato` que lleva al formulario y **precarga
  el nombre del formato** en el campo de comentario.
- Los resultados medibles comunes a los formatos onsite son: impresiones, clicks, CTR, GMV y
  unidades vendidas. Mostralos como chips.

### Catálogo completo de formatos

Cargalos en `src/data/formatos.json`. `Imp./mes` son impresiones estimadas por mes.

#### Onsite / eCommerce (web y app de Tienda Inglesa)

| # | Formato | Ubicación | Visibilidad | Performance | Imp./mes | Disponibilidad | Medidas | Funnel |
|---|---|---|---|---|---|---|---|---|
| 1 | Banner Home — Slider Exposición FULL | Carrusel superior del Home | Alta | Alta | 150K | 10 banners rotativos | Web 1920×416 · Mobile 640×260 | Awareness |
| 2 | Banner Home — Doble Exposición FULL | Parte media superior del Home | Alta | Alta | 215K | 2 banners rotativos | Web 590×240 · Mobile 315×405 | Awareness |
| 3 | Banner Home — Triple Exposición FULL | Parte media superior del Home | Alta | Medio alta | 215K | 3 banners rotativos | Web 390×240 · Mobile 206×265 | Awareness |
| 4 | Banner Home Fijo — Exposición FULL | Ubicación flexible en el Home | Medio alta | Medio alta | 400K | 1 banner fijo fino | Web 1200×62 · Mobile 640×202 | Awareness |
| 5 | Category Brand Home | Categorías del Home | Alta | Baja | 500K | 1 por categoría | — | Awareness |
| 6 | Brand Shelf Home | Home, ligado a los productos de la marca | Alta | Alta | 400K | 10 productos + Banner Home Fijo | Web 1200×62 · Mobile 640×202 | Awareness · Conversión |
| 7 | Category Brand Tree | Árbol de categorías | Media | Baja | — | Misma cantidad que categorías | — | Awareness · Consideración |
| 8 | Banner Categoría — Exposición Media | Página de categoría | Baja | Medio | — | Misma cantidad que categorías | Web 1390×207 | Consideración |
| 9 | First Position | Primeras posiciones del listado por categoría | Baja | Muy alta · CTR esperado 3–4% | — | 10 posiciones por categoría | — | Conversión / Performance |
| 10 | Search | Resultados de búsqueda | Baja | Muy alta · CTR esperado 1–2% | — | Sin límite | — | Consideración · Conversión |
| 11 | Banner Search | Parte superior de la página de resultados | Baja | Baja · CTR esperado 0,5–2% | — | Sin límite | Web 1390×207 | Consideración |
| 12 | Landing — Pantalla extendida | Página de marca dentro del sitio | Baja | Alta | — | Sin límite | — | Awareness · Performance |
| 13 | Check Out | Cierre de compra (Super, Express y Tienda Farma) | Alta | Alta · CTR esperado 2% | — | 1 banner fijo | 412×157 | Conversión / Performance |

**Estrategia Search** (bloque destacado dentro del Media Kit, muy vendedor):
> En base a las búsquedas de los clientes dentro de Tienda Inglesa eCommerce armamos la mejor
> estrategia posible para las búsquedas de la categoría.

El Search en Tienda Inglesa se distribuye **70% consideración** (búsquedas por categoría o producto,
~75.000 búsquedas) y **30% conversión** (búsquedas por marca, ~5.000 búsquedas). Esa asimetría es
oportunidad para el anunciante: la mayoría de la gente busca sin marca decidida. Mostralo con una
gráfica de dos barras animadas.

#### Comunicación directa (offsite y delivery)

| # | Formato | Descripción | Segmentación | Resultados | Funnel |
|---|---|---|---|---|---|
| 14 | Push Notification | Notificación push en la app. Colapsada: título 32 caracteres, descripción 40. Expandida: título 60, descripción 200. | Demográfica · Usuario VIP · Historial de compra | Envíos, open rate, % de mensajes abiertos y tiempo de visualización | Consideración · Fidelización |
| 15 | E-mail Marketing | Una base de clientes fieles para fidelizar. Estrategia de e-mail con mensajes personalizados, conectando directamente con tus clientes. | Demográfica · Usuario Plus · Historial de compra | Envíos, open rate, % de mensajes abiertos y tiempo de visualización | Awareness · Fidelización |
| 16 | Flyers | Un folleto sumado a los pedidos que se hacen desde la app. Sirve para campañas omnicanales o para potenciar el sampling. | — | — | Awareness |
| 17 | Sampling | Muestra de producto dentro del pedido. Factor sorpresa y recompensa inmediata para que el cliente recuerde la marca. | — | — | Awareness · Fidelización |
| 18 | Bolsas Brandeadas | La marca llega a la puerta del cliente. Flexible, segura, para lanzamientos, promociones y recordación, con contacto directo y constante. | — | — | Awareness |

#### In-store (los 20 locales)

| # | Formato | Rol | Descripción | Pricing | Funnel |
|---|---|---|---|---|---|
| 19 | Pantallas de numeración | Visibilidad | Formato digital en la zona de mayor flujo: cajas y pasillos de espera. Comunica en momentos de alta atención y tiempo detenido, potenciando el recuerdo de marca. Su cercanía al punto de pago lo hace clave para cerrar la compra. | Fijo | Conversión |
| 20 | Pantallas verticales | Visibilidad | Inventario digital en áreas de alto tránsito: pasillos principales, góndolas destacadas y zonas calientes. Influye justo antes del momento de elección, combinando segmentación por categoría y proximidad al producto. | Fijo | Consideración · Conversión |
| 21 | Vidrieras y fachadas | Visibilidad | Superficies de gran visibilidad en el frente de los locales. Captan todos los flujos internos y externos. Ideal para branding masivo, lanzamientos y presencia en tienda. | Fijo | Awareness |
| 22 | Cubre alarmas | Disrupción | En los accesos principales, garantizan exposición obligatoria a todos los shoppers. Impacto temprano, antes de la experiencia de compra. Para recordación, promociones y lanzamientos. | Fijo | Awareness |
| 23 | Estandartes exteriores | Disrupción | Visibilidad al aire libre en el perímetro y los accesos. Amplifica la cobertura más allá del interior y refuerza el reconocimiento de marca antes del ingreso. | Fijo | Awareness |
| 24 | Saliente de caja | Impulso | Soporte físico en la línea de cajas, donde se concentran las decisiones de impulso y la recordación de última instancia. Táctico, cercano y efectivo. | Fijo | Conversión |
| 25 | Carpa de bloqueo de cinta | Impulso | Formato exclusivo en el bloqueo de cinta de las cajas, con contacto visual directo y sostenido durante la espera y el pago. Atención plena en un momento de mínima distracción. | Fijo | Conversión |
| 26 | Tienda Radio | Audio | El canal de audio in-store de Tienda Inglesa. Pauta dinámica y contextual para comunicar promociones, lanzamientos y branding directamente en el punto de decisión. Requiere archivo mp4. | Fijo | Awareness · Consideración |

#### Data

| # | Formato | Descripción | Funnel |
|---|---|---|---|
| 27 | Plataforma de Data | Portal de autogestión con la data de negocio para tomar decisiones de marca: dashboard personalizado, inventario, usuarios y su clasificación, top de productos, evolución de facturación y de ventas, unidades, y comparativos contra mes anterior y año anterior. | Transversal |

---

## 5. Resultados / Casos de éxito

**Título:** `Marcas que ya venden más con Tienda Ads`

### Caso principal: Avanti — campaña "Doble Bolsa" (real, tratamiento completo)

- **Marca:** Avanti · **Categoría:** Ravioles · **Período:** junio, 30 días
- **Objetivo:** consideración y performance
- **Resumen:** **200.403** impresiones · **2.197** clicks · **CTR 1,1%**

**Impacto en negocio** (el dato que más importa, va grande):
> La campaña logró al cierre del mes la mejor performance de facturación de la categoría Ravioles
> entre 2025 y 2026, empujando las ventas de la categoría casi **190% por encima** del mes anterior
> y **65% por encima** del mismo período del año pasado. En el acumulado del año, Avanti en Ravioles
> venía **3% abajo**; junio revirtió la tendencia y la dejó **10% positiva**.

Graficá el giro del acumulado (de −3% a +10%) como una línea que se dibuja y cruza el cero. Es la
imagen más persuasiva del sitio entero.

**Desglose por formato** (tabla o barras animadas; los totales cierran exactamente):

| Formato | Impresiones | Clicks | CTR |
|---|---|---|---|
| Brand Shelf Home | 78.486 | 186 | 0,23% |
| First Position — Big Category (Almacén) | 63.862 | 1.330 | 2,0% |
| Banner Home Slider | 23.007 | 349 | 1,5% |
| Banner Home Fijo | 16.697 | 49 | 0,3% |
| Banner Check Out | 9.891 | 96 | 1,0% |
| Search (por género y rango etario) | 7.732 | 169 | 2,1% |
| Search Banner | 728 | 18 | 2,4% |
| **Total** | **200.403** | **2.197** | **1,1%** |

Insight para destacar: el mix combinó formatos de alcance masivo con formatos de alta intención.
First Position aportó el **61% de los clicks** con menos de un tercio de las impresiones.

### Dos casos ilustrativos

Generá dos casos más para que la sección se vea completa, con marca genérica (por ejemplo "Marca de
cuidado capilar" y "Marca de bebidas sin alcohol") y métricas plausibles y coherentes con los
rangos de CTR reales del catálogo. **Obligatorio:**

- Cada uno lleva un badge discreto pero legible que dice **"Caso ilustrativo"**.
- En el JSON de datos, cada uno lleva `"ilustrativo": true` y un comentario
  `// TODO cliente: reemplazar por caso real` bien visible.
- Nunca los presentes con el mismo peso visual que el caso Avanti.

---

## 6. Empezá a anunciar

**Texto:**
> Sumate a Tienda Ads en 3 pasos: contanos tu objetivo, armamos la propuesta a medida, y lanzamos tu
> campaña.

Mostrá los tres pasos como una secuencia visual animada que se completa al scrollear.

### Formulario

- **Campos:** Nombre · Marca · E-mail · Objetivo o comentario (textarea).
- **Envío:** vía **Web3Forms** (o FormSubmit). `POST` a `https://api.web3forms.com/submit` con un
  campo oculto `access_key` cuyo valor sale de una variable de entorno
  (`PUBLIC_WEB3FORMS_KEY`), documentada en `.env.example` y en el README. **No hardcodees ninguna
  clave.**
- **Anti-spam:** campo honeypot oculto (`botcheck`), más el `redirect`/`from_name` que pide el
  servicio.
- **Validación en el cliente** antes de enviar, con mensajes de error en español, asociados al campo
  vía `aria-describedby`, y foco automático en el primer campo con error.
- **Estados:** normal, enviando (con el asterisco de marca girando), éxito y error. El éxito se
  muestra en la misma página, sin redirección, con un mensaje cálido y en tono de marca.
- El campo de comentario se **precarga** si el usuario llegó desde el CTA de un formato del Media
  Kit (por ejemplo: "Me interesa el formato Banner Home — Slider Exposición FULL").
- `aria-live="polite"` en la zona de mensajes de resultado.

---

## 7. Footer

Logo en blanco sobre azul, enlaces a las secciones, un enlace a Tienda Inglesa, espacio reservado
para redes sociales, y el aviso de copyright. Un comentario `<!-- TODO cliente: redes, dirección,
teléfono de contacto comercial -->` donde falte información. No invente datos de contacto,
direcciones ni teléfonos.

---

# Calidad, accesibilidad y SEO (no negociable)

- **Responsive mobile-first**, probado a 360, 768, 1024, 1440 y 1920 px. Sin scroll horizontal en
  ningún breakpoint: las tablas y grillas anchas scrollean dentro de su propio contenedor.
- **Contraste AA** en todo texto. Ojo con el coral sobre azul y con el texto sobre el patrón:
  verificá cada combinación y, si no llega, poné una base sólida detrás.
- **HTML semántico:** un solo `<h1>`, jerarquía de headings sin saltos, `<section>` con
  `aria-labelledby`, `<nav>`, `<main>`, `<footer>`.
- **Navegable por teclado de punta a punta**, con foco visible y de alto contraste (no lo elimines
  nunca). Los modales atrapan el foco, se cierran con `Escape` y devuelven el foco al disparador.
  Un link "saltar al contenido" al inicio.
- **Imágenes** con `alt` descriptivo (vacío si son decorativas), `width`/`height` para evitar CLS,
  `loading="lazy"` fuera del pliegue, y formato WebP/AVIF.
- **SEO:** `<title>` y meta description propios, Open Graph y Twitter Card con una imagen de
  compartir diseñada, `lang="es-UY"`, canonical, `sitemap.xml`, `robots.txt`, y JSON-LD de tipo
  `Organization` con nombre, logo y descripción.
- **Objetivo Lighthouse: ≥ 90 en Performance, Accessibility, Best Practices y SEO.** LCP por debajo
  de 2,5 s y CLS por debajo de 0,1.
- **Sin errores ni warnings en consola.** Sin recursos 404.
- **README** con: cómo instalar, cómo correr en desarrollo, cómo buildear, cómo configurar la clave
  del formulario, cómo desplegar en GitHub Pages, y **dónde se edita cada dato** (la ruta de cada
  archivo de `src/data/`).

# Qué NO hacer

- Nada de lorem ipsum ni texto de relleno. Todo el copy sale de este prompt.
- Nada de fotos de stock corporativas genéricas (gente sonriendo con un carrito, apretones de
  manos). Si un espacio necesita imagen y no la tenés, resolvelo con ilustración vectorial, formas,
  el patrón de marca o un mockup dibujado.
- No rompas el logo: sin degradados, sin sombras, sin inclinarlo, sin recolorearlo, sin aplastarlo.
- No uses coral como fondo de una sección completa.
- No inventes cifras, ni redondees, ni "mejores" las que están acá. Los números son reales y
  verificables. Si un dato no está en este prompt, dejá un `TODO` visible en lugar de inventarlo.
- No metas librerías de charts, de animación 3D ni de scroll pesadas.
- Nada de scroll hijacking, autoplay de audio, ni pop-ups que interrumpan.
- No dejes componentes de más de ~200 líneas.
- No metas Google Analytics ni ningún tracker sin que esté pedido.

# Criterios de aceptación

Antes de dar el trabajo por terminado, verificá una por una:

1. [ ] El sitio buildea limpio y sirve estático, sin errores de consola ni 404.
2. [ ] Funciona con `base` configurado en subdirectorio (probado tipo GitHub Pages) y en raíz.
3. [ ] Las 7 secciones están completas, con todo el copy y todas las cifras de este prompt.
4. [ ] Los 27 formatos están cargados, con sus specs completas, y los filtros por canal y por funnel
       funcionan combinados y reflejan estado en la URL.
5. [ ] Cada formato tiene un mockup animado que muestra dónde aparece el aviso.
6. [ ] El caso Avanti está completo y los totales del desglose por formato cierran exactamente en
       200.403 impresiones y 2.197 clicks.
7. [ ] Los dos casos ilustrativos están marcados como tales en la interfaz y en los datos.
8. [ ] Los contadores animan una sola vez al entrar en viewport y no producen salto de layout.
9. [ ] Las gráficas se dibujan al entrar en pantalla y son legibles y correctas en mobile.
10. [ ] Con `prefers-reduced-motion: reduce` no queda ninguna animación en loop, ningún parallax, y
        todos los números se ven en su valor final.
11. [ ] Navegación completa por teclado, foco visible, modales con foco atrapado y cierre con
        `Escape`.
12. [ ] Contraste AA verificado en todas las combinaciones de color usadas.
13. [ ] El formulario valida, envía por Web3Forms con la clave en variable de entorno, muestra los
        cuatro estados, y precarga el formato cuando se llega desde el Media Kit.
14. [ ] Sin scroll horizontal a 360 px.
15. [ ] Meta tags, OG, JSON-LD, sitemap y robots presentes.
16. [ ] Lighthouse ≥ 90 en las cuatro categorías.
17. [ ] Todos los datos editables viven en `src/data/`, y el README documenta dónde está cada cosa.
18. [ ] Cada dato faltante quedó como `TODO` visible, sin nada inventado.

=== FIN DEL PROMPT ===

---

## Notas para nosotros (no forman parte del prompt)

- **Conteo de formatos:** son **27**, no 17 como se estimó en la conversación inicial (13 onsite +
  5 de comunicación directa + 8 in-store + 1 de data).
- **Dato en conflicto en el deck:** el ticket promedio aparece dos veces con cifras distintas — como
  `$5.000` super eCommerce / `$2.500` Express en la sección de eCommerce, y como `$4.5k` Tienda /
  `$2k` Tienda Express en la sección de propuesta de valor. En el prompt se usan las primeras, que
  están en un contexto más claro. **Conviene confirmarlo con el cliente antes de publicar.**
- **Typo en el reporte de Avanti:** el original dice "El mes de mayo logró revertir esta tendencia",
  pero por contexto es junio (el mes de la campaña). En el prompt está corregido a junio.
- **Pendientes del cliente:** métricas de Tienda Farma, definición sobre incluir REDEX, dos casos de
  éxito reales para reemplazar los ilustrativos, datos de contacto y redes para el footer, y la
  clave de Web3Forms.
- **Pestaña faltante en el draft de contenido:** el documento del cliente numera 1, 3, 4 y 5. La
  pestaña 2 nunca se escribió; la sección "Audiencias & 1st Party Data" de este prompt la cubre.
