# Verificación final contra los criterios de aceptación

Fecha: 2026-07-31 · Rama: `feat/sitio-web` · Task 15 del plan.

Este documento recorre **uno por uno** los 18 criterios de la sección "Criterios de aceptación" de
`docs/prompt-sitio-tiendaads.md` y deja, para cada uno, la evidencia concreta: el número medido, el
comando o la comprobación que lo produjo. Cuando un criterio **no** se cumple, dice que no se cumple
y por qué. Cuando un criterio **no se pudo verificar** con las herramientas de este entorno, dice
que no se verificó y qué faltó — un criterio que no se pudo comprobar no es un criterio cumplido.

## Cómo se midió

- **Build de producción**, nunca el servidor de desarrollo. `npm run build` y el contenido de
  `dist/` servido por HTTP.
- **Servidor representativo.** Las primeras mediciones se hicieron con `python -m http.server`, que
  **no comprime nada**: eso solo por sí mismo hundía FCP/LCP (Lighthouse reportaba
  `uses-text-compression` con 408 KiB de ahorro estimado y Performance 72). Se reemplazó por un
  servidor mínimo con gzip y `Cache-Control` (equivalente a lo que hace Vercel, Netlify, GitHub
  Pages o nginx). El HTML pasa de **394.771 bytes a 31.329** comprimido. Todos los números de
  performance de este documento son con compresión.
- **Navegador:** Chrome vía chrome-devtools MCP. Lighthouse por CLI para poder incluir la categoría
  Performance (el MCP la excluye) — 12.8.2 en la primera pasada, 13.4.1 en la ronda de arreglos de
  esta misma tarea (el `npx` de esa sesión resolvió una versión más nueva; incluida por completitud,
  no cambia la metodología: mismo build, mismo servidor con gzip, mismo `--throttling-method
  simulate`).
- **Anchos probados:** 360, 768, 1024, 1440 y 1920 px.

---

## Resumen

> **Actualizado tras la ronda de arreglos de esta tarea** (auto-hospedar fuentes, anillo de foco
> blanco sobre azul, y ocultar los volúmenes contradictorios de Search — ver
> "[Lo que se arregló en la ronda de fixes](#lo-que-se-arregló-en-la-ronda-de-fixes-de-esta-tarea)"
> más abajo). El resto de este documento conserva las mediciones **originales** de la primera
> pasada de verificación, con una nota en cada criterio que cambió señalando el estado nuevo.

| | Cantidad |
|---|---|
| Criterios cumplidos | **16** |
| Criterios **no** cumplidos | **0** |
| Criterios cumplidos **con reserva** | **2** (12 contraste — reserva menor, cosmética; 18 TODOs — dos reservas de negocio sin resolver, ninguna de dato inventado) |
| Criterios no verificables en este entorno | 0 completos; hay **partes** no verificadas dentro de los criterios 10 y 13 (detalladas abajo) |

**Estado original de la primera pasada** (para contexto de por qué el documento está escrito como
está): el criterio 16 no se cumplía por una sola causa — las tipografías se cargaban desde Google
Fonts, render-blocking y con `display=swap`, produciendo CLS 0,29 en desktop y empujando el LCP
mobile a 2,7 s. Se cerró auto-hospedando las cinco fuentes. Ver
[Criterio 16](#16-lighthouse--90-en-las-cuatro-categorías).

---

## Los 18 criterios

### 1. El sitio buildea limpio y sirve estático, sin errores de consola ni 404

**Cumplido.**

- `npm run build` → `2 page(s) built`, **0 errores, 0 warnings**. Salida completa en el reporte de
  la tarea.
- `npm test` → **19 tests, 3 archivos, todos en verde**.
- `npm run typecheck` (`astro check`) → **77 archivos, 0 errores, 0 warnings, 0 hints**.
- Recorrido completo de la página (27.536 px de alto a 360 px) con la consola abierta:
  **`list_console_messages` devuelve "no console messages found"** — cero errores, cero warnings.
- Pestaña de red: **16 requests, todas 200**. Ninguna 404.
- Las 24 URLs de imagen únicas devuelven 200 (comprobado con `fetch` una por una desde la página).
  21 de las 27 `<img>` no se descargan en la carga inicial porque viven dentro de los `<dialog>` de
  detalle y son `loading="lazy"`: eso es deliberado y correcto, y al abrir un diálogo la imagen
  carga (verificado).
- Endpoints estáticos: `/` 200, `/robots.txt` 200, `/sitemap-index.xml` 200, `/sitemap-0.xml` 200,
  `/og-image.png` 200, `/favicon.svg` 200, `/404.html` 200, ruta inexistente → 404.

### 2. Funciona con `base` en subdirectorio y en raíz

**Cumplido.**

- Build en raíz: los `href`/`src` salen como `/_astro/...`, `/img/...`, `/favicon.svg`.
- Build con `BASE_PATH=/tiendaads/`, servido en `http://127.0.0.1:4322/tiendaads/`:
  **32 URLs internas comprobadas, 0 fallos.** Todas prefijadas con `/tiendaads/`.
  `robots.txt`, `sitemap-index.xml`, `og-image.png` y `404.html` responden 200.
- `canonical` = `https://tiendaads.uy/tiendaads/` y `og:image` =
  `https://tiendaads.uy/tiendaads/og-image.png`: la base se propaga a los metadatos.
- Consola limpia también en el build con base.
- Funcionalidad verificada sobre el build con base, no solo los enlaces: se abrió un diálogo de
  detalle (`banner-home-slider-full`), la imagen interna cargó desde `/tiendaads/img/...` y los
  filtros están presentes.
- `robots.txt` queda en la raíz de `dist/` en las dos configuraciones, que es lo correcto.

> **Nota de método, por si alguien repite la prueba:** en Git Bash, `BASE_PATH=/tiendaads/ npm run
> build` **no funciona** — MSYS convierte el valor a `C:/Program Files/Git/tiendaads/` y el build
> sale con rutas rotas. No es un defecto del sitio. Usar PowerShell (`$env:BASE_PATH='/tiendaads/'`)
> o `MSYS_NO_PATHCONV=1`.

### 3. Las 7 secciones están completas, con todo el copy y todas las cifras

**Cumplido.**

Las 7 secciones existen en el DOM y tienen contenido: `#inicio`, `#nosotros`, `#audiencias`,
`#media-kit`, `#resultados`, `#contacto` y el `<footer>`.

Cifras verificadas **contra la spec, leyendo el texto renderizado**:

- **Hero (4):** 600.000 · 12.000.000 · 20 · 20.000.000. ✔
- **Ecosistema (7):** 600.000 clientes identificados · 12.000.000 tickets anuales · $30.000
  facturación promedio · 20 tickets por cliente · 4.000.000 visitas fidelizadas · 20 sucursales ·
  "El mayor ticket promedio del mercado". ✔ 7 de 7.
- **Concentración:** RFM 4 y 5 = 30% clientes / 87% facturación / 84% tickets; en eCommerce
  25% / 75% / 79%. ✔ Coinciden el texto, los anillos y la lista accesible oculta.
- **Perfil:** 65% clases media/media alta/alta · 75% Montevideo · 25% Punta del Este y Atlántida ·
  42% entre 35 y 54 · sexo in-store 58%/42%. ✔
- **TOP y VIP:** TOP 9% / 54.000 / 10% compra en eCommerce, categorías Almacén, Frescos, Bebidas sin
  alcohol, Limpieza, Congelados. VIP 2% / 10.000 / 13%, categorías Frescos, Almacén, Bebidas sin
  alcohol, Perfumería, Congelados. ✔
- **eCommerce:** 8% de las ventas · Top 5 de Uruguay · 20.000.000 sesiones 2025 · 460.000 órdenes
  2025 · +25% crecimiento · ticket $5.000 Super / $2.500 Express · sexo 65%/35% · edad 10% / 46% /
  29% / 15%. ✔
- **Mix eCommerce:** Frescos 38, Almacén 32, Bebidas 8, Limpieza & Perfumería 8, Lácteos 6,
  Electros 2, Bebidas con alcohol 2. ✔
- **Mix in-store:** Frescos 45, Almacén 18, Electros 10, Bebidas 8, Bebidas con alcohol 7,
  Perfumería & Limpieza 6, Lácteos 6. ✔ (leído del `aria-label` y del texto del panel activo tras
  apretar el toggle "In-store").
- **RFM, ejes de segmentación (8), segmentos de ejemplo (6), plataforma de data (10 ítems).** ✔

Una observación menor, no un error: el sitio rotula el 65% como "Clases media, media alta y alta
**(ABC1)**". La sigla `ABC1` no está en la spec; es la notación estándar para exactamente esas tres
clases. No agrega ningún dato, pero es una palabra que el material fuente no dice.

### 4. Los 27 formatos, con specs completas, filtros combinados y estado en la URL

**Cumplido.**

- **27 tarjetas** en la grilla (`[data-grilla-formatos] [data-formato]`).
- **Filtros combinados:** se probaron las **16 combinaciones** de canal × funnel. Resultados:
  onsite 8/4/5/0, directa 4/1/0/3, instore 4/2/4/0, data 1/1/1/1. Suman coherentemente y la
  combinación vacía existe.
- **Estado en la URL:** al filtrar, la URL pasa a `?canal=onsite&funnel=awareness`. Al entrar
  directo a `?canal=instore&funnel=conversion#media-kit`, el sitio restaura los botones
  ("In-store" y "Conversión" con `aria-pressed="true"`) y muestra los 4 formatos correctos.
- **Valor desconocido:** `?canal=in-store` (slug inválido; el real es `instore`) cae de forma segura
  en "Todos" en vez de romper o dejar la grilla vacía.
- **Estado vacío:** `onsite + fidelización` → "0 formatos disponibles", "Ningún formato coincide con
  esa combinación de filtros." y un botón "Limpiar filtros" visible.
- **Specs completas:** se extrajeron los campos renderizados de los 27 diálogos de detalle y se
  compararon uno a uno contra `src/data/formatos.ts` (nombre, descripción, ubicación,
  disponibilidad, medida web, medida mobile, impresiones/mes, CTR esperado, formato de
  comercialización, resultados medibles, segmentación).
  **Discrepancias render-vs-datos: 0.**

### 5. Cada formato tiene un mockup animado que muestra dónde aparece el aviso

**Cumplido.**

- Los **27** diálogos tienen un `.detalle-mockup` con al menos una `.zona` de resaltado.
- El resaltado anima: `animation-name: zona-pulso`, `2s`, `infinite`, sobre el `::after` de `.zona`.
- Todos llevan el pie "El resaltado señala dónde aparece el aviso."
- 21 formatos usan foto/captura real; 6 (`push-notification`, `email-marketing`, `flyers`,
  `sampling`, `bolsas-brandeadas`, `plataforma-de-data`) usan escenas SVG, porque no hay captura
  posible. `plataforma-de-data` usa `zona--ninguna`: es un producto de data, no tiene una posición
  en pantalla — es correcto que no señale una zona.
- Verificado visualmente en `banner-home-slider-full` (mockup de teléfono con la home real y la
  pieza genérica de TiendaAds en el slot, con el recuadro coral pulsando).

### 6. El caso Avanti completo y los totales cierran en 200.403 impresiones y 2.197 clicks

**Cumplido.**

Tabla renderizada, leída del DOM:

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

Coincide fila por fila con la spec. Suma aritmética comprobada:
78.486+63.862+23.007+16.697+9.891+7.732+728 = **200.403** ✔ ·
186+1.330+349+49+96+169+18 = **2.197** ✔

También están el resumen (200.403 / 2.197 / 1,1%), la ficha (Categoría Ravioles, Período Junio
30 días, Objetivo consideración y performance), el bloque de impacto en negocio con los 190%, 65%,
−3% y +10%, el gráfico del giro del acumulado (línea SVG con los hitos −3% y +10% cruzando el cero)
y el insight del 61% de los clicks de First Position.

La tabla vive en un contenedor con `overflow-x: auto`, así que a 360 px scrollea dentro de sí misma
(`scrollWidth` 512 vs `clientWidth` 272) en vez de desbordar la página.

### 7. Los dos casos ilustrativos están marcados como tales en la interfaz y en los datos

**Cumplido.**

- **En la interfaz:** los dos (`Marca de cuidado capilar`, `Marca de bebidas sin alcohol`) llevan un
  badge "Caso ilustrativo" más una nota explícita: "…Las cifras son de ejemplo y están pendientes de
  reemplazo por un caso real." Van bajo un encabezado propio "Casos ilustrativos", con jerarquía
  visual claramente menor que Avanti.
- **En los datos:** `src/data/casos.ts` los marca `ilustrativo: true` y cada uno está precedido por
  `// TODO cliente: reemplazar por caso real`. Avanti tiene `ilustrativo: false`.

### 8. Los contadores animan una sola vez al entrar en viewport y no producen salto de layout

**Cumplido.**

- **Una sola vez:** se observó un contador (`600.000` en Nosotros). Antes de entrar en viewport
  muestra el valor final del servidor; al entrar, arranca en 0 y sube (muestras reales: 33.307 →
  183.100 → 289.828 → 387.643 → … → 600.000). Al salir del viewport y volver **tres veces**, se
  queda en `600.000`, `600.000`, `600.000`: no reinicia.
- **Sin salto de layout:** el ancho del elemento es **119 px antes y durante** la animación, porque
  usa `font-variant-numeric: tabular-nums`.
- **CLS de scroll = 0.** Un `PerformanceObserver` de `layout-shift` durante el recorrido completo de
  los 16.726 px de la página a 1440 px devolvió **0,0000, sin una sola entrada**.
  (El CLS distinto de cero del criterio 16 ocurre en la **carga**, por la fuente web, no al
  scrollear ni por los contadores.)

### 9. Las gráficas se dibujan al entrar en pantalla y son legibles y correctas en mobile

**Cumplido, después de un arreglo hecho en esta tarea.**

- **Se dibujan al entrar:** bajo `html.js` los arcos arrancan en `stroke-dasharray: 0` y las barras
  en `scaleX(0)`; la clase `.visible` que agrega `revelar.ts` al entrar en viewport los lleva a su
  valor final. Sin JavaScript se renderizan directamente completos (fallo abierto).
- **Correctas:** los seis arcos de concentración quedan en `150.796/502.655`, `306.117/351.858`,
  `168.892/201.062` (30/87/84%) y `125.664`, `263.894`, `158.839` (25/75/79%). Las barras de
  categorías quedan en `scaleX(0.38)`, `0.32`, `0.08`, `0.08`, `0.06`, `0.02` — exactamente los
  porcentajes del dato.
- **Legibles en mobile — se encontró y se arregló un defecto real.** El rótulo central de
  `AnillosConcentracion` ("de la facturación") venía en gris `#667085` desde `Cifra.astro`, y el
  grupo de 120 × 56 px **no entra en el hueco del anillo interno** (23 unidades de viewBox de radio
  = 32 px con el lienzo a 280 px). Muestreando el bounding box en una grilla de 21 × 9, el **46 %
  de los puntos de la etiqueta y el 43 % de los del número caen encima de la banda del anillo
  interno**, que está pintada de `#4B86D8`. Gris sobre `#4B86D8` mide **1,35:1** — ilegible, y se ve
  a simple vista en la captura a 3×. El número grande ya venía en tinta y por eso no fallaba.
  **Arreglado** pasando la etiqueta a tinta `#101828`, que sobre las cuatro superficies posibles de
  esa gráfica da como peor caso **4,60:1** (ver criterio 12). Verificado a 360 px con
  `devicePixelRatio` 3: el rótulo se lee sin esfuerzo.
- La geometría del lienzo es fija (`min(280px, 100%)`), así que el problema era idéntico en todos
  los anchos, y el arreglo también.

### 10. Con `prefers-reduced-motion: reduce`, ninguna animación en loop, ningún parallax, y todos los números en su valor final

**Cumplido en lo que se pudo probar. Una parte se infiere, y se dice cuál.**

**Lo que sí se probó de forma directa:**

- **Inventario de animaciones sin reduced motion:** `document.getAnimations()` tras recorrer toda la
  página devuelve **14 animaciones, 11 de ellas infinitas**: 6 × `derivar-trama` (el patrón de
  marca), 3 × `derivar-mancha`/`derivar-mancha-2` (los blobs), 1 × `marquee-desplazar`, 1 ×
  `mockup-pulso`.
- **Las reglas existen y apuntan a los elementos correctos.** Recorriendo el CSSOM del build hay
  **25 bloques `@media (prefers-reduced-motion: reduce)`**, más el reset global
  (`*, ::before, ::after { transition-duration: .01ms !important; animation-duration: .01ms
  !important; animation-iteration-count: 1 !important }`). Hay una regla dedicada por cada loop:
  `.trama.animado`, `.mancha`, `.marquee-pista`, `.mockup-header-punto--viva`, `.zona::after`,
  `.isotipo.girando`, más las transiciones de anillos, barras, tramos, tarjetas, filtros, nav,
  botones, formulario y `Revelar`.
- **Esas reglas hacen lo que dicen.** Se extrajo el contenido de los 25 bloques del CSSOM y se
  inyectó **sin la condición de media query**: `document.getAnimations()` pasa de 14 a **0**. Ni una
  animación queda corriendo, infinita o no.
- **Las ramas de JavaScript funcionan.** Con `window.matchMedia` mockeado desde un `initScript` que
  corre antes que cualquier script de la página: `contador.ts` escribe el valor final de los **34
  contadores** sin animar (0 discrepancias contra `data-valor`), y `revelar.ts` marca los **76**
  `[data-revelar]` como visibles de entrada, sin crear ningún `IntersectionObserver`. **Corrección
  (Task 15, ronda de arreglos):** este documento decía "36 contadores" en la primera pasada. En el
  HTML hay 35 elementos con un atributo que empieza con `data-contador`, pero uno de ellos es
  `data-contador-formatos` (el contador de resultados del filtro del Media Kit, en
  `FiltrosMediaKit.astro`), que `contador.ts` no toca — su selector es `[data-contador]` exacto, y
  `data-contador-formatos` no matchea eso. Son **34**, no 36; el número estaba mal contado, no faltó
  ningún contador por cubrir.
- **Parallax:** no hay. Todo el movimiento del sitio es `transform`/`opacity`, más
  `stroke-dasharray` en el dibujado de SVG, que es la excepción documentada.

**Lo que NO se probó:** el entorno de verificación (`emulate` de chrome-devtools MCP) **no expone
`prefers-reduced-motion`**, así que **no se activó la preferencia real a nivel de sistema operativo
ni de CDP**. Lo verificado es (a) que las reglas están dentro del media query correcto, (b) que
aplicadas sin condición apagan las 14 animaciones, y (c) que las ramas de JS reaccionan bien al
`matchMedia`. Falta la comprobación de punta a punta con la preferencia realmente encendida. Es una
verificación fuerte pero no es la misma cosa, y conviene que alguien lo abra una vez con la
preferencia activada en el sistema.

### 11. Navegación completa por teclado, foco visible, modales con foco atrapado y cierre con `Escape`

**Cumplido, con una salvedad de contraste del anillo de foco que se detalla en el criterio 12.**

**Alcance:** todo lo de este criterio se midió tabulando `/`. La 404 quedó fuera de esta pasada —
es una página separada, sin nav ni la mayoría de los componentes interactivos de acá abajo — y no se
tabuló hasta la ronda de arreglos de la Task 15, donde se encontró (por eso, no por ninguna revisión
anterior) el fallo de contraste del anillo de foco que se corrige en esa misma ronda. Ver el criterio
12, nota 2, y `task-15-report.md` para el detalle de esa verificación.

Recorrido real con `Tab`/`Shift+Tab`/`Enter`/`Escape`, leyendo `document.activeElement` en cada
parada (no razonando sobre el orden del DOM):

- **Salto al contenido:** primer `Tab` → `<a class="saltar-al-contenido">`, visible, con
  `outline: 3px solid #F6323E; outline-offset: 3px`. `Enter` mueve el foco a
  `<main id="contenido" tabindex="-1">` y navega a `#contenido`. Funciona.
- **Orden del nav:** salto al contenido → logo (`aria-label="TiendaAds, ir al inicio"`) → Nosotros →
  Audiencias → Media Kit → Resultados → "Quiero anunciar". Todos con foco visible.
- **Diálogo de formato:** `Enter` sobre "Ver detalle" abre el `<dialog>`, que queda `:modal`, con el
  foco en el botón de cerrar. `Tab` recorre cerrar → "Consultar por este formato" → (BODY, parada
  intermedia de Chrome) → vuelve a cerrar. **El foco nunca sale al contenido de la página.**
  `Escape` cierra, saca la clase `detalle-abierto` de `<html>` y **devuelve el foco al botón de
  origen** (verificado por `id`).
- **Menú mobile (360 px):** `Enter` sobre el hamburguesa abre el panel, `aria-expanded="true"`, foco
  en el botón de cerrar. `Tab` recorre los 4 enlaces + el CTA y **vuelve al botón de cerrar**;
  `Shift+Tab` desde ahí va al último elemento del panel. **Trampa correcta en las dos direcciones.**
  `Escape` cierra, `aria-expanded="false"` y el foco vuelve al hamburguesa.
- **Ningún foco queda atrapado fuera de un diálogo.**

### 12. Contraste AA verificado en todas las combinaciones de color usadas

**Cumplido con reserva menor.** Todo el texto pasa AA, y el anillo de foco —el único fallo real de
contraste 3:1 que quedaba abierto— se arregló en esta ronda (nota 2, abajo). Quedan dos
observaciones que no son texto, ambas cosméticas y ya anotadas antes de esta ronda, listadas abajo
con su número.

**Alcance:** el barrido de las 57 combinaciones de abajo es sobre `/` únicamente — nunca se corrió
sobre la 404. Esa página tiene su propia paleta reducida (blanco e Isotipo sobre `bg-azul-profundo`,
más el mismo anillo de foco) y quedó fuera de esta medición hasta la ronda de arreglos de la Task 15,
que la abrió por primera vez y encontró ahí el mismo fallo del anillo de foco que este criterio ya
documentaba para el Hero y el footer de `/` (nota 2, abajo) — sin que ninguna revisión anterior lo
hubiera visto, precisamente porque nadie había medido esa página. Ver `task-15-report.md`.

Se barrieron **todos** los nodos de texto de la página y se calculó el contraste efectivo
componiendo el color del texto sobre el fondo acumulado de sus ancestros. Se hizo **dos veces**: el
primer barrido tenía un agujero — Tailwind v4 emite los colores con alfa como `oklab(... / .6)`, que
el parser inicial descartaba en silencio, y así se me escapó un fallo que sí levantó Lighthouse.
El barrido final resuelve `rgb`, `rgba` y `oklab` con alfa: **57 combinaciones distintas**.

**Pares medidos (los que efectivamente usa el sitio):**

| Texto | Fondo | Ratio | Tamaño | AA |
|---|---|---|---|---|
| `#4B86D8` | `#FBFAF8` | **3,53:1** | 20 px normal | ✖ ver nota 1 |
| `#F6323E` (coral) | `#FBFAF8` | **3,70:1** | 30 px (grande) | ✔ (≥ 3) |
| `#FFFFFF` | `#DD2D38` (coral botón) | **4,66:1** | 15 px | ✔ |
| `#667085` (gris) | `#FBFAF8` (off-white) | **4,77:1** | 12,8–18 px | ✔ (margen fino) |
| `#B3C8EA` (blanco 70%) | `#0047BA` | **4,73:1** | 12 px | ✔ |
| `#101828` (tinta) | `#F6323E` (coral) | **4,60:1** | 14 px | ✔ |
| `#101828` (tinta) | `#4B86D8` (azul medio) | **4,82:1** | 14–30 px | ✔ |
| `#667085` (gris) | `#FFFFFF` | **4,97:1** | 12–15,2 px | ✔ |
| `#CCDAF1` (blanco 80%) | `#0047BA` | **5,70:1** | 12–14 px | ✔ |
| `#E6EDF8` (blanco 90%) | `#0047BA` | **6,81:1** | 14–18 px | ✔ |
| `#0047BA` | `#E8F0FC` (azul tinte) | **7,01:1** | 10,4–18 px | ✔ |
| `#0047BA` | `#FBFAF8` | **7,71:1** | 14–24 px | ✔ |
| `#FFFFFF` | `#0047BA` | **8,04:1** | 13–64 px | ✔ |
| `#0047BA` | `#FFFFFF` | **8,04:1** | 11–14 px | ✔ |
| `#E6EBF5` (blanco 90%) | `#003A99` | **8,51:1** | 20 px | ✔ |
| `#FFFFFF` | `#003A99` (azul profundo) | **10,17:1** | 15–100,8 px | ✔ |
| `#101828` | `#FFE8EA` (coral tinte) | **15,20:1** | 13–18 px | ✔ |
| `#101828` | `#E8F0FC` | **15,47:1** | 12 px | ✔ |
| `#101828` | `#FBFAF8` | **17,01:1** | 11–48 px | ✔ |
| `#101828` | `#FFFFFF` | **17,75:1** | 11–30 px | ✔ |

**El fallo que se encontró y se arregló en esta tarea:** el título "Secciones" / "Contacto" del
footer venía en `text-white/60`, que compone a `#99B5E3` sobre `#0047BA` = **3,87:1** a 12 px.
Falla AA de texto normal (lo levantó también el audit `color-contrast` de Lighthouse). Se pasó a
`text-white/80` → **5,70:1**. Tras el arreglo, **Lighthouse Accessibility pasa de 97 a 100**.

**El otro fallo que se encontró y se arregló:** ver criterio 9 — el rótulo del anillo, gris sobre
`#4B86D8` = **1,35:1**, ahora tinta con peor caso 4,60:1. Este no lo detecta ninguna herramienta
automática, porque el fondo no es un `background-color` en la cascada sino un `<circle>` de SVG
debajo del texto: hay que mirar la página.

**Y un tercero, el más grave, que también se arregló** (ver criterio 11 y la sección de arreglos):
el nav entero — logo, cuatro enlaces y las tres líneas del hamburguesa — se dibujaba **en blanco
sobre el off-white del `<body>`** en el primer paint, o sea **1,02:1**: invisible, en todos los
anchos.

**Notas y reservas:**

1. **`#4B86D8` sobre `#FBFAF8` = 3,53:1**, la flecha `→` que separa las etapas del funnel
   (`.funnel-flecha`, 20 px). Es un separador **decorativo con `aria-hidden="true"`**, y el orden lo
   comunica la numeración 1-2-3-4, no la flecha. Como objeto gráfico cumple el 3:1 de la SC 1.4.11;
   como texto no llegaría a 4,5:1. Queda anotado, no arreglado: pasarla a `#0047BA` la llevaría a
   7,71:1 si se quiere cerrar el punto del todo.
2. **Anillo de foco coral sobre fondos azules — arreglado en la ronda de arreglos de esta tarea
   (fix 2 de 3).** El foco global es `outline: 3px solid #F6323E; outline-offset: 3px`. Sobre
   off-white mide 3,70:1 (cumple el 3:1 de 1.4.11), pero sobre los dos azules de marca no llegaba:
   - `#F6323E` sobre `#003A99` = **2,64:1** → 2 elementos: los dos CTA del Hero.
   - `#F6323E` sobre `#0047BA` = **2,09:1** → 4 elementos: los cuatro enlaces del footer.

   Son **6 elementos en total**. Se resolvió cambiando el color del anillo (nunca el grosor ni el
   `outline-offset`) a blanco en esos dos contenedores, sin tocar el resto del sitio:

   ```css
   .hero-superior :focus-visible,
   footer :focus-visible {
     outline-color: #ffffff;
   }
   ```

   en `src/styles/global.css`, inmediatamente después de la regla global de `:focus-visible`. Blanco
   mide **8,04:1 sobre `#0047BA`** y **10,17:1 sobre `#003A99`**, muy por encima del 3:1. No hace
   falta `:global(...)` ni ningún ancestro compuesto: `global.css` no tiene `<style>` con ámbito de
   Astro (no es un componente), así que estos dos selectores ya son globales — no aplica la trampa
   de scoped CSS de este proyecto.

   **Verificado tabulando la página real** (`Tab` real, no lectura de CSS), leyendo
   `getComputedStyle(document.activeElement).outlineColor` en cada parada:
   - Las dos CTA del Hero ("Quiero anunciar", "Ver el media kit", dentro de `.hero-superior`):
     `rgb(255, 255, 255)` los dos.
   - Los cuatro enlaces del footer (Nosotros, Audiencias, Media Kit, Resultados):
     `rgb(255, 255, 255)` los cuatro.
   - **Se confirmó que no se rompió nada en fondos claros:** el link "Saltar al contenido" y los
     cuatro enlaces del nav superior (mismo texto "Nosotros" etc., pero fuera de `footer` y de
     `.hero-superior`) siguen en `rgb(246, 50, 62)` — coral, sin cambios. El CTA del nav
     ("Quiero anunciar" en el header) también sigue coral: no está dentro de ninguno de los dos
     contenedores nuevos, correctamente, porque el fondo detrás del nav no es uno de los dos azules
     problemáticos.
   - Captura a 1440 px con foco real en "Audiencias" del footer: el anillo blanco se ve con nitidez
     sobre el azul.
3. **Texto gris sobre la trama de marca.** El patrón `∧><` se pinta detrás del contenido con
   opacidad 0,06 (secciones Audiencias y Media Kit). Donde un glifo de la trama cruza texto gris
   `#667085`, el fondo efectivo pasa de `#FBFAF8` a ≈ `#ECEFF4` y el contraste cae de 4,77:1 a
   **≈ 4,32:1**. La superficie dominante es el off-white y el efecto es visualmente imperceptible,
   pero es el mismo orden de magnitud que la trampa conocida de gris sobre azul tinte (4,34:1), así
   que queda anotado con su número en vez de barrido bajo la alfombra.
4. **Gris sobre azul tinte (`#667085` sobre `#E8F0FC`, 4,34:1), la trampa que ya mordió dos veces en
   este proyecto: se buscó específicamente y NO aparece.** En las 57 combinaciones no hay ni una de
   gris sobre azul tinte. Sobre `#E8F0FC` solo se usan `#0047BA` (7,01:1) y `#101828` (15,47:1).

### 13. El formulario valida, envía por Web3Forms con la clave en variable de entorno, muestra los cuatro estados, y precarga el formato desde el Media Kit

**Cumplido en todo lo verificable. El envío real no se pudo verificar y se declara como no
verificado.**

- **Validación.** Con los cuatro campos vacíos, `requestSubmit()` marca los cuatro con
  `aria-invalid="true"` y los mensajes en español rioplatense ("Contanos tu nombre.", "Contanos el
  nombre de tu marca.", "Dejanos un e-mail de contacto.", "Contanos tu objetivo o dejanos un
  comentario."), y **mueve el foco al primer inválido** (`nombre`). Con `email` = `no-es-un-email` y
  `comentario` = `corto`: "Revisá el formato del e-mail." y "Contanos un poco más — al menos 10
  caracteres."
- **Los cuatro estados**, todos observados:
  1. *Normal* — sin mensaje, formulario visible.
  2. *Enviando* — `aria-busy="true"`, botón deshabilitado, texto "Enviando…", spinner visible,
     mensaje "Enviando tu consulta…".
  3. *Éxito* — el `<form>` se oculta, aparece "¡Gracias! Ya recibimos tu consulta." + el cuerpo, y
     **el foco va al título** del resultado.
  4. *Error* — el formulario **sigue visible con lo que el usuario escribió** ("no perdiste lo que
     escribiste"), botón rehabilitado, spinner oculto, `aria-busy="false"`. Provocado interceptando
     `fetch` con un throw.
  El contenedor de resultado es `aria-live="polite"`.
- **Forma del request** (capturada interceptando `fetch`): `POST https://api.web3forms.com/submit`,
  `Content-Type: application/json`, cuerpo
  `{"access_key":"","subject":"Nueva consulta desde el sitio de TiendaAds","from_name":"Formulario
  de contacto — TiendaAds","botcheck":"","nombre":…,"marca":…,"email":…,"comentario":…}`.
  `access_key` sale de la variable de entorno y viene vacío porque no está configurada; hay un
  honeypot `botcheck`.
- **Aviso visible de la clave faltante:** "**Aviso para desarrollo:** falta configurar la variable de
  entorno `PUBLIC_WEB3FORMS_KEY`. El envío real todavía no va a funcionar — instrucciones en el
  README."
- **Precarga desde el Media Kit.** Clic en "Consultar por este formato" dentro del detalle de
  `Banner Home — Triple Exposición FULL`: se dispara el evento `formato-consultado`, el diálogo
  cierra, la URL salta a `#contacto`, `sessionStorage` queda **limpio** (lo consumió
  `precarga-contacto.ts`) y el textarea queda con *"Me interesa el formato Banner Home — Triple
  Exposición FULL."*
- **NO VERIFICADO: el envío real a Web3Forms.** No existe una clave y crear una cuenta está fuera de
  lo que corresponde hacer acá. Se verificó la forma del request, no que Web3Forms responda
  `success: true` ni que el lead llegue a una casilla. Es un pendiente del cliente.

### 14. Sin scroll horizontal a 360 px

**Cumplido, y también en los otros cuatro anchos.**

Método: en cada ancho se recorre toda la página en pasos de 400 px y se muestrean
`documentElement.scrollWidth` y `body.scrollWidth` en **3 frames de animación por posición**, para
atrapar el marquee y la trama en movimiento.

| Ancho | Muestras | Alto de página | `documentElement.scrollWidth` | `body.scrollWidth` | Elementos más anchos que el viewport sin ancestro que los recorte |
|---|---|---|---|---|---|
| **360** | 207 | 27.536 px | **360** | **360** | **0** |
| 768 | 147 | 19.252 px | 753 | 753 | 0 |
| 1024 | 132 | 17.487 px | 1009 | 1009 | 0 |
| 1440 | 126 | 16.726 px | 1425 | 1425 | 0 |
| 1920 | 132 | 17.251 px | 1905 | 1905 | 0 |

(A partir de 768 px el número es viewport − 15 px porque aparece la barra de scroll vertical.)

A 360 px hay **26 elementos más anchos que el viewport** — los SVG de la trama (491 px), la pista
del marquee (2262 px) y la tabla del desglose (512 px) — pero **cada uno tiene un ancestro que lo
recorta**, y el envoltorio de la tabla usa `overflow-x: auto`, así que scrollea dentro de su propio
contenedor, que es exactamente lo que pide el plan.

Además se revisaron capturas a 360 px de todas las secciones y a 1440 px del Hero, el Media Kit, el
catálogo filtrado y los diálogos: nada cortado ni superpuesto. Una observación cosmética: en la
banda de cifras del Hero a 360 px, la columna derecha (`12.000.000`, `20.000.000`) termina en
x = 355 con el viewport en 360, o sea 5 px de aire contra los 24 px del margen izquierdo. Es
asimétrico pero no está cortado ni desborda.

### 15. Meta tags, OG, JSON-LD, sitemap y robots presentes

**Cumplido.**

- `<html lang="es-UY">`, `<title>TiendaAds — Retail Media de Tienda Inglesa</title>`,
  `meta[name=description]`, `link[rel=canonical]` → `https://tiendaads.uy/`,
  `meta[name=theme-color]` → `#0047BA`, `link[rel=icon]`.
- **Open Graph:** `og:type`, `og:title`, `og:description`, `og:url`, `og:image` (+ `width` 1200 /
  `height` 630), `og:locale` `es_UY`, `og:site_name`.
- **Twitter:** `twitter:card` `summary_large_image`, `title`, `description`, `image`.
- **JSON-LD** `Organization` válido, con `name`, `url`, `logo`, `description` y
  `parentOrganization: Tienda Inglesa`. Sin teléfono, dirección ni redes: no los hay todavía y no se
  inventaron.
- **`sitemap-index.xml` + `sitemap-0.xml`** (200) y **`robots.txt`** (200) con
  `Sitemap: https://tiendaads.uy/sitemap-index.xml`.
- **Lighthouse SEO = 100** en mobile y en desktop.
- **Estructura:** exactamente **un `<h1>`** en `index.astro` (el del Hero). Jerarquía de encabezados
  1 × h1, 5 × h2, 18 × h3, 42 × h4, **sin ningún salto de nivel**. Landmarks: 1 `main`, 1 `header`,
  2 `nav`, 1 `footer`. **0 imágenes sin `alt`.**
- La 404 tiene su propio `<h1>` ("Página no encontrada"), que es correcto, más `lang="es-UY"` y un
  enlace de vuelta al inicio.
- `SITE_URL` sigue con el default `https://tiendaads.uy`: el dominio real es un pendiente del
  cliente.

### 16. Lighthouse ≥ 90 en las cuatro categorías

**CUMPLIDO**, tras auto-hospedar las fuentes en la ronda de arreglos de esta tarea. Las cuatro
categorías dan 100 en desktop y 99/100/100/100 en mobile — el único punto por debajo de 100 es
Performance mobile, a 99, muy por encima del piso de 90.

**Alcance:** todo Lighthouse y toda medición de fuentes de esta sección son sobre `/`. La 404 nunca
se auditó con Lighthouse ni se abrió para mirar qué fuentes precarga — quedó como "territorio no
verificado" hasta la ronda de arreglos de la Task 15, que encontró ahí un preload que no correspondía
(precargaba el peso 800 de Bricolage, que esa página no usa, y no precargaba el 700, que sí) y lo
corrigió. Ver `task-15-report.md`.

> **Actualizado en la ronda de arreglos de esta tarea (fix 1 de 3).** Lo que sigue en esta sección
> es el estado **anterior** al arreglo, con la causa y lo que se probó; el estado **posterior**, con
> los números nuevos, está en el recuadro de más abajo — "Estado después de auto-hospedar las
> fuentes".

Lighthouse 12.8.2 por CLI, contra `dist/` servido con gzip (medición original de la primera pasada
de verificación):

| | Performance | Accesibilidad | Buenas prácticas | SEO |
|---|---|---|---|---|
| **Mobile** (Slow 4G simulado, CPU 4×) | **90** | **100** | **100** | **100** |
| **Desktop** | **84** | **100** | **100** | **100** |

Métricas:

| Métrica | Mobile | Desktop | Objetivo | |
|---|---|---|---|---|
| First Contentful Paint | 2,7 s | 0,8 s | — | |
| **Largest Contentful Paint** | **2,7 s** | **0,8 s** | < 2,5 s | ✖ en mobile, ✔ en desktop |
| Total Blocking Time | 0 ms | 0 ms | — | ✔ |
| **Cumulative Layout Shift** | **0** | **0,294** | < 0,1 | ✖ en desktop |
| Speed Index | 4,6 s | 1,0 s | — | |

El CLS se midió tres veces con tres métodos y da distinto según el timing de red, pero nunca es
cero en condiciones de red rápida: **0,294** (Lighthouse CLI desktop), **0,288** (Lighthouse por
MCP) y **0,1155** (traza de performance sin throttling). El elemento LCP es el `<h1>` del Hero en
los dos perfiles.

**Causa concreta, identificada con la traza (insight `CLSCulprits`):** una sola agrupación de
layout shift, que la traza atribuye textualmente a
`fonts.gstatic.com/.../bricolagegrotesque/...woff2` y a los dos `.woff2` de Poppins. El `<h1>` a
100,8 px se re-maqueta cuando llega Bricolage Grotesque: las fuentes vienen de un tercero, el CSS de
Google Fonts es render-blocking (600–835 ms de bloqueo estimado en mobile) y se pide con
`display=swap`, que por definición repinta con la tipografía definitiva y mueve el texto.

**Qué se probó y por qué no se dejó (en la primera pasada):** se cambió `display=swap` por
`display=optional`, se reconstruyó y se volvió a trazar: **CLS baja a 0,00** y el LCP se mantiene en
0,64 s. Pero la captura mostró que el `<h1>` se renderiza con el peso **700 en vez del 800** del
diseño. Cambiar la tipografía de marca del titular principal no es una decisión que corresponda
tomar acá, así que **se revirtió a `display=swap`** y el sitio quedó como estaba, con la
recomendación (no aplicada en ese momento) de auto-hospedar.

**Un hallazgo adicional al auto-hospedar: el peso 800 nunca se había usado de verdad.** Al armar el
`@font-face` propio se midió `document.fonts` sobre el build **anterior** a este arreglo y el
`<h1>` resolvía en **peso 700**, no 800: Tailwind resetea `h1 { font-weight: inherit }` (preflight)
y ningún archivo fijaba un peso puntual en `.hero-titulo`, así que heredaba `normal` (400) del
`<body>`, y el algoritmo de font-matching de CSS lo resolvía contra la variante disponible más
cercana **por arriba** (700), no contra la 800 — la entrada de peso 800 en `document.fonts` quedaba
`unloaded` en todo build anterior a este. Es decir, la comparación swap-vs-optional de la primera
pasada mostraba una diferencia real de peso visible, pero el estado "correcto" (800) **nunca había
existido en producción**: no hay ningún commit anterior que fije ese peso. Se corrigió agregando
`font-weight: 800` explícito a `.hero-titulo` (`src/components/secciones/Hero.astro`) — recién ahí
la variante 800 auto-hospedada se usa de verdad, y la precarga de abajo tiene sentido.

**Arreglo aplicado: auto-hospedar las dos familias.** Los cinco `.woff2` (Bricolage Grotesque
700/800, Poppins 400/500/600, subset "latin") viven en `src/fonts/`, con `@font-face` en
`src/styles/fuentes.css` (`font-display: swap`, sin cambios) y precarga deliberada de solo dos —
Bricolage 800 y Poppins 400, las que necesita el primer paint — vía `<link rel="preload">` en
`Base.astro`. El `<link>` a `fonts.googleapis.com` y los dos `preconnect` a `fonts.gstatic.com` se
sacaron del todo. Detalle técnico y de licencia en el README, sección "Fuentes auto-hospedadas".

**Estado después de auto-hospedar las fuentes** (Lighthouse 13.4.1 por CLI, `--throttling-method
simulate`, mismo build servido con gzip):

| | Performance | Accesibilidad | Buenas prácticas | SEO |
|---|---|---|---|---|
| **Mobile** | **99** | **100** | **100** | **100** |
| **Desktop** | **100** | **100** | **100** | **100** |

| Métrica | Mobile | Desktop | Objetivo | |
|---|---|---|---|---|
| First Contentful Paint | 1,5 s | 0,4 s | — | |
| **Largest Contentful Paint** | **1,8 s** | **0,4 s** | < 2,5 s | ✔ los dos |
| Total Blocking Time | 0 ms | 0 ms | — | ✔ |
| **Cumulative Layout Shift** | **0** | **0** | < 0,1 | ✔ los dos |
| Speed Index | 1,5 s | 0,7 s | — | |

Verificado además, con la página real en el navegador (no solo con el número de Lighthouse): las
cinco fuentes cargan con 200 y ningún request a `fonts.googleapis.com`/`fonts.gstatic.com` aparece
en la pestaña de red, en **las dos configuraciones de base** (raíz y `BASE_PATH=/tiendaads/` — los
nombres de archivo llevan hash de contenido, ej.
`/_astro/bricolage-grotesque-800.J50vIsBe.woff2` en raíz y
`/tiendaads/_astro/bricolage-grotesque-800.J50vIsBe.woff2` bajo el subdirectorio, mismo hash porque
es el mismo archivo). `document.fonts` confirma las cinco variantes en estado `loaded` y el `<h1>`
computa `font-weight: 800` de verdad.

**Un detalle de método que vale la pena registrar (de la primera pasada, sigue aplicando):** medir
sobre `python -m http.server` daba Performance **72** con `uses-text-compression` reclamando
408 KiB. No era un defecto del sitio sino del banco de pruebas: ese servidor no comprime. Con gzip
el mismo build da 90 (y ahora, con las fuentes auto-hospedadas, 99). El HTML pesa **394.771 bytes
sin comprimir y 31.329 comprimido**. Cualquier host real comprime, pero conviene confirmarlo en el
host que se elija, porque el sitio es una sola página con 27 tarjetas y 27 diálogos y el HTML es
grande (**3.267 elementos en el DOM**, que Lighthouse marca como `dom-size` con puntaje reducido,
informativo, no bloqueante).

### 17. Todos los datos editables viven en `src/data/`, y el README documenta dónde está cada cosa

**Cumplido.**

- `src/data/` contiene `tipos.ts`, `sitio.ts`, `navegacion.ts`, `formatos.ts`, `metricas.ts`,
  `search.ts`, `mockups.ts`, `casos.ts`.
- El README tiene la sección **"Dónde se edita cada dato"** con una tabla de **8 filas, una por
  archivo**, que dice qué contiene y qué notas/`TODO` tiene cada uno.
- Verificado que lo que se renderiza sale de ahí y no está hardcodeado: la comparación de los 27
  formatos entre el DOM y `src/data/formatos.ts` dio **0 discrepancias**, y las series de las dos
  gráficas de categorías coinciden con `metricas.ts`.

### 18. Cada dato faltante quedó como `TODO` visible, sin nada inventado

**Cumplido con reserva.** No se encontró ningún dato inventado. La reserva es sobre qué tan
*visible* es "visible", y sobre una pregunta de fondo que este trabajo no resuelve.

**Nada inventado, comprobado:**

- Los 27 formatos: 0 discrepancias entre lo renderizado y `src/data/formatos.ts`, y `formatos.ts`
  coincide fila por fila con la tabla de la spec.
- Todas las cifras de Audiencias y del caso Avanti coinciden exactamente con la spec (criterios 3
  y 6).
- El JSON-LD no inventa teléfono, dirección ni redes sociales: los omite porque no existen.
- El bloque `contacto` de `src/data/sitio.ts` está en `undefined`/`[]`, no en cero ni en cadena
  vacía, y el footer directamente no renderiza la columna cuando no hay datos.

**`TODO` visibles en la interfaz:**

- **Tienda Farma:** tarjeta con borde punteado y el texto "Alcance y métricas de Tienda Farma
  disponibles a pedido", sin ninguna cifra.
- **Clave de Web3Forms:** aviso explícito en la sección de contacto nombrando
  `PUBLIC_WEB3FORMS_KEY`.
- **Casos ilustrativos:** badge + nota de "cifras de ejemplo, pendientes de reemplazo".

**Reservas, ahora dos** (la primera de las tres originales se cerró en la ronda de arreglos de esta
tarea, fix 3 de 3 — ver el detalle justo abajo):

1. ~~El split de Search se muestra con sus dos versiones incompatibles, una al lado de la otra, sin
   ninguna advertencia en la página.~~ **Arreglado.** El bloque "Estrategia Search" mostraba las
   barras en **70% / 30%** y, debajo de cada una, los volúmenes **~75.000** y **~5.000** — que dan
   93,75% / 6,25%, no 70/30. Los dos números salen de la spec, así que no había nada inventado, pero
   la contradicción se veía en la página sin ninguna nota (la documentación estaba en el código, no
   en la página). Se sacaron los volúmenes de lo que se renderiza — la página ahora muestra solo
   70% / 30%, la versión que la spec narra en prosa — **y se dejaron intactos en el dato**:
   `src/data/search.ts` sigue cargando `totalConsideracion`/`totalConversion` con su comentario
   `TODO cliente` sin tocar, listos para volver a mostrarse el día que el cliente reconcilie las dos
   versiones. Es un cambio del call site (`src/components/secciones/MediaKit.astro` deja de pasarle
   los totales a `<BarrasSearch />`), no del dato ni, salvo por volver opcionales dos props, del
   componente: `BarrasSearch.astro` seguía **exigiendo** `totalConsideracion`/`totalConversion` como
   props obligatorias (así estaba desde la Task 8), así que sacar los volúmenes sin tocar nada no
   era posible — se las volvió opcionales (`totalConsideracion?: number`) y, cuando faltan, el
   componente no dibuja el bloque de anotaciones ni menciona ningún volumen en el `aria-label` ni en
   la lista accesible oculta; con ellas presentes se comporta exactamente igual que antes. Verificado
   en el DOM renderizado: el `aria-label` del gráfico queda
   *"Búsquedas en Search: 70% son de consideración (búsquedas por categoría o producto) y 30% son de
   conversión (búsquedas por marca)"*, sin ninguna cifra de volumen, y las barras siguen animando a
   70%/30% al entrar en viewport.
2. **Los otros dos conflictos del deck** (ticket promedio $5.000/$2.500 vs. $4,5k/$2k, y la medida
   de Check Out sin distinguir web/mobile) están resueltos por decisión de la spec, con `TODO
   cliente` en el código y en el README, y el sitio publica una sola versión de cada uno. Correcto,
   pero sigue siendo una decisión pendiente de confirmación.
3. **La pregunta de fondo sobre "dato real vs. dato de ejemplo".** El README la documenta en su
   sección más destacada y este documento la repite porque toca de lleno a este criterio: las cifras
   del sitio **coinciden fielmente con los documentos fuente** y en ese sentido no hay nada
   inventado. Aparte de eso, y sin resolver, está la cuestión de **publicarlas como datos
   validados**: los 600.000 clientes, los 12 millones de tickets y el caso Avanti con marca y
   período nombrados se presentan como afirmaciones factuales ordinarias, sin ningún tratamiento
   especial; el único indicador de "esto es un ejemplo" en todo el sitio es el badge de los dos
   casos ilustrativos. Si en algún momento se determina que esas cifras deberían tratarse como
   ejemplos, publicar el sitio tal como está hoy significaría darles la misma autoridad visual que a
   un dato validado. **Esta tarea no agregó ningún badge ni disclaimer nuevo**: es una decisión del
   cliente. Las dos cosas son ciertas a la vez y las dos tienen que estar en la mesa antes de
   aprobar la publicación.

---

## Lo que se arregló en esta tarea

| # | Qué | Archivo | Evidencia de que quedó arreglado |
|---|---|---|---|
| 1 | **El nav era invisible en el primer paint.** `nav-activa.ts` agregaba `.nav--sobre-hero` con solo comprobar que la página tuviera un `.hero-superior`. Pero el nav es `position: sticky` y va **en flujo**: ocupa sus propios 68 px **por encima** del Hero, así que detrás no hay azul sino el off-white del `<body>`. Resultado: logo blanco, cuatro enlaces blancos y las tres líneas del hamburguesa en blanco sobre `#FBFAF8` = **1,02:1**, en todos los anchos, hasta el primer scroll. | `src/scripts/nav-activa.ts` | Se agregó la guarda geométrica `heroDetrasDelNav()`, que exige que el bloque del Hero cubra realmente la franja del nav. Con el layout actual da falso y el nav se queda en su estado sólido, que es el legible. Capturas a 360 y a 1440 px: logo a color, enlaces en tinta, CTA coral. La guarda deja el efecto listo para activarse solo si algún día el nav pasa a superponerse al Hero. |
| 2 | **Rótulo del anillo de concentración ilegible.** "de la facturación" en gris `#667085` encima del anillo interno `#4B86D8` = **1,35:1**, con el 46 % de su bounding box sobre esa banda. | `src/components/charts/AnillosConcentracion.astro` | Pasa a tinta `#101828`: peor caso 4,60:1 sobre las cuatro superficies posibles. Captura a 360 px con DPR 3. La regla usa `:global(...)` en la parte descendiente porque `.cifra-grupo` lo emite otro componente (`Cifra.astro`) — la trampa de scoped CSS de este proyecto. |
| 3 | **Contraste del título del footer.** `text-white/60` = `#99B5E3` sobre `#0047BA` = **3,87:1** a 12 px. Lo levantó también el audit `color-contrast` de Lighthouse. | `src/components/layout/Footer.astro` | `text-white/80` → **5,70:1**. **Lighthouse Accessibility pasa de 97 a 100.** |
| 4 | **`dispatchEvent` sin red en el CTA del detalle de formato**, la única línea del handler sin `try`/`catch`, justo antes de `dialogo.close()` y del salto de hash. | `src/scripts/detalle-formato.ts` | Envuelto. Verificado registrando a propósito un listener que tira: el diálogo igual cierra, la URL igual salta a `#contacto` y el textarea igual queda precargado. **Corrección honesta del comentario:** se midió que una excepción **dentro de un listener no se propaga** al llamador de `dispatchEvent` (el DOM manda reportarla al manejador global, no relanzarla; comprobado contra `document` y contra un `EventTarget` pelado). O sea, el modo de falla original no era reproducible: el `try`/`catch` cubre el propio `new CustomEvent(...)` y polyfills de terceros. Es defensa en profundidad y consistencia con el resto del archivo, no un bug que existiera. |
| 5 | **La lista de marcas de terceros del README estaba incompleta.** En `vidrieras-y-fachadas.webp` se ve, además de Colgate y Abrilar, un afiche del **Aruba Tourism Authority**. | `README.md` | Se agregó al renglón correspondiente, describiendo qué es legible al ampliar. Se revisó también `estandartes-exteriores.webp`: Schweppes y Kenneth Cole, tal como dice el README. |

## Lo que se arregló en la ronda de fixes de esta tarea

Los tres puntos que el cierre de la primera pasada dejó abiertos (criterio 16 no cumplido, criterio
12 con reserva, criterio 18 con reserva), resueltos en una segunda pasada sobre el mismo commit de
verificación. Detalle completo de cada uno en el criterio correspondiente (16, 12 nota 2, y 18
reserva 1); acá va la tabla resumen en el mismo formato que la de arriba.

| # | Qué | Archivo(s) | Evidencia de que quedó arreglado |
|---|---|---|---|
| 1 | **Google Fonts era render-blocking**: CLS 0,294 en desktop y LCP 2,7 s en mobile, causa única identificada con la traza (`CLSCulprits`) en la primera pasada. | `src/styles/fuentes.css` (nuevo), `src/fonts/` (nuevo, 5 `.woff2` + licencias OFL), `src/layouts/Base.astro`, `src/components/secciones/Hero.astro` | Fuentes auto-hospedadas, `@font-face` con `font-display: swap` sin cambios, precarga de solo 2 de las 5. Lighthouse pasa a **99/100/100/100 mobile** y **100/100/100/100 desktop**, LCP 1,8 s / 0,4 s, CLS 0 / 0. Las 5 fuentes cargan con 200 en las dos configuraciones de base, verificado en la pestaña de red, no solo leyendo CSS. Efecto colateral encontrado y corregido: el `<h1>` nunca había usado de verdad el peso 800 (heredaba 400 y el font-matching de CSS lo resolvía contra 700); se agregó `font-weight: 800` explícito. |
| 2 | **Anillo de foco coral bajo 3:1 sobre los dos azules de marca**, en 6 elementos (2 CTA del Hero sobre `#003A99` = 2,64:1, 4 enlaces del footer sobre `#0047BA` = 2,09:1). | `src/styles/global.css` | Dos selectores nuevos (`.hero-superior :focus-visible`, `footer :focus-visible`) cambian el color del anillo a blanco (8,04:1 / 10,17:1) sin tocar grosor ni offset. Verificado tabulando la página real con `Tab`: los 6 elementos dan `rgb(255, 255, 255)`; los elementos de fondo claro (skip link, nav) siguen en coral, sin romperse. |
| 3 | **El split de Search mostraba 70%/30% y, debajo, los volúmenes ~75.000/~5.000 (93,75%/6,25%) sin ninguna nota** — contradicción visible sin marca, único caso así en el sitio. | `src/components/secciones/MediaKit.astro` (call site), `src/components/charts/BarrasSearch.astro` (props vueltas opcionales) | La página ahora renderiza solo 70%/30%; `src/data/search.ts` conserva los dos totales y su `TODO cliente` intacto — es un cambio de qué se muestra, no de qué dato existe. Verificado en el DOM: `aria-label` y lista accesible del gráfico ya no mencionan ningún volumen. |

## Hallazgos que quedan abiertos, sin arreglar

1. ~~CLS 0,294 en desktop y LCP 2,7 s en mobile, ambos por las fuentes de Google Fonts.~~
   **Arreglado** — ver la tabla de arriba y el [criterio 16](#16-lighthouse--90-en-las-cuatro-categorías).
2. ~~Anillo de foco coral por debajo de 3:1 sobre los dos azules de marca, en 6 elementos.~~
   **Arreglado** — ver la tabla de arriba y el criterio 12, nota 2.
3. **Flecha del funnel a 3,53:1**, decorativa y `aria-hidden`. Sigue abierto. Ver criterio 12, nota 1.
4. ~~El split de Search muestra dos cifras incompatibles sin nota en la página.~~ **Arreglado** —
   ver la tabla de arriba y el criterio 18, reserva 1.
5. **`Nav.astro` tiene 224 líneas de código** (329 con comentarios), por encima del "~200 líneas por
   componente" de la spec. Sigue abierto; no se tocó en esta ronda. Es el único archivo que se pasa:
   los otros seis que superan las 200 líneas de archivo quedan por debajo de 200 al descontar
   comentarios (`DetalleFormato` 163, `formulario.ts` 155, `AnillosConcentracion` 162, `filtros.ts`
   139, `TarjetaFormato` 134, `DesgloseAvanti` 149).
6. **Tres reglas de CSS muertas:** `.boton-fantasma` (una variante de `Boton.astro` que no usa
   nadie), `.barra-relleno--destacada` (un modificador de `BarrasSearch.astro` sin uso, no
   relacionado con el cambio de esta ronda) y `.anotaciones` (`BarrasSearch.astro:169`), que quedó
   sin elemento que la use en esta misma ronda: el fix 3 de la tabla de arriba le saca a
   `MediaKit.astro` los totales de Search que antes le pasaba a `<BarrasSearch />`, y era ese
   `<div class="anotaciones">` el que envolvía los dos `<p>` de volumen — sin ellos, el componente ya
   no renderiza el `<div>`, así que la regla queda sin nada que estilar. **Se deja la regla, a
   propósito:** las props `totalConsideracion`/`totalConversion` siguen soportadas (son opcionales,
   no se borraron) y el bloque vuelve a aparecer el día que el cliente reconcilie las dos versiones
   del dato de Search — borrar la regla ahora significaría reescribirla desde cero en ese momento.
   Corregido acá y actualizado (antes decía "Dos reglas"). Sigue abierto. Cosmético.
7. **`SITE_URL` sigue en `https://tiendaads.uy`**, que es el default de desarrollo. Sigue abierto.
   Pendiente del cliente.
8. **El envío real del formulario nunca se ejecutó.** Sigue abierto. Ver criterio 13.

## Barrido específico de la trampa de scoped CSS de Astro

Un selector con ámbito que apunta a un elemento de otro componente necesita toda la cadena de
ancestros ajena dentro de `:global(...)`, o Astro le cuelga el hash equivocado y la regla muere en
silencio. No lo detecta ni `astro check` ni los 19 tests: solo se ve renderizando.

Se recorrió el CSSOM del build buscando **todas** las reglas con `data-astro-cid` que no matchean
ningún elemento de la página renderizada, después de scrollear la página entera (para que los 76
`[data-revelar]` tengan su clase `.visible`) y de abrir un diálogo.

**Resultado: no hay ningún caso de la trampa.** Todas las reglas sin match se explican, y se
comprobó una por una:

- Dependen de un estado que no estaba activo: `.nav--sobre-hero` (que por el arreglo 1 ya no aplica
  nunca, a propósito), `aria-expanded="true"`, `aria-invalid="true"` (verificada activa al provocar
  un error de validación), `.tarjeta-formato--saliendo` (transitoria durante el filtrado),
  `html:not(.js)`.
- `.resultado-envio .resultado-titulo`: el `<p>` lo crea `formulario.ts` en el estado de éxito.
  **Se forzó el estado de éxito y se comprobó que la regla sí aplica** (`font-size: 22px`,
  `color: #0047BA`, `margin-bottom: 8px` — no son valores por defecto). El descendiente aparece sin
  hash en el CSS compilado, que es la forma correcta.
- `.boton-fantasma` y `.barra-relleno--destacada`: CSS muerto, no la trampa (hallazgo 6 de arriba).

**Revisado de nuevo en la ronda de arreglos de esta tarea:** el único CSS nuevo que toca selectores
de otros componentes es `.hero-superior :focus-visible` / `footer :focus-visible`, agregado a
`src/styles/global.css` (fix 2). Ese archivo **no tiene ningún `<style>` con ámbito de Astro** —
es una hoja global importada, no un componente `.astro` — así que sus selectores no reciben ningún
`data-astro-cid` y no aplica la trampa. Se confirmó en el CSS compilado: la regla sale tal cual,
sin ningún hash. No se agregó ninguna cadena de ancestros con `:global(...)` en esta ronda porque
no hizo falta.

## Restricciones globales, comprobadas aparte

- **Motion:** solo `transform` y `opacity`, con `stroke-dasharray` como excepción documentada para
  el dibujado de SVG. Las barras usan `scaleX`, los anillos y la línea del giro usan
  `stroke-dasharray`, la trama y los blobs usan `translate`. Cada cosa animada tiene su propio
  bloque `@media (prefers-reduced-motion: reduce)` — 25 bloques en total.
- **Fallo abierto:** el catálogo sale del servidor con las 27 tarjetas visibles y filtrables, los
  anillos y las barras ya dibujados en su valor final, los contadores con el número correcto, el
  formulario con `action`/`method` propios y el nav sólido y legible. Nada queda oculto ni
  inalcanzable si un script no corre.
- **Un solo `<h1>`** en `index.astro`; la 404 tiene el suyo, que corresponde.
- **Idioma:** `lang="es-UY"`, español rioplatense con voseo en todo el copy revisado ("Conectá",
  "Contanos", "Revisá", "Sumate", "volvé"). No hay texto en otro idioma fuera de los nombres propios
  de los formatos, que son los del deck.
- **Sin trackers ni librerías pesadas.** No hay Google Analytics, gtag, GTM, Hotjar, Clarity,
  Segment, Plausible ni Matomo en `src/` ni en `dist/index.html`. Dependencias de runtime: solo
  `astro` y `@astrojs/sitemap`. Ninguna librería de charts, de animación 3D ni de scroll.
- **Colores:** las 57 combinaciones medidas usan exclusivamente la paleta mandatada más
  `--color-coral-boton: #DD2D38`, que aparece solo como fondo de botón. El orden de series de las
  gráficas es azul `#0047BA`, coral `#F6323E`, azul medio `#4B86D8`. El blanco del anillo de foco
  nuevo (fix 2) ya era parte de la paleta mandatada (`#FFFFFF`); no se introdujo ningún color nuevo.

## Re-verificación final, después de la ronda de fixes de esta tarea

- `npm run build` (raíz): 0 errores, 0 warnings.
- `MSYS_NO_PATHCONV=1 BASE_PATH=/tiendaads/ npm run build`: 0 errores, 0 warnings.
- `npm test`: **19/19 en verde** (sin cambios: ningún test toca fuentes, foco ni `BarrasSearch`).
- `npm run typecheck` (`astro check`): **77 archivos, 0 errores, 0 warnings, 0 hints**.
- Consola y red, las dos configuraciones de base: **0 mensajes de consola, todas las requests en
  200** (12 en la carga inicial de la raíz, 36 bajo `/tiendaads/` incluyendo las 24 imágenes que se
  fuerzan a cargar por completo — ninguna 404).
- Overflow horizontal: sin cambios a 360 px (`scrollWidth` 360 = viewport) ni a 1440 px
  (`scrollWidth` 1425, igual que en la primera pasada — la barra de scroll vertical se lleva 15 px).
- Nav en el primer paint: sigue legible (logo a color, enlaces en tinta) — el arreglo de la primera
  pasada no se tocó y se re-verificó con captura a 360 px.
- Lighthouse, build final: **mobile 99/100/100/100** (LCP 1,8 s, CLS 0), **desktop 100/100/100/100**
  (LCP 0,4 s, CLS 0).

Los servidores de prueba (uno por configuración de base, más las corridas puntuales para depurar el
prefijo de base del banco de pruebas) se bajaron con `npx kill-port <puerto>` en cada caso —
ningún kill masivo.

---

## Task 15, ronda única de arreglos del review de rama completa

Los tres puntos anteriores fueron la ronda de arreglos que cerró **esta misma tarea** (Task 15,
primera pasada). Después de eso hubo un **review de rama completa** independiente (15 tareas ya
revisadas y aprobadas) que encontró tres findings Important nuevos — ninguno visible desde `/`, los
tres en territorio que nunca se había abierto en el navegador — más un ajuste de fuente y cuatro
correcciones a este mismo documento. Detalle completo, con comandos y capturas, en
`.superpowers/sdd/2026-07-29-sitio-tiendaads/task-15-report.md`; acá el resumen en el mismo formato
que las tablas de arriba.

| # | Qué | Archivo(s) | Evidencia de que quedó arreglado |
|---|---|---|---|
| 1 | **El anillo de foco de la 404 seguía coral sobre azul.** `.hero-superior`/`footer` cubren el resto del sitio, pero `dist/404.html` no contiene ninguno de los dos selectores. Sus dos elementos enfocables —el skip link (fuera de `<main>`) y "Volver al inicio"— caían al coral global: 2,64:1 sobre `#003A99` y 2,09:1 sobre el propio fondo `#0047BA` del skip link revelado. | `src/styles/global.css` | Dos selectores más en la misma regla: `.pagina-404 :focus-visible` y `body:has(.pagina-404) .saltar-al-contenido:focus-visible` (el `:has()` detecta la 404 desde `<body>` porque el skip link es hermano anterior de `<main>`, no su descendiente). Verificado tabulando la 404 real a 375 y a 1440 px: `getComputedStyle(document.activeElement).outlineColor` da `rgb(255, 255, 255)` en los dos elementos, en los dos anchos. Confirmado que la home no se rompió: el skip link y el nav siguen en `rgb(246, 50, 62)` (coral) ahí. |
| 2 | **La 404 precargaba una variante de fuente que nunca usa.** `Base.astro` precargaba Bricolage 800 (pensado para el `<h1>` del Hero) en las dos páginas. El `<h1>` de la 404 no fija peso, así que hereda 400 y el font-matching lo resuelve a 700 — la misma mecánica que el resto de los encabezados sin peso explícito del sitio. Resultado: 21.844 bytes en camino crítico sin usar, y la variante que sí se usa (700) sin precargar, con la advertencia de consola de Chrome "preloaded but not used". | `src/layouts/Base.astro` (prop nueva `precargarFuentes`, default sin cambios), `src/pages/404.astro` (pasa su propio par) | `404.astro` pasa Bricolage **700** + Poppins 400. Verificado en `dist/404.html`: el único preload de Bricolage es el `.gtcctNPv.woff2` (700); `document.fonts` confirma 700 `loaded` y 800 `unloaded` — nunca se pide. Consola limpia (el único mensaje al visitar una ruta inexistente es el 404 del propio documento, esperable). Confirmado en las dos configuraciones de base. |
| 3 | **El CTA del Media Kit era un callejón sin salida después de un envío exitoso.** `mostrarExito()` pone `form.hidden = true` y nunca lo revierte — correcto para el estado de éxito en sí. Pero `precarga-contacto.ts` ubica el formulario **a través de** `hidden`, así que un segundo CTA escribía la precarga en un textarea invisible: el usuario seguía viendo "¡Gracias!…" sin ningún formulario, sin error, sin forma de mandar una segunda consulta salvo recargar. | `src/scripts/precarga-contacto.ts` | `precargar()` ahora detecta `form.hidden`, lo restaura, limpia `[data-resultado-envio]` y trata el textarea como recién llegado (bypasea la regla de "no pisar texto propio", porque no hay texto propio que proteger: es la respuesta de la consulta ya enviada). Verificado de punta a punta con clicks reales: envío interceptando `fetch` para forzar éxito → formulario oculto, "¡Gracias!" visible → abrir el detalle de "Banner Home — Triple Exposición FULL" → clic real en "Consultar por este formato" → formulario visible de nuevo, resultado vacío, textarea con *"Me interesa el formato Banner Home — Triple Exposición FULL."*, `sessionStorage` consumido. Regla de mid-typing re-verificada aparte: con texto propio en el textarea de un formulario **no oculto**, un segundo CTA no lo pisa. |

**Ajuste adicional, no un Important pero cierra un argumento de accesibilidad:** cuatro selectores
(`LineaGiroYTD.astro`, `Funnel.astro`, `DesgloseAvanti.astro`, `CasoDestacado.astro`) pedían
`font-weight: 700` a Poppins sin que la familia tuviera esa variante auto-hospedada, así que
renderizaban en 600 (semibold) aunque el estilo computado dijera 700. Inocuo en general, pero
`.etiqueta-final` apoya su AA en calificar como "texto grande" (≥18,66px **bold**), y a 20px/600 esa
calificación era dudosa. Se auto-hospedó `poppins-700.woff2` (mismo origen que las otras cinco
variantes, `@fontsource/poppins`, subset "latin"; cubierto por el `OFL-poppins.txt` que ya existía),
sin preload — no está en ningún camino crítico. Verificado con `document.fonts`: las cuatro reglas
renderizan 700 de verdad ahora.

**Las cuatro correcciones a este documento** (número de contadores, alcance no declarado de los
criterios 11/12/16, el tercer selector muerto del hallazgo 6, y la frase del README sobre los pares
de color) ya están aplicadas en el cuerpo de arriba, no repetidas acá.

### Re-verificación final (Task 15, ronda única)

- `npm test`: **19/19 en verde**.
- `npm run typecheck` (`astro check`): **77 archivos, 0 errores, 0 warnings, 0 hints**.
- `npm run build` (raíz) y `MSYS_NO_PATHCONV=1 BASE_PATH=/tiendaads/ npm run build`: los dos, 0
  errores, 0 warnings.
- 404 tabulada con `Tab` real a 375 y 1440 px, en las dos configuraciones de base: anillo blanco en
  los dos elementos enfocables, consola limpia salvo el 404 esperable del documento, seis fuentes
  disponibles (`document.fonts`), solo 700/400/600 efectivamente cargadas.
- Flujo envío-exitoso → CTA del Media Kit → formulario recuperado: verificado de punta a punta con
  clicks reales (ver tabla de arriba).
- Lighthouse (CLI, `--throttling-method simulate`, mismo servidor gzip): **mobile 98/100/100/100**
  (LCP 1,8 s, CLS 0,012), **desktop 100/100/100/100** (LCP 0,4 s, CLS 0). El mobile baja un punto de
  Performance contra la medición anterior (99 → 98); dentro de la varianza normal de corrida a
  corrida de Lighthouse simulado (nada en el camino crítico de LCP cambió: el sexto archivo de fuente
  no se precarga), y muy por encima del piso de 90.
- Un falso positivo detectado y descartado durante esta verificación, documentado para que no se
  repita: una pestaña de Chrome con mucho historial de navegación acumulado (muchas navegaciones,
  `fetch` interceptado, diálogos abiertos y cerrados) mostró una advertencia de consola
  "preloaded but not used" para Bricolage 800 en la home — pestaña nueva, HTML byte-idéntico,
  consola limpia. Era contaminación de estado de la pestaña larga, no un defecto del sitio.
