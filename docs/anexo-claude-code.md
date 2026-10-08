# Anexo para correr el prompt con Claude Code en este repo

Este documento **complementa** `docs/prompt-sitio-tiendaads.md`. Se usa solamente cuando el sitio se
genera acá, con acceso al filesystem. Suma tres cosas que el prompt maestro no puede hacer por sí
solo: preparar el repositorio, extraer assets reales de los PDFs, y verificar el resultado en un
navegador.

Orden de uso: **primero** el prompt maestro completo, **después** este anexo.

---

## 1. Preparación del repositorio

El directorio todavía no es un repositorio git. Antes de escribir una línea de código:

```bash
git init
git checkout -b feat/sitio-web
```

Agregar un `.gitignore` que excluya `node_modules/`, `dist/`, `.astro/`, `.env` y `.tmp_extract/`.

**No commitear ni pushear nada sin pedir autorización explícita.** Los PDFs de `resources/` sí van
al repo (son el material fuente); los archivos intermedios de extracción, no.

### Deploy en GitHub Pages

Agregar `.github/workflows/deploy.yml` con el flujo estándar de Astro para Pages:
build en Node 20, `astro build`, `actions/upload-pages-artifact` sobre `dist/`, y
`actions/deploy-pages`. La clave del formulario entra como secret del repositorio
(`PUBLIC_WEB3FORMS_KEY`), expuesta al build como variable de entorno.

Como el sitio también puede ir a un servidor propio, dejar `base` y `site` leyendo de variables de
entorno con un default que funcione en la raíz, y documentarlo en el README.

---

## 2. Herramientas de extracción

Ya están disponibles en este entorno y verificadas:

- **`pdftotext`** (en `/mingw64/bin`) — extrae texto con `-layout`.
- **PyMuPDF** (`import fitz`, instalado con `python -m pip install pymupdf`) — renderiza páginas a
  PNG y extrae las imágenes embebidas.
- **`pdftoppm` NO está instalado**, así que la herramienta Read no puede abrir PDFs directamente.
  Hay que renderizar con PyMuPDF y después leer los PNG.

El texto de los tres PDFs ya está extraído en `.tmp_extract/` (`publicis.txt`, `avanti.txt`), y las
7 páginas del manual de marca están renderizadas en `.tmp_extract/marca/`. El manual de marca **no
tiene capa de texto**: es puramente imagen, hay que mirarlo.

Snippet base para renderizar páginas:

```python
import fitz
d = fitz.open('resources/Publicis - Tienda Ads Jul 26.pptx.pdf')
d[21].get_pixmap(dpi=150).save('salida.png')   # ojo: índice 0-based, página 22
```

Para extraer las imágenes embebidas de una página, en su resolución original:

```python
import fitz
d = fitz.open('resources/Publicis - Tienda Ads Jul 26.pptx.pdf')
page = d[21]
for i, info in enumerate(page.get_images(full=True)):
    pix = fitz.Pixmap(d, info[0])
    if pix.n > 4:
        pix = fitz.Pixmap(fitz.csRGB, pix)
    pix.save(f'.tmp_extract/img_p22_{i}.png')
```

---

## 3. Assets a extraer

### 3.1 Logo e identidad — `resources/TI_Tienda_Ads_Logo_ManualDeMarca.pdf`

| Página | Contenido | Qué hacer |
|---|---|---|
| 1 | Logo a color sobre blanco | Extraer en alta resolución. Es la versión principal. |
| 2 | Logo a color sobre blanco + logo blanco sobre azul | Extraer la versión blanca para usar en el nav y el footer. |
| 3 | Versiones blanco y negro / invertida | Solo referencia, probablemente no se use en el sitio. |
| 4 | Paleta: `#0047BA` y `#F6323E` con sus Pantone y CMYK | Ya está transcripta en el prompt maestro. |
| 5 | Usos incorrectos | Leerla y respetarla. Es la lista de prohibiciones. |
| 6 | El patrón `∧ > ∧ <` | Extraer como referencia visual, pero **reconstruirlo en SVG o CSS**, no usar el bitmap: hay que poder animarlo y teñirlo. |
| 7 | Isotipo: asterisco de cuatro pétalos, blanco sobre azul | Extraer y **redibujar en SVG limpio**. Es el activo más reutilizable: favicon, bullets, loader, separadores. |

El logotipo conviene **redibujarlo o vectorizarlo** en lugar de usar el PNG: al ser texto con un
remate simple, un SVG queda nítido en cualquier tamaño y permite la versión monocromática blanca sin
recortes. Si vectorizarlo con fidelidad no sale bien, extraer el bitmap en la máxima resolución
disponible y exportar WebP a 2x. **Lo que no se puede hacer es aproximarlo con una fuente cualquiera
y llamarlo logo.**

### 3.2 Mockups de formatos onsite — `resources/Publicis - Tienda Ads Jul 26.pptx.pdf`

Cada slide tiene el mockup del formato: celular con la app y/o notebook con la web, con un aviso real
montado encima. Sirven como **referencia de dónde va cada aviso** para dibujar los mockups animados
del Media Kit.

| Página | Formato |
|---|---|
| 22 | Banner Home — Slider Exposición FULL |
| 23 | Banner Home — Doble Exposición FULL |
| 24 | Banner Home — Triple Exposición FULL |
| 25 | Banner Home Fijo |
| 26 | Category Brand Home |
| 27 | Brand Shelf Home |
| 28 | Category Brand Tree |
| 29 | Banner Categoría |
| 30 | First Position |
| 31 | Search |
| 32 | Estrategia Search (70/30 consideración/conversión) |
| 33 | Banner Search |
| 34 | Landing |
| 35 | Check Out |
| 36 | Push Notification |
| 37 | E-mail Marketing |
| 38 | Flyers |
| 39 | Sampling |
| 40 | Bolsas Brandeadas |
| 41 | Plataforma de DATA |

Las capturas de app están embebidas en buena resolución (típicamente 860×1698, formato de pantalla de
celular). Se pueden extraer para usarlas **dentro** de un marco de celular dibujado en CSS.

### 3.3 Fotos reales de formatos in-store — el material más valioso

Son fotos tomadas en los locales. No hay forma de reproducir esto con ilustración, y le dan al sitio
la credibilidad que ninguna forma vectorial va a dar.

| Página | Formato | Foto |
|---|---|---|
| 51 | Pantallas de numeración | Pantalla colgada sobre las cajas |
| 52 | Pantallas verticales | Pantalla vertical en pasillo |
| 53 | Vidrieras y fachadas | Frente de local |
| 54 | Cubre alarmas | Cubre alarma en el acceso |
| 55 | Estandartes exteriores | Estandarte en el exterior |
| 56 | Saliente de caja | Soporte en la línea de cajas |
| 57 | Carpa de bloqueo de cinta | Carpa en la cinta de caja |
| 58 | Tienda Radio | Visual del canal de audio |

Extraer cada foto en su resolución original, recortarla al contenido útil, convertirla a WebP en dos
tamaños (1x y 2x) y servirla con `loading="lazy"` y `width`/`height` explícitos.

### 3.4 Reporte Avanti — `resources/Avanti Reporte de campaña Doble Bolsa- Jun 26.pptx.pdf`

Tiene las capturas de evidencia de cada formato en vivo, con el aviso de Avanti montado. Sirven para
la sección de casos de éxito: valen mucho más que una gráfica sola, porque muestran el aviso real en
su ubicación real. Extraerlas y usarlas junto al desglose por formato.

Las cifras ya están todas transcriptas en el prompt maestro; no hace falta volver a leerlas.

---

## ⚠️ 4. Advertencia importante sobre las marcas de terceros

Los mockups y las fotos del deck tienen creatividades de **marcas de terceros**: se ven avisos de
**AXE**, **Nestlé** y **Sprite**, entre otros. Usarlos en un sitio público es distinto de usarlos en
una presentación comercial privada:

- Muestra qué anunciantes trabajan con Tienda Ads, lo cual puede ser un activo… o un problema, si
  esas marcas no autorizaron aparecer como caso público.
- Puede haber un tema de derechos sobre las piezas creativas, que son de la marca anunciante o de su
  agencia.

**Recomendación:** usar las fotos in-store (páginas 51-58) porque el valor está en el soporte
físico, y en los mockups onsite **reemplazar la creatividad de terceros por una pieza genérica de
TiendaAds** — un aviso de ejemplo en azul y coral con el asterisco. Se conserva el mockup real de la
interfaz y se elimina el riesgo.

Si igualmente se decide dejar las marcas visibles, tiene que ser una decisión explícita del cliente,
no una consecuencia de haber copiado el deck. Dejar la lista de marcas visibles en el README para
que quede documentado.

---

## 5. Verificación en navegador

Después de buildear, no alcanzar con "compila". Verificar de verdad:

1. Levantar el dev server y abrir el sitio en el navegador.
2. Sacar screenshots a 360 px, 768 px y 1440 px de cada sección, y mirarlas.
3. Revisar la consola: cero errores, cero 404.
4. Recorrer la página entera solo con teclado: `Tab`, `Enter`, `Escape` en los modales.
5. Activar `prefers-reduced-motion` y confirmar que no queda nada animando en loop y que todos los
   números se ven en su valor final.
6. Correr Lighthouse en las cuatro categorías y reportar los números reales obtenidos.
7. Probar el filtrado del Media Kit con las cuatro combinaciones de canal y las cuatro de funnel, y
   confirmar que el estado queda en la URL y que recargar la mantiene.
8. Enviar el formulario una vez de punta a punta, con una clave de prueba de Web3Forms, y confirmar
   que el mail llega.

**Reportar resultados con evidencia, no con afirmaciones.** Si un criterio de aceptación no se
cumple, decirlo explícitamente en lugar de darlo por bueno.

---

## 6. Datos pendientes del cliente

Que quede un `TODO` visible en el código y una lista en el README:

- Métricas de **Tienda Farma** (el deck solo tiene Tienda Inglesa).
- Definición sobre incluir **REDEX** como tercer negocio del ecosistema.
- **Dos casos de éxito reales** para reemplazar los ilustrativos.
- **Ticket promedio:** el deck da `$5.000` / `$2.500` en la sección de eCommerce y `$4.5k` / `$2k` en
  la de propuesta de valor. Confirmar cuál se publica.
- **Autorización de las marcas** que aparezcan en mockups y casos (ver la sección 4).
- **Datos de contacto y redes sociales** para el footer.
- **Clave de Web3Forms** y casilla de destino de los leads.
- **Dominio final**, para el `site` de Astro, el canonical y el sitemap.
