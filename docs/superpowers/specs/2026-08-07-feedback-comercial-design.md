# Rediseño comercial del sitio a partir del feedback de marca

Fecha: 2026-08-07
Estado: pendiente de aprobación

## Problema

Llegó feedback sobre el sitio publicado, desde dos ángulos: marca y compra de medios. Seis puntos:

1. La marca se ve sobria; le falta fuerza y personalidad.
2. La margarita se aplica en colores que no corresponden (se vieron azul, rojo y gris).
3. Faltan los logos de las marcas que ya confiaron en Tienda Ads.
4. Los números de escala —alcance, clientes, tráfico, frecuencia— no tienen protagonismo.
5. Los diferenciales (físico + ecommerce + app) están mostrados como canales, no explotados como
   argumento de venta.
6. El caso de resultados queda plano: no se entiende rápido el impacto.

La conclusión que resume todo: el sitio explica bien qué es Tienda Ads, pero no es contundente.

**El hallazgo que cambia el alcance:** tres de los seis puntos no dependen de nosotros. Se revisó
el material disponible antes de planificar (ver "Evidencia"), y el insumo para esos tres no existe.

## Objetivo

Que alguien que evalúa Tienda Ads como medio entienda, sin scrollear buscando, tres cosas: qué
escala tiene, qué lo hace distinto, y la prueba de que funciona.

## No objetivos

- **Personalidad de marca (punto 1).** Frenado a pedido, hasta tener 2-3 sitios de referencia. Sin
  eso es adivinar. Parte de la sobriedad además es deliberada: el coral sobre azul mide 2.64:1 y
  reprueba AA, así que varios acentos se sacaron a propósito y no se van a reponer a ciegas.
- **Logos de anunciantes (punto 3).** Requiere los archivos y autorización escrita de cada marca.
- **Casos de éxito 2 y 3.** No existen. Ver "Evidencia".
- **Tráfico diario y métricas de Tienda Farma.** Nunca se entregaron.
- Rediseño estructural del sitio, cambio de paleta o de tipografías.

## Evidencia

Lo que sigue se verificó leyendo el material, no se asume.

**No hay un segundo caso real.** Se leyó entero el reporte de Avanti (15 páginas) y el deck de
Publicis (62 páginas). El índice del deck anuncia una sección "Cierres de campaña" que **no existe
en el archivo**: salta de los formatos in-store a "¿Por qué pautar en Tienda Ads?" y "Gracias". El
reporte de Avanti no aporta ningún dato que no esté ya en `casos.ts` — mismos 200.403 / 2.197 /
1.1%, mismo desglose de siete formatos, mismo texto de resumen. No trae GMV ni unidades vendidas.

**No hay logos de anunciantes como archivo.** El único que aparece es el de Avanti, incrustado
dentro de capturas de pantalla (`public/img/casos/*.webp`).

**Sí hay logos del ecosistema, sin usar.** En la lámina 7 del deck están sueltos los de Tienda
Inglesa, Tienda Farma, Tienda Inglesa Smart, Click&Go y Tienda Express. Son negocios del propio
grupo: no hay problema de permisos. El borrador de contenido del cliente pedía exactamente eso
("LOGOS Y ALGÚN DATO DE CADA UNO DE LOS NEGOCIOS") y quedó sin hacer.

**El logo de Tienda Farma sí existe** (1375×1375 con transparencia), contra lo que decía la primera
versión de esta spec. Los otros cuatro son JPEG con fondo blanco y de resolución baja a media:

| Logo | Tamaño | Alfa |
|---|---|---|
| Tienda Farma | 1375×1375 | sí |
| Tienda Inglesa Smart | 800×450 | no |
| Tienda Express | 481×209 | no |
| Click&Go | 248×86 | no |
| Tienda Inglesa | 157×82 | no |

Eso condiciona el uso: van sobre tarjetas **blancas** —no sobre el off-white de la sección— para que
el fondo horneado del JPEG no se vea como recuadro. Los dos más chicos pueden no aguantar el
tamaño de render; el plan lleva una puerta de calidad explícita y un fallback a texto.

**Los números ya están todos cargados.** No falta relevamiento, falta jerarquía:

| Dato | Dónde está hoy |
|---|---|
| 600k clientes identificados | Hero + Nosotros (duplicado) |
| 12M tickets anuales | Hero + Nosotros (duplicado) |
| 20 sucursales | Hero + Nosotros (duplicado) |
| 20M sesiones eCommerce | Hero |
| 4M visitas fidelizadas | Audiencias |
| 20 tickets por cliente (frecuencia) | Audiencias |
| $30k facturación por cliente | Audiencias |
| 460k órdenes, +25% | Audiencias / eCommerce |

**La margarita se pinta monocroma.** El logo institucional de Tienda Inglesa tiene pétalos azules y
centro rojo. `Isotipo.astro` aplica un único `fill` a los 9 paths, así que toda margarita del sitio
sale de un solo color. Eso explica el "azul, rojo y gris" del feedback: no es que se eligió mal el
color, es que se perdió la bicromía. Aparte, `Nosotros.astro:111` usa `#667085`, el gris de texto de
la UI, que no es color de marca de nada.

## Diseño

### 1. El caso Avanti abre con el resultado

Orden actual en `CasoDestacado.astro`: título → categoría/período/objetivo → **impresiones, clicks,
CTR** → impacto en negocio (párrafo) → desglose → evidencia. Lo primero que se ve son métricas de
entrega; el resultado comercial queda en prosa.

Orden nuevo: título → categoría/período/objetivo → **resultado de negocio** → métricas de entrega
→ desglose → evidencia.

El bloque de resultado lleva un titular corto ("la mejor performance de facturación de la categoría
Ravioles entre 2025 y 2026") y tres cifras grandes: casi +190% vs. mes anterior, +65% vs. mismo
período del año pasado, y el giro del acumulado de -3% a +10%. Las métricas de entrega bajan a una
fila secundaria, encabezada como el "cómo".

**El "casi" no se pierde.** El reporte dice "casi un 190%". Mostrar "+190%" pelado sería inflar la
cifra. El calificador viaja con el número.

**Cambio en el modelo de datos.** Hoy esos dos porcentajes se extraen del párrafo con un regex
(`PATRON_SPLIT` / `PATRON_TEST` en `CasoDestacado.astro`). Para mostrarlos como cifras grandes se
pasan a campos estructurados en `casos.ts`, y el parsing se elimina. Esto respeta la regla que ya
tiene el repo —ninguna cifra tipeada en un componente, `casos.ts` como fuente única— y saca de
encima un parser frágil que depende de la redacción exacta del resumen.

### 2. Los diferenciales dejan de ser cinco tarjetas iguales

Hoy `Nosotros.astro` muestra cinco pilares en una grilla, todos con el mismo peso tipográfico:
"Omnicanalidad 360°" se lee igual que "Entorno premium y brand safe".

La omnicanalidad sube a afirmación principal de la sección, acompañada de los logos del ecosistema
(Tienda Inglesa, Smart, Click&Go, Tienda Express) como prueba visual de que es un solo anunciante
entrando por varias puertas. Los otros cuatro pilares quedan como tarjetas.

**Limitación conocida:** van a ser logos sin dato al lado. No hay métricas por negocio. El cliente
pedía "logos y algún dato"; se entrega la mitad, y la otra mitad queda como `TODO cliente` visible.

### 3. Las cifras de escala se consolidan y crecen

El Hero muestra cuatro cifras y la tarjeta "Tienda Inglesa" de Nosotros repite tres de esas mismas.
La banda de escala **queda en el Hero** —es el lugar de mayor exposición y ya existe ahí— y pasa a
las seis cifras que más pesan para quien compra medios:

600k clientes identificados · 12M tickets anuales · 4M visitas fidelizadas · 20M sesiones en
eCommerce · **20 tickets por cliente** · 20 sucursales

La frecuencia de compra que pide el feedback es "20 tickets por cliente", y hoy está enterrada en
Audiencias. Sube al Hero. Las cifras siguen leyéndose de `metricas.ts`; ninguna se tipea en un
componente.

### Estado final de `Nosotros.astro`

Los puntos 2 y 3 tocan los dos la misma sección, así que conviene dejar escrito cómo queda para que
no se contradigan durante la implementación:

- El bloque "Los negocios del ecosistema" **pierde las dos tarjetas** (Tienda Inglesa y Tienda
  Farma) y pasa a ser la afirmación de omnicanalidad más una tira con los cinco logos. Las tres
  cifras que vivían en la tarjeta "Tienda Inglesa" ya están en el Hero.
- Los cinco pilares pasan a ser una afirmación de omnicanalidad al frente más cuatro tarjetas.
- **Se pierde una línea visible al borrar la tarjeta de Farma:** "Alcance y métricas de Tienda Farma
  disponibles a pedido". Es intencional, no un descuido. El `TODO cliente` por las métricas
  faltantes **no** se pierde: sobrevive como comentario junto al array del ecosistema, que es donde
  un implementador lo va a ver cuando llegue el dato.

### 4. La margarita pasa a bicromía y se blinda

Regla: pétalos `#0047BA` y centro coral sobre fondos claros; toda blanca sobre azul o sobre imagen.

El arreglo de fondo no es cambiar los colores, es cerrar la puerta por la que entró el error. Hoy
`Isotipo.astro` recibe `color` como string libre y lo escupe crudo al `fill` — por eso entró un gris
de UI sin que nadie lo notara. `Logo.astro`, que sí está tipado (`variante: 'color' | 'blanco'`),
nunca derivó. Se cambia a `variante: 'marca' | 'blanco'` y se elimina el color libre.

Se agrega un test que falle si aparece un color que no sea de marca.

**Cuatro copias de la geometría** tienen que quedar consistentes: `Isotipo.astro`,
`public/favicon.svg`, `src/pages/entrar.astro` (duplicación deliberada, la página del gate es
autocontenida) y `tools/generar-og.py`.

## Riesgos

- **Marcas de terceros ya publicadas — RESUELTO, se dejan como están.** El sitio en producción
  muestra TCL y Midea en el mockup de Brand Shelf, y Avanti en las capturas del caso: son capturas
  reales del sitio de Tienda Inglesa, así que esas marcas entraron de rebote. Se planteó el riesgo
  el 2026-08-07 y **el cliente decidió dejarlo**: el contenido ya fue revisado de su lado. No
  difuminar, no reemplazar por mockups dibujados, no volver a plantearlo.
- **Lighthouse está en 100/100/100/100** y los tests en 24/24. Cualquier cambio los mantiene.
- **El test del gate** falla si el código de acceso aparece en el fuente de `entrar.astro`. Tocar el
  isotipo de esa página no puede arrastrar imports ni CSS externo: la allowlist de nginx es de una
  sola ruta.

## Preguntas abiertas

- Referencias visuales para el punto 1 (personalidad).
- ¿Es correcto presentar Smart, Click&Go y Tienda Express como negocios del ecosistema? Se toma del
  agrupamiento de la lámina 7 del deck; conviene confirmarlo antes de publicarlo como argumento.
- Los logos de Tienda Inglesa (157×82) y Click&Go (248×86) pueden no dar la talla al renderizarlos.
  Si no hay una copia mejor en el material, hacen falta los originales.
