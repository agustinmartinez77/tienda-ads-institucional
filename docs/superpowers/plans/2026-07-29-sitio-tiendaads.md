# Sitio web TiendaAds — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir el sitio one-page estático de TiendaAds, en Astro + Tailwind, publicable en GitHub Pages, con el catálogo interactivo de 27 formatos publicitarios, las métricas reales del ecosistema animadas y el formulario de contacto operativo.

**Architecture:** Astro con salida estática y cero framework en el cliente. Todo el contenido editable vive tipado en `src/data/` y los componentes iteran sobre él; los datos se validan con tests de Vitest, que es donde está el riesgo real de error (cifras que no cierran, formatos incompletos). La interactividad son cuatro scripts vanilla acotados (revelar al scroll, contadores, filtros del media kit, formulario), cada uno con su apagado por `prefers-reduced-motion` donde corresponde. Las gráficas son SVG propio animado por CSS, sin librerías.

**Tech Stack:** Astro 5, Tailwind CSS 4 (vía `@tailwindcss/vite`), TypeScript, Vitest, Web3Forms, GitHub Actions + GitHub Pages. Python + PyMuPDF solo como herramienta de extracción de assets, fuera del build.

## Documentos de referencia (leer antes de empezar)

Este plan **no duplica el contenido del sitio**. El copy, las cifras y las especificaciones de los 27 formatos están, textuales y completos, en:

- **`docs/prompt-sitio-tiendaads.md`** — la especificación. Cada tarea de este plan referencia la sección que la define. Es la fuente de verdad para todo el texto, los números y las reglas de marca. Si el plan y la spec se contradicen, **manda la spec**.
- **`docs/anexo-claude-code.md`** — extracción de assets de los PDFs, mapeo página→formato, y la advertencia sobre marcas de terceros.

## Global Constraints

Aplican a **todas** las tareas. No se repiten en cada una.

- **Salida 100% estática.** Sin backend, sin serverless, sin base de datos. `output: 'static'`.
- **`base` configurable.** Toda ruta de asset y todo link interno resuelve contra `import.meta.env.BASE_URL`. El sitio tiene que funcionar en la raíz de un dominio y en un subdirectorio tipo `usuario.github.io/tiendaads/`.
- **Sin librerías pesadas.** Prohibido Three.js, GSAP, Lottie, Chart.js, Recharts, D3, AOS, Framer Motion. Animación con CSS, Web Animations API e `IntersectionObserver`. Gráficas con SVG escrito a mano.
- **Sin framework en el cliente.** Nada de React/Vue/Svelte. Astro entrega HTML; la interactividad va en scripts vanilla de un solo propósito.
- **Colores exactos:** azul `#0047BA`, coral `#F6323E`, azul profundo `#003A99`, azul medio `#4B86D8`, azul tinte `#E8F0FC`, coral tinte `#FFE8EA`, tinta `#101828`, gris `#667085`, off-white `#FBFAF8`, blanco `#FFFFFF`. Serie de gráficas en este orden: `#0047BA`, `#F6323E`, `#4B86D8`, `#FF8A93`, `#A7B8D6`, `#003A99`.
- **Coral solo como acento.** Nunca fondo de sección completa.
- **Logo intocable:** sin degradados, sin sombras, sin inclinar, sin aplastar, sin recolorear. Solo a color sobre blanco, o enteramente blanco sobre azul `#0047BA`.
- **Tipografía:** titulares `Bricolage Grotesque` 700–800 (fallback `Archivo Black`), cuerpo `Poppins` 400/500/600. `font-display: swap`. Solo los pesos que se usen.
- **Idioma:** español rioplatense con voseo. `lang="es-UY"`. Un solo idioma.
- **Copy textual.** Todo el texto sale de `docs/prompt-sitio-tiendaads.md`. Prohibido lorem ipsum, prohibido reescribir el copy del cliente, prohibido inventar cifras. Dato que falte va como `TODO` visible, nunca inventado.
- **Motion:** solo `transform` y `opacity`. Nunca animar `width`, `height`, `top` o `left`. `prefers-reduced-motion: reduce` apaga loops, parallax y contadores.
- **Accesibilidad:** contraste AA en todo texto, un solo `<h1>`, headings sin saltos, navegable por teclado de punta a punta, foco visible siempre (nunca `outline: none` sin reemplazo).
- **Archivos chicos.** Ningún componente pasa de ~200 líneas. Si crece, se parte.
- **Cero errores y cero warnings en consola. Cero 404.**
- **Sin trackers.** Nada de Google Analytics ni similar salvo pedido explícito.
- **Commits en español, formato Conventional Commits.** No pushear nunca sin autorización.

## Estructura de archivos

```
astro.config.mjs              Config: static, site, base por env, plugin de Tailwind
package.json                  Scripts: dev, build, preview, test
tsconfig.json                 Strict
vitest.config.ts              Entorno node, incluye tests/
.env.example                  PUBLIC_WEB3FORMS_KEY, SITE_URL, BASE_PATH
.gitignore                    node_modules, dist, .astro, .env, .tmp_extract
README.md                     Instalación, build, deploy, y dónde se edita cada dato
.github/workflows/deploy.yml  Build y publicación en GitHub Pages
tools/extraer-assets.py       Extracción one-shot de assets desde los PDFs

public/
  favicon.svg                 Isotipo (asterisco de cuatro pétalos)
  og-image.png                Imagen de compartir, 1200x630
  robots.txt
  img/marca/                  Logo en SVG, versiones color y blanca
  img/instore/                Fotos in-store extraídas, WebP 1x y 2x
  img/onsite/                 Capturas de app/web para los mockups, WebP
  img/casos/                  Evidencia del caso Avanti, WebP

src/
  styles/global.css           @theme de Tailwind con los tokens, fuentes, keyframes
  data/
    tipos.ts                  Tipos de todo el contenido. Sin lógica.
    metricas.ts               Ecosistema, audiencias, eCommerce, categorías, perfil
    formatos.ts               Los 27 formatos publicitarios
    casos.ts                  Caso Avanti + 2 ilustrativos
    navegacion.ts             Anclas del nav
    sitio.ts                  Meta, título, descripción, datos de contacto
  layouts/
    Base.astro                <html>, <head>, meta, JSON-LD, slots
  components/
    brand/
      Logo.astro              variante: 'color' | 'blanco'
      Isotipo.astro           SVG del asterisco, tamaño y color por prop
      Patron.astro            Trama ∧><, opacidad y animación por prop
      Blobs.astro             Formas orgánicas derivando
    ui/
      Boton.astro             variante: 'primario' | 'secundario' | 'fantasma'
      Chip.astro              variante: 'funnel' | 'canal' | 'resultado'
      Medidor.astro           Indicador de visibilidad/performance en 4 niveles
      Cifra.astro             Métrica grande con contador y etiqueta
      BadgeIlustrativo.astro  Marca visual de "Caso ilustrativo"
    layout/
      SaltarAlContenido.astro
      Nav.astro               Sticky, anclas, sección activa, menú mobile
      Footer.astro
    motion/
      Revelar.astro           Wrapper que anima la entrada al viewport
    charts/
      BarrasCategorias.astro  Mix de categorías, con toggle in-store / eCommerce
      AnillosConcentracion.astro  30% clientes → 87% facturación → 84% tickets
      BarrasSearch.astro      70/30 consideración vs conversión
      LineaGiroYTD.astro      Acumulado de −3% a +10% cruzando el cero
      MiniBarras.astro        Barras genéricas reutilizables para el desglose
    mediakit/
      FiltrosMediaKit.astro   Filtros por canal y funnel, estado en URL
      TarjetaFormato.astro
      DetalleFormato.astro    Panel/modal accesible con foco atrapado
      MockupOnsite.astro      Marco de celular/notebook con el aviso resaltado
      MockupInStore.astro     Foto del local con el soporte resaltado
    secciones/
      Hero.astro
      Nosotros.astro
      Audiencias.astro
      MediaKit.astro
      Resultados.astro
      Contacto.astro
    forms/
      FormularioContacto.astro
  scripts/
    revelar.ts                IntersectionObserver de entrada al viewport
    contador.ts               Animación de cifras, una sola vez
    nav-activa.ts             Sección activa en el nav
    filtros.ts                Filtrado del media kit + estado en URL
    detalle-formato.ts        Apertura/cierre del detalle, trampa de foco
    formulario.ts             Validación y envío a Web3Forms
  pages/
    index.astro               Ensambla las 6 secciones
    404.astro

tests/
  datos.test.ts               Integridad de datos: cantidades, unicidad, sumas
  formatos.test.ts            Validez del catálogo de 27 formatos
  casos.test.ts               Los totales de Avanti tienen que cerrar exactos
```

**Por qué así:** los datos se separan de la presentación porque el cliente va a editar cifras sin tocar markup, y porque las cifras son el único lugar del sitio donde un error silencioso es grave — de ahí que los tests apunten ahí y no a los componentes visuales, que se verifican mirándolos. Los scripts están sueltos y con un propósito cada uno para que se puedan cargar solo donde hacen falta y para que ninguno crezca.

---

### Task 1: Scaffold, tokens de marca y deploy

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `.gitignore`, `.env.example`
- Create: `src/styles/global.css`
- Create: `src/layouts/Base.astro`
- Create: `src/pages/index.astro`
- Create: `.github/workflows/deploy.yml`

**Interfaces:**
- Consumes: nada.
- Produces: `Base.astro` con props `{ titulo: string; descripcion: string }` y un `<slot />`. Las clases de Tailwind `bg-azul`, `bg-azul-profundo`, `bg-off-white`, `text-coral`, `text-tinta`, `text-gris`, `font-display`, `font-cuerpo` quedan disponibles para todas las tareas siguientes.

- [ ] **Step 1: Inicializar el proyecto Astro**

```bash
npm create astro@latest . -- --template minimal --no-install --no-git --skip-houston
npm install
npm install -D @tailwindcss/vite tailwindcss vitest
```

- [ ] **Step 2: Configurar Astro con base y site por variable de entorno**

`astro.config.mjs`:

```js
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: process.env.SITE_URL ?? 'https://tiendaads.uy',
  base: process.env.BASE_PATH ?? '/',
  output: 'static',
  trailingSlash: 'ignore',
  vite: { plugins: [tailwindcss()] },
});
```

- [ ] **Step 3: Definir los tokens de marca en `src/styles/global.css`**

Los valores van exactos, de las Global Constraints. Nada de aproximar.

```css
@import 'tailwindcss';

@theme {
  --color-azul: #0047ba;
  --color-azul-profundo: #003a99;
  --color-azul-medio: #4b86d8;
  --color-azul-tinte: #e8f0fc;
  --color-coral: #f6323e;
  --color-coral-tinte: #ffe8ea;
  --color-coral-medio: #ff8a93;
  --color-azul-gris: #a7b8d6;
  --color-tinta: #101828;
  --color-gris: #667085;
  --color-off-white: #fbfaf8;

  --font-display: 'Bricolage Grotesque', 'Archivo Black', system-ui, sans-serif;
  --font-cuerpo: 'Poppins', system-ui, sans-serif;
}

:root {
  color-scheme: light;
}

html {
  scroll-behavior: smooth;
}

body {
  background-color: var(--color-off-white);
  color: var(--color-tinta);
  font-family: var(--font-cuerpo);
  -webkit-font-smoothing: antialiased;
}

h1, h2, h3, .display {
  font-family: var(--font-display);
  line-height: 1.02;
  letter-spacing: -0.02em;
}

.cifra {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}

:focus-visible {
  outline: 3px solid var(--color-coral);
  outline-offset: 3px;
  border-radius: 2px;
}

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

- [ ] **Step 4: Crear `Base.astro` con las fuentes y el head mínimo**

Carga `Bricolage Grotesque` (700, 800) y `Poppins` (400, 500, 600) desde Google Fonts con `preconnect` y `display=swap`. Incluye `<html lang="es-UY">`, viewport, charset, `<title>` y meta description desde props. El SEO completo llega en la Task 14; acá va solo lo mínimo.

- [ ] **Step 5: Página índice provisoria y verificación del build**

`src/pages/index.astro` con `Base` y un `<h1>` que diga "TiendaAds" y un párrafo. Sirve para confirmar que las fuentes cargan y los colores existen.

Run: `npm run build`
Expected: build sin errores, `dist/index.html` generado.

- [ ] **Step 6: Verificar que funciona con base en subdirectorio**

Run: `BASE_PATH=/tiendaads/ npm run build`
Expected: build sin errores. Inspeccionar `dist/index.html` y confirmar que las rutas de CSS y fuentes arrancan con `/tiendaads/`.

- [ ] **Step 7: `.env.example` y `.gitignore`**

`.env.example`:

```
# Clave pública de Web3Forms para el formulario de contacto
PUBLIC_WEB3FORMS_KEY=
# URL final del sitio, para canonical y sitemap
SITE_URL=https://tiendaads.uy
# Subdirectorio de publicación. Dejar en / si va en la raíz del dominio.
BASE_PATH=/
```

`.gitignore`: `node_modules/`, `dist/`, `.astro/`, `.env`, `.tmp_extract/`.

- [ ] **Step 8: Workflow de GitHub Pages**

`.github/workflows/deploy.yml`: dispara en push a `main` y manual. Node 20, `npm ci`, `npm run build` con `BASE_PATH` y `SITE_URL` desde variables del repo y `PUBLIC_WEB3FORMS_KEY` desde secrets, `actions/upload-pages-artifact@v3` sobre `dist/`, `actions/deploy-pages@v4`. Permisos `pages: write` e `id-token: write`.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "chore: scaffold Astro + Tailwind con tokens de marca y deploy a Pages"
```

---

### Task 2: Activos de marca (logo, isotipo, patrón)

**Files:**
- Create: `tools/extraer-assets.py`
- Create: `public/img/marca/logo-color.svg`, `public/img/marca/logo-blanco.svg`, `public/favicon.svg`
- Create: `src/components/brand/Logo.astro`, `Isotipo.astro`, `Patron.astro`, `Blobs.astro`

**Interfaces:**
- Consumes: tokens de color de la Task 1.
- Produces:
  - `<Logo variante="color" | "blanco" alto={number} />` — por defecto `variante="color"`, `alto={32}`.
  - `<Isotipo tamano={number} color={string} girando={boolean} />` — `girando` lo usa el estado "enviando" del formulario en la Task 13.
  - `<Patron opacidad={number} animado={boolean} clase={string} />` — se usa como fondo en Hero, Audiencias y Contacto.
  - `<Blobs cantidad={number} paleta={'azul'|'coral'|'mixta'} />`

- [ ] **Step 1: Escribir la herramienta de extracción**

`tools/extraer-assets.py`, ejecutable a mano una sola vez. Renderiza páginas y extrae imágenes embebidas. Verificado en este entorno: `pdftotext` existe, `pdftoppm` **no**, PyMuPDF sí (`python -m pip install pymupdf`).

```python
"""Extrae assets de los PDFs de resources/ a .tmp_extract/ para curado manual.
Uso: python tools/extraer-assets.py
No corre en el build. Los assets finales se curan a mano y van a public/img/.
"""
import os
import fitz

SALIDA = '.tmp_extract'
MARCA = 'resources/TI_Tienda_Ads_Logo_ManualDeMarca.pdf'
DECK = 'resources/Publicis - Tienda Ads Jul 26.pptx.pdf'
REPORTE = 'resources/Avanti Reporte de campaña Doble Bolsa- Jun 26.pptx.pdf'

# Página del deck -> nombre de archivo. Mapeo verificado en docs/anexo-claude-code.md
ONSITE = {
    22: 'banner-home-slider', 23: 'banner-home-doble', 24: 'banner-home-triple',
    25: 'banner-home-fijo', 26: 'category-brand-home', 27: 'brand-shelf-home',
    28: 'category-brand-tree', 29: 'banner-categoria', 30: 'first-position',
    31: 'search', 33: 'banner-search', 34: 'landing', 35: 'check-out',
    36: 'push-notification', 37: 'email-marketing', 38: 'flyers',
    39: 'sampling', 40: 'bolsas-brandeadas', 41: 'plataforma-data',
}
INSTORE = {
    51: 'pantallas-numeracion', 52: 'pantallas-verticales', 53: 'vidrieras',
    54: 'cubre-alarmas', 55: 'estandartes', 56: 'saliente-caja',
    57: 'carpa-cinta', 58: 'tienda-radio',
}


def renderizar(pdf, paginas, destino, dpi=150):
    os.makedirs(destino, exist_ok=True)
    doc = fitz.open(pdf)
    for numero, nombre in paginas.items():
        doc[numero - 1].get_pixmap(dpi=dpi).save(f'{destino}/{nombre}.png')
    doc.close()


def extraer_embebidas(pdf, paginas, destino, ancho_min=500, alto_min=500):
    """Saca las imágenes embebidas grandes: fotos y capturas en resolución original."""
    os.makedirs(destino, exist_ok=True)
    doc = fitz.open(pdf)
    for numero, nombre in paginas.items():
        pagina = doc[numero - 1]
        for i, info in enumerate(pagina.get_images(full=True)):
            pix = fitz.Pixmap(doc, info[0])
            if pix.width < ancho_min or pix.height < alto_min:
                continue
            if pix.n > 4:
                pix = fitz.Pixmap(fitz.csRGB, pix)
            pix.save(f'{destino}/{nombre}-{i}.png')
    doc.close()


if __name__ == '__main__':
    renderizar(MARCA, {n: f'marca-p{n}' for n in range(1, 8)}, f'{SALIDA}/marca', dpi=300)
    renderizar(DECK, ONSITE, f'{SALIDA}/onsite')
    renderizar(DECK, INSTORE, f'{SALIDA}/instore')
    extraer_embebidas(DECK, INSTORE, f'{SALIDA}/instore-fotos')
    extraer_embebidas(DECK, ONSITE, f'{SALIDA}/onsite-capturas', 600, 900)
    renderizar(REPORTE, {n: f'evidencia-p{n}' for n in range(3, 12)}, f'{SALIDA}/casos')
    print('Listo. Curar a mano desde', SALIDA)
```

- [ ] **Step 2: Correr la extracción y mirar el manual de marca**

Run: `python tools/extraer-assets.py`
Después leer las 7 páginas de `.tmp_extract/marca/` con la herramienta Read. Son imágenes: el PDF del manual **no tiene capa de texto**. Confirmar visualmente el logotipo, el asterisco de cuatro pétalos, la trama `∧ > ∧ <` y la lista de usos incorrectos antes de dibujar nada.

- [ ] **Step 3: Vectorizar el logo**

Redibujar el logotipo como SVG: "Tienda" en geométrica bold, "Ads" en el mismo peso pero con trazo fino/outline, y el remate de cuatro pétalos arriba a la derecha en coral. Exportar dos variantes:

- `logo-color.svg` — azul `#0047BA` + pétalos coral `#F6323E`.
- `logo-blanco.svg` — todo `#FFFFFF`, incluidos los pétalos.

Comparar contra `.tmp_extract/marca/marca-p1.png` y `marca-p2.png` hasta que coincida. Si la vectorización no alcanza fidelidad aceptable, usar el bitmap extraído a máxima resolución exportado a WebP 2x — pero **nunca** aproximarlo con una fuente cualquiera y llamarlo logo.

- [ ] **Step 4: Isotipo y favicon**

`Isotipo.astro`: SVG limpio del asterisco de cuatro pétalos (ocho puntas redondeadas radiales, según `marca-p7.png`), con `currentColor` para poder teñirlo. La prop `girando` agrega una rotación en loop, desactivada por `prefers-reduced-motion`. El mismo SVG va a `public/favicon.svg`, en azul sobre transparente.

- [ ] **Step 5: Patrón de marca en SVG**

`Patron.astro`: un `<pattern>` SVG que repite `∧ > ∧ <` en filas alternadas y desfasadas, trazo fino en `currentColor`. Props: `opacidad` (default `0.08`), `animado` (deriva lenta e infinita por `transform: translate`), `clase`. Con `prefers-reduced-motion` queda estático. Reconstruido, no el bitmap: hay que poder teñirlo y animarlo.

- [ ] **Step 6: Blobs**

`Blobs.astro`: 2 a 4 formas orgánicas SVG con `border-radius` irregular, en azules y coral, `position: absolute`, derivando en loop con distinta duración y desfase. `aria-hidden="true"`. Con `prefers-reduced-motion` quedan quietas.

- [ ] **Step 7: Página de prueba visual**

Poner los cuatro componentes en `index.astro` sobre fondo blanco y sobre fondo azul. Levantar el dev server y mirarlo en el navegador.

Verificar: el logo se lee nítido a 24 px y a 200 px de alto; la versión blanca sobre azul `#0047BA` no pierde los pétalos; el patrón se lee como trama y no como ruido; el favicon aparece en la pestaña.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: activos de marca (logo, isotipo, patrón, blobs) y herramienta de extracción"
```

---

### Task 3: Datos tipados y tests de integridad

Es la tarea donde el TDD paga de verdad: acá viven las cifras reales y un error silencioso es grave.

**Files:**
- Create: `src/data/tipos.ts`, `metricas.ts`, `formatos.ts`, `casos.ts`, `navegacion.ts`, `sitio.ts`
- Create: `tests/datos.test.ts`, `tests/formatos.test.ts`, `tests/casos.test.ts`
- Create: `vitest.config.ts`
- Modify: `package.json` (script `test`)

**Interfaces:**
- Consumes: nada.
- Produces los tipos y las constantes que consumen las Tasks 6 a 12:

```ts
// src/data/tipos.ts
export type EtapaFunnel = 'awareness' | 'consideracion' | 'conversion' | 'fidelizacion';
export type Canal = 'onsite' | 'directa' | 'instore' | 'data';
export type Nivel = 'baja' | 'media' | 'medio-alta' | 'alta' | 'muy-alta';

export interface Formato {
  id: string;                    // slug estable, se usa en la URL y en el CTA precargado
  nombre: string;
  canal: Canal;
  ubicacion: string;
  descripcion: string;
  visibilidad?: Nivel;
  performance?: Nivel;
  impresionesMes?: number;       // impresiones estimadas por mes
  ctrEsperado?: string;          // texto tal como está en el deck, ej. '3 a 4%'
  disponibilidad?: string;
  medidaWeb?: string;
  medidaMobile?: string;
  comercializacion?: string;
  segmentacion?: string[];
  resultados?: string[];
  funnel: EtapaFunnel[];         // array, no string: un formato puede estar en varias etapas
  mockup: { tipo: 'onsite' | 'instore' | 'ilustracion'; imagen?: string; };
}

export interface DesgloseFormato {
  formato: string;
  impresiones: number;
  clicks: number;
  ctr: number;                   // en porcentaje, ej. 0.23
}

export interface Caso {
  id: string;
  marca: string;
  campana: string;
  categoria: string;
  periodo: string;
  objetivo: string;
  impresiones: number;
  clicks: number;
  ctr: number;
  resumen: string;
  desglose: DesgloseFormato[];
  ilustrativo: boolean;          // true => badge visible + peso visual menor
}
```

- [ ] **Step 1: Configurar Vitest**

`vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
```

Agregar a `package.json`: `"test": "vitest run"`.

- [ ] **Step 2: Escribir los tests del catálogo de formatos, antes de los datos**

`tests/formatos.test.ts`:

```ts
import { describe, expect, test } from 'vitest';
import { formatos } from '../src/data/formatos';
import type { Canal, EtapaFunnel } from '../src/data/tipos';

const CANALES: Canal[] = ['onsite', 'directa', 'instore', 'data'];
const ETAPAS: EtapaFunnel[] = ['awareness', 'consideracion', 'conversion', 'fidelizacion'];

describe('catálogo de formatos', () => {
  test('hay exactamente 27 formatos', () => {
    expect(formatos).toHaveLength(27);
  });

  test('la distribución por canal es 13 onsite, 5 directa, 8 instore, 1 data', () => {
    const porCanal = (c: Canal) => formatos.filter((f) => f.canal === c).length;
    expect(porCanal('onsite')).toBe(13);
    expect(porCanal('directa')).toBe(5);
    expect(porCanal('instore')).toBe(8);
    expect(porCanal('data')).toBe(1);
  });

  test('los ids son únicos y son slugs', () => {
    const ids = formatos.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/);
  });

  test('todo formato tiene nombre, descripción y al menos una etapa de funnel válida', () => {
    for (const f of formatos) {
      expect(f.nombre.length).toBeGreaterThan(0);
      expect(f.descripcion.length).toBeGreaterThan(20);
      expect(f.funnel.length).toBeGreaterThan(0);
      for (const etapa of f.funnel) expect(ETAPAS).toContain(etapa);
      expect(CANALES).toContain(f.canal);
    }
  });

  test('la plataforma de data es transversal: está en las cuatro etapas', () => {
    const data = formatos.find((f) => f.canal === 'data');
    expect(data?.funnel).toHaveLength(4);
  });

  test('cada etapa del funnel tiene al menos un formato, para que ningún filtro quede vacío', () => {
    for (const etapa of ETAPAS) {
      expect(formatos.filter((f) => f.funnel.includes(etapa)).length).toBeGreaterThan(0);
    }
  });
});
```

- [ ] **Step 3: Correr los tests y verificar que fallan**

Run: `npm test`
Expected: FAIL — no existe `src/data/formatos.ts`.

- [ ] **Step 4: Escribir `tipos.ts` y `formatos.ts`**

Copiar `tipos.ts` del bloque de Interfaces de arriba, tal cual. Después cargar los 27 formatos desde las tablas de la sección **"Catálogo completo de formatos"** de `docs/prompt-sitio-tiendaads.md`, respetando la normalización de funnel definida ahí: `Performance` del deck equivale a `conversion`, y el formato transversal lleva las cuatro etapas.

Todo dato que en la tabla esté como `—` va como `undefined`, **no** como string vacío ni inventado.

- [ ] **Step 5: Correr los tests y verificar que pasan**

Run: `npm test`
Expected: PASS, los 6 tests de formatos.

- [ ] **Step 6: Escribir los tests del caso Avanti**

Es el test más valioso del plan: los totales del deck tienen que cerrar exactos contra el desglose por formato.

`tests/casos.test.ts`:

```ts
import { describe, expect, test } from 'vitest';
import { casos } from '../src/data/casos';

describe('casos de éxito', () => {
  const avanti = casos.find((c) => c.id === 'avanti');

  test('el caso Avanti existe y no está marcado como ilustrativo', () => {
    expect(avanti).toBeDefined();
    expect(avanti!.ilustrativo).toBe(false);
  });

  test('las impresiones del desglose suman el total reportado', () => {
    const suma = avanti!.desglose.reduce((a, f) => a + f.impresiones, 0);
    expect(suma).toBe(200403);
    expect(avanti!.impresiones).toBe(200403);
  });

  test('los clicks del desglose suman el total reportado', () => {
    const suma = avanti!.desglose.reduce((a, f) => a + f.clicks, 0);
    expect(suma).toBe(2197);
    expect(avanti!.clicks).toBe(2197);
  });

  test('el CTR declarado es coherente con impresiones y clicks', () => {
    const calculado = (avanti!.clicks / avanti!.impresiones) * 100;
    expect(Number(calculado.toFixed(1))).toBe(avanti!.ctr);
  });

  test('el CTR de cada formato del desglose es coherente con sus propias cifras', () => {
    for (const f of avanti!.desglose) {
      const calculado = (f.clicks / f.impresiones) * 100;
      expect(Math.abs(calculado - f.ctr)).toBeLessThan(0.1);
    }
  });

  test('el desglose tiene los 7 formatos de la campaña', () => {
    expect(avanti!.desglose).toHaveLength(7);
  });

  test('hay exactamente dos casos ilustrativos, y están marcados', () => {
    const ilustrativos = casos.filter((c) => c.ilustrativo);
    expect(ilustrativos).toHaveLength(2);
    for (const c of ilustrativos) expect(c.ilustrativo).toBe(true);
  });
});
```

- [ ] **Step 7: Correr y verificar que fallan**

Run: `npm test`
Expected: FAIL — no existe `src/data/casos.ts`.

- [ ] **Step 8: Escribir `casos.ts`**

Cargar el caso Avanti con las cifras de la sección **"Resultados / Casos de éxito"** de la spec: 200.403 impresiones, 2.197 clicks, CTR 1,1%, y el desglose de 7 formatos. Después los dos casos ilustrativos, con `ilustrativo: true`, marca genérica y métricas plausibles dentro de los rangos de CTR reales del catálogo. Arriba de cada uno, el comentario `// TODO cliente: reemplazar por caso real`.

- [ ] **Step 9: Correr y verificar que pasan**

Run: `npm test`
Expected: PASS. Si el CTR total no cierra, el error está en los datos, no en el test: `2197 / 200403 * 100 = 1.096…`, que redondeado a un decimal da `1.1`.

- [ ] **Step 10: Escribir el test de métricas**

`tests/datos.test.ts`:

```ts
import { describe, expect, test } from 'vitest';
import { ecosistema, ecommerce, perfil, segmentos, categorias } from '../src/data/metricas';

describe('métricas del ecosistema', () => {
  test('las cifras ancla del hero son las del deck', () => {
    expect(ecosistema.clientesIdentificados).toBe(600_000);
    expect(ecosistema.ticketsAnuales).toBe(12_000_000);
    expect(ecosistema.sucursales).toBe(20);
    expect(ecommerce.sesiones2025).toBe(20_000_000);
  });

  test('la concentración RFM 4 y 5 es 30 / 87 / 84', () => {
    expect(ecosistema.concentracion).toEqual({ clientes: 30, facturacion: 87, tickets: 84 });
  });

  test('la concentración en eCommerce es 25 / 75 / 79', () => {
    expect(ecommerce.concentracion).toEqual({ clientes: 25, facturacion: 75, tickets: 79 });
  });

  test('hay dos distribuciones de categorías y cada una suma cerca de 100', () => {
    // El deck redondea: la de eCommerce suma 96 y la de in-store suma 100.
    expect(Object.keys(categorias)).toEqual(['ecommerce', 'instore']);
    for (const serie of Object.values(categorias)) {
      const suma = serie.reduce((a, c) => a + c.valor, 0);
      expect(suma).toBeGreaterThanOrEqual(95);
      expect(suma).toBeLessThanOrEqual(101);
    }
  });

  test('los cortes de edad de eCommerce suman 100', () => {
    const suma = ecommerce.edad.reduce((a, c) => a + c.valor, 0);
    expect(suma).toBe(100);
  });

  test('el perfil y los segmentos de ejemplo están cargados', () => {
    expect(perfil.abc1).toBe(65);
    expect(perfil.montevideo).toBe(75);
    expect(perfil.entre35y54).toBe(42);
    expect(segmentos.length).toBeGreaterThanOrEqual(6);
  });

  test('ninguna métrica numérica quedó en cero, null o NaN', () => {
    const numeros = [
      ...Object.values(ecosistema).filter((v) => typeof v === 'number'),
      ...Object.values(ecommerce).filter((v) => typeof v === 'number'),
      ...Object.values(perfil).filter((v) => typeof v === 'number'),
    ] as number[];
    expect(numeros.length).toBeGreaterThan(0);
    for (const n of numeros) {
      expect(Number.isFinite(n)).toBe(true);
      expect(n).toBeGreaterThan(0);
    }
  });
});
```

- [ ] **Step 11: Escribir `metricas.ts`, `navegacion.ts` y `sitio.ts`**

`metricas.ts` con todas las cifras de la sección **"Audiencias & 1st Party Data"** de la spec. `navegacion.ts` con las cuatro anclas (`Nosotros`, `Audiencias`, `Media Kit`, `Resultados`). `sitio.ts` con título, descripción y un `TODO` explícito donde falten datos de contacto.

- [ ] **Step 12: Correr toda la suite y commitear**

Run: `npm test`
Expected: PASS, todos los archivos.

```bash
git add -A
git commit -m "feat: datos tipados del sitio con tests de integridad de cifras"
```

---

### Task 4: Primitivas de motion

**Files:**
- Create: `src/scripts/revelar.ts`, `src/scripts/contador.ts`
- Create: `src/components/motion/Revelar.astro`
- Create: `src/components/ui/Cifra.astro`

**Interfaces:**
- Consumes: tokens de la Task 1.
- Produces:
  - `<Revelar retraso={number} desde={'abajo'|'izquierda'|'derecha'|'escala'}><slot /></Revelar>` — envuelve cualquier contenido y lo anima al entrar al viewport.
  - `<Cifra valor={number} sufijo={string} prefijo={string} etiqueta={string} decimales={number} />` — cuenta desde 0 al entrar en pantalla, una sola vez.
  - `revelar.ts` y `contador.ts` se importan una vez desde `index.astro` y actúan sobre `[data-revelar]` y `[data-contador]`. Todas las tareas siguientes usan estos dos componentes en lugar de escribir animaciones de entrada propias.

- [ ] **Step 1: Escribir `revelar.ts`**

`IntersectionObserver` con `threshold: 0.15` y `rootMargin: '0px 0px -10% 0px'` sobre `[data-revelar]`: agrega la clase `.visible` y deja de observar (una sola vez). Si `matchMedia('(prefers-reduced-motion: reduce)').matches`, marca todo como `.visible` de entrada y no crea el observer.

- [ ] **Step 2: Escribir `contador.ts`**

Observer sobre `[data-contador]`. Al entrar, lee `data-valor`, `data-decimales` y anima de 0 al valor con `requestAnimationFrame`, easing `easeOutCubic`, entre 1200 y 1800 ms según la magnitud. Formatea con `Intl.NumberFormat('es-UY')`. Con `prefers-reduced-motion`, escribe el valor final directo y sale.

**Regla contra el salto de layout:** el elemento renderiza el valor final en el HTML y el script arranca desde 0 recién cuando se activa. Así el ancho ya está reservado y, sin JavaScript, el número correcto igual se ve. No usar un `0` en el markup.

- [ ] **Step 3: Escribir `Revelar.astro` y `Cifra.astro`**

`Revelar.astro`: un `<div data-revelar data-desde={desde} style={`--retraso: ${retraso}ms`}>` con `<slot />`, más el CSS de las cuatro variantes (opacidad 0 y `translate`/`scale` inicial, y la transición al estado `.visible` con `transition-delay: var(--retraso)`).

`Cifra.astro`: el número con clase `.cifra` y `data-contador`, más la etiqueta. Prefijo y sufijo fuera del span animado.

- [ ] **Step 4: Verificar en el navegador**

Poner en `index.astro` un bloque con cuatro `Cifra` (600000, 12000000, 20, 20000000) y varios `Revelar` con distintos retrasos. Levantar el dev server y mirarlo.

Verificar: los números cuentan una sola vez, con separador de miles en formato uruguayo; no hay salto de layout al arrancar; scrollear para arriba y para abajo no reinicia la animación; los retrasos escalonan.

- [ ] **Step 5: Verificar el apagado por reduced-motion**

En DevTools, Rendering → Emulate CSS `prefers-reduced-motion: reduce`, y recargar.
Expected: los números aparecen ya en su valor final, sin contar; los `Revelar` se ven completos desde el arranque; nada animando.

- [ ] **Step 6: Verificar sin JavaScript**

Desactivar JS en DevTools y recargar.
Expected: todos los números y contenidos se ven, en su valor final. El sitio es legible sin JS.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: primitivas de motion (revelar al scroll y contadores) con apagado por reduced-motion"
```

---

### Task 5: Navegación, footer y accesos

**Files:**
- Create: `src/components/layout/Nav.astro`, `Footer.astro`, `SaltarAlContenido.astro`
- Create: `src/components/ui/Boton.astro`
- Create: `src/scripts/nav-activa.ts`
- Modify: `src/layouts/Base.astro`, `src/pages/index.astro`

**Interfaces:**
- Consumes: `<Logo />` e `<Isotipo />` (Task 2), `navegacion.ts` y `sitio.ts` (Task 3).
- Produces: `<Boton variante={'primario'|'secundario'|'fantasma'} href={string} tipo={'button'|'submit'}>` — lo usan las Tasks 6, 10 y 13. El `<main id="contenido">` queda definido en `index.astro` como destino del salto.

- [ ] **Step 1: `SaltarAlContenido.astro` y `Boton.astro`**

El salto es un link a `#contenido`, oculto visualmente y visible al recibir foco (posición absoluta, no `display: none`). El botón primario es coral con texto blanco (verificar contraste AA), el secundario tiene borde y se rellena en hover, el fantasma es solo texto con subrayado animado. Todos con `:focus-visible` heredado y área táctil mínima de 44 px.

- [ ] **Step 2: `Nav.astro`**

Sticky arriba. Logo a la izquierda (variante según el fondo), las cuatro anclas de `navegacion.ts` al centro, y un `Boton` primario `Quiero anunciar` que apunta a `#contacto` a la derecha. En mobile, botón hamburguesa que abre un panel a pantalla completa con `aria-expanded`, `aria-controls`, cierre con `Escape` y foco atrapado mientras está abierto.

- [ ] **Step 3: `nav-activa.ts`**

`IntersectionObserver` sobre las secciones; marca el link correspondiente con `aria-current="true"` y una clase de estado. Al scrollear, el nav gana fondo sólido y sombra sutil (transición de `background-color` y `box-shadow`, no de layout).

- [ ] **Step 4: `Footer.astro`**

Fondo azul `#0047BA`, logo blanco, links a las secciones, link a Tienda Inglesa, y espacio para redes. Donde falte información real, `<!-- TODO cliente: redes, dirección, teléfono de contacto comercial -->`. **No inventar datos de contacto.**

- [ ] **Step 5: Verificar navegación por teclado**

Con el dev server abierto, recorrer solo con teclado desde la carga.
Expected: el primer `Tab` revela "Saltar al contenido"; `Enter` mueve el foco al `<main>`; todos los links del nav son alcanzables con foco visible; en mobile el menú abre con `Enter`, atrapa el foco, cierra con `Escape` y devuelve el foco al botón hamburguesa.

- [ ] **Step 6: Verificar contraste**

Medir con DevTools el coral `#F6323E` con texto blanco, el blanco sobre azul `#0047BA`, y el gris `#667085` sobre off-white `#FBFAF8`.
Expected: todos ≥ 4.5:1 en texto normal. Si el coral con blanco no llega, oscurecer **solo el fondo del botón** para el estado de texto, sin tocar el color de marca en su uso gráfico, y documentarlo en el README.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: nav sticky con sección activa, footer y salto al contenido"
```

---

### Task 6: Sección Hero

**Files:**
- Create: `src/components/secciones/Hero.astro`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: `Logo`, `Patron`, `Blobs`, `Revelar`, `Cifra`, `Boton`, y `metricas.ts`.
- Produces: la sección `#inicio` con el único `<h1>` del sitio.

Copy y cifras: sección **"1. Hero"** de `docs/prompt-sitio-tiendaads.md`. Textual, sin reescribir.

- [ ] **Step 1: Estructura y tipografía**

Fondo azul profundo con `<Patron animado />` y `<Blobs paleta="coral" />` detrás. El `<h1>` es el titular completo de la spec, con `clamp(2.5rem, 7vw, 8rem)`, `line-height: 0.98`, y **"en el momento exacto en que deciden qué comprar"** destacado — coral o subrayado a mano alzada en SVG. La bajada en Poppins, ancho máximo de ~60 caracteres. Los dos `Boton` debajo.

- [ ] **Step 2: Entrada escalonada del titular**

Partir el `<h1>` en líneas o palabras, cada una envuelta en un `<span>` con `--retraso` de 60 a 80 ms de diferencia. **El texto tiene que quedar en un solo `<h1>` accesible**: no partir en varios headings ni meter texto en pseudo-elementos, que los lectores de pantalla no leen.

- [ ] **Step 3: Banda de cifras ancla**

Cuatro `Cifra` debajo del pliegue: 600 mil clientes identificados, 12 millones de tickets anuales, 20 sucursales, 20 millones de sesiones en eCommerce. Con `Isotipo` como separador entre ellas.

- [ ] **Step 4: Verificar en tres anchos**

Screenshots a 360, 768 y 1440 px, y mirarlas de verdad.
Expected: sin scroll horizontal en 360; el titular no se corta ni desborda; las cuatro cifras se apilan legibles en mobile; el logo blanco sobre azul mantiene el contraste; el patrón no compite con el texto.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: sección hero con titular animado y cifras ancla"
```

---

### Task 7: Sección Nosotros / El ecosistema

**Files:**
- Create: `src/components/secciones/Nosotros.astro`
- Create: `src/components/ui/TarjetaPilar.astro`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: `Revelar`, `Isotipo`, `Cifra`, `metricas.ts`.
- Produces: la sección `#nosotros`.

Copy: sección **"2. Nosotros / El ecosistema"** de la spec, incluida la tabla de los cinco pilares.

- [ ] **Step 1: Bloque de texto principal**

Los dos párrafos de la spec, con jerarquía: el primero grande, el segundo como apoyo. Fondo off-white.

- [ ] **Step 2: Los cinco pilares**

`TarjetaPilar.astro` con título, desarrollo y un ícono SVG **dibujado a mano** (nada de librerías de íconos, nada de emoji). Grid responsivo, entrada escalonada con `Revelar`. Hover: la tarjeta se levanta y rota 1–2°, y el ícono reacciona.

- [ ] **Step 3: Tarjetas de los negocios**

**Tienda Inglesa** con sus métricas reales. **Tienda Farma** nombrada, con tratamiento más sobrio, sin cifras, con `<!-- TODO cliente: métricas de Tienda Farma -->` y la línea "Alcance y métricas de Tienda Farma disponibles a pedido". **No inventar nada para Farma.**

- [ ] **Step 4: Frase de cierre a toda pantalla**

"Tienda Ads genera influencia directa sobre la compra real." Tipografía enorme sobre azul, con el patrón detrás. Es una pausa visual antes de la sección de data.

- [ ] **Step 5: Verificar**

Screenshots a 360, 768 y 1440. Confirmar que la grilla de pilares no deja una tarjeta huérfana en tablet, que la jerarquía de headings sigue sin saltos (`h2` de sección, `h3` en pilares) y que Tienda Farma no muestra ninguna cifra.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: sección nosotros con pilares y ecosistema"
```

---

### Task 8: Gráficas SVG animadas

**Files:**
- Create: `src/components/charts/AnillosConcentracion.astro`, `BarrasCategorias.astro`, `BarrasSearch.astro`, `LineaGiroYTD.astro`, `MiniBarras.astro`

**Interfaces:**
- Consumes: `Revelar`, tokens de color, `metricas.ts`.
- Produces las cinco gráficas que consumen las Tasks 9, 10 y 12:
  - `<AnillosConcentracion clientes={30} facturacion={87} tickets={84} titulo={string} />`
  - `<BarrasCategorias series={{ etiqueta: string; datos: {nombre: string; valor: number}[] }[]} />` — con dos series muestra un toggle animado.
  - `<BarrasSearch consideracion={number} conversion={number} totalConsideracion={number} totalConversion={number} />`
  - `<LineaGiroYTD desde={-3} hasta={10} />`
  - `<MiniBarras datos={{nombre: string; valor: number; destacado?: boolean}[]} maximo={number} sufijo={string} />`

- [ ] **Step 1: `AnillosConcentracion`**

Tres anillos concéntricos o en fila. Cada uno se traza animando `stroke-dasharray` de 0 al porcentaje, con stagger de 80 ms, disparado por `Revelar`. El porcentaje central usa `Cifra`. La brecha entre 30% y 87% tiene que leerse de un golpe: es el argumento de venta más fuerte del sitio.

**Accesibilidad de gráficas (aplica a las cinco):** `role="img"` con `aria-label` que enuncie el dato completo en palabras, más una tabla o lista visualmente oculta con los valores. Un lector de pantalla tiene que poder acceder a los números, no solo al dibujo.

- [ ] **Step 2: `BarrasCategorias` con toggle**

Barras horizontales que crecen desde la base con `transform: scaleX` y `transform-origin: left`, stagger de 80 ms. Con dos series, un toggle in-store / eCommerce que hace transicionar las barras entre valores en ~400 ms. El contraste entre los dos canales es en sí mismo un insight: que se note el cambio.

- [ ] **Step 3: `BarrasSearch`**

Dos barras, 70% consideración y 30% conversión, con los totales de búsquedas (~75.000 y ~5.000) como anotación. Con el texto de la spec que explica por qué esa asimetría es oportunidad para el anunciante.

- [ ] **Step 4: `LineaGiroYTD`**

Una línea que se dibuja de izquierda a derecha animando `stroke-dasharray`, arranca en −3%, cruza el cero y termina en +10%. El eje cero marcado. El tramo negativo en gris y el positivo en coral, con el punto final destacado. Es la imagen más persuasiva del sitio: que el cruce se lea claro.

- [ ] **Step 5: `MiniBarras`**

Barras genéricas para el desglose por formato del caso Avanti. Prop `destacado` para resaltar la fila de First Position, que aportó el 61% de los clicks.

- [ ] **Step 6: Verificar las cinco en el navegador**

Ponerlas todas en `index.astro`. Verificar: se dibujan al entrar en pantalla y no antes; son legibles a 360 px (las etiquetas no se solapan ni se cortan); con `prefers-reduced-motion` aparecen completas y estáticas; sin JS se ven completas; el `aria-label` de cada una enuncia el dato.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: gráficas SVG animadas sin librerías externas"
```

---

### Task 9: Sección Audiencias & 1st Party Data

**Files:**
- Create: `src/components/secciones/Audiencias.astro`
- Create: `src/components/ui/Marquee.astro`, `src/components/ui/MockupDashboard.astro`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: las cinco gráficas de la Task 8, `Cifra`, `Revelar`, `Chip`, `Patron`, `metricas.ts`.
- Produces: la sección `#audiencias`.

Todas las cifras salen de la sección **"3. Audiencias & 1st Party Data"** de la spec. Son reales: no redondear, no "mejorar", no inventar.

- [ ] **Step 1: Datos concretos del ecosistema**

Los siete datos (600.000 clientes, 12.000.000 tickets, $30.000 por cliente, 20 tickets promedio, 4.000.000 visitas, 20 sucursales, mayor ticket del mercado) como `Cifra` en una grilla con entrada escalonada.

- [ ] **Step 2: El principio de concentración**

`AnillosConcentracion` con 30 / 87 / 84 para el total, y una segunda instancia con 25 / 75 / 79 para eCommerce. Titulado y explicado: es el dato estrella de la sección.

- [ ] **Step 3: Metodología RFM y ejes de segmentación**

Las tres variables (recencia, frecuencia, valor monetario) en tarjetas, con la cita de la spec sobre la metodología. Los ejes de segmentación como nube de `Chip` animada, y los segmentos de ejemplo ("fieles al perfume", cuidado capilar, cremas corporales, stockeo, coquetas, lookalikes) destacados: venden por lo específicos que son.

- [ ] **Step 4: Perfil, TOP y VIP**

Perfil (65% ABC1, 75% Montevideo / 25% Punta del Este y Atlántida, 42% entre 35 y 54, 58/42 por sexo). TOP (9%, 54.000) y VIP (2%, 10.000) con sus categorías preferidas y el dato de conversión a eCommerce (10% y 13%).

- [ ] **Step 5: eCommerce**

El 8% de las ventas totales, Top 5 de Uruguay, 20M sesiones, 460K órdenes, +25%, tickets $5.000 y $2.500, y los cortes por sexo y edad. Más `BarrasCategorias` con **las dos series** (eCommerce y in-store) y el toggle.

- [ ] **Step 6: `Marquee` de categorías**

Cinta horizontal en loop con Frescos, Almacén, Bebidas, Limpieza & Perfumería, Lácteos, Electros, Congelados, con `Isotipo` como separador. Duplicar el contenido para el loop continuo, animar con `transform: translateX`, pausar en hover y en foco, `aria-hidden="true"` (es decorativa: las categorías ya están en las gráficas). Detenida con `prefers-reduced-motion`.

- [ ] **Step 7: `MockupDashboard`**

Dashboard dibujado en SVG/CSS con gráficas animándose, listando lo que incluye la plataforma de data según la spec. Nada de captura real: es ilustrativo, y que se lea como tal.

- [ ] **Step 8: Verificar**

Screenshots a 360, 768 y 1440. Verificar: ninguna gráfica desborda; el toggle de categorías funciona con teclado (es un `<button>`, no un `<div>`); el marquee no genera scroll horizontal en el `<body>` (tiene que estar contenido con `overflow: hidden` en su wrapper); todas las cifras coinciden exactamente con la spec — revisarlas una por una contra el documento.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: sección audiencias con gráficas de concentración, segmentación y eCommerce"
```

---

### Task 10: Media Kit — catálogo y filtros

**Files:**
- Create: `src/components/secciones/MediaKit.astro`
- Create: `src/components/mediakit/FiltrosMediaKit.astro`, `TarjetaFormato.astro`
- Create: `src/components/ui/Chip.astro`, `Medidor.astro`
- Create: `src/components/ui/Funnel.astro`
- Create: `src/scripts/filtros.ts`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: `formatos.ts` y `tipos.ts` (Task 3), `BarrasSearch` (Task 8), `Revelar`, `Boton`.
- Produces: la sección `#media-kit`. Cada tarjeta expone `data-formato={id}`, `data-canal`, `data-funnel` (lista separada por espacios), que consume `filtros.ts` y, en la Task 11, `detalle-formato.ts`.

- [ ] **Step 1: `Funnel.astro`**

Las cuatro etapas (Awareness → Consideración → Conversión → Fidelización) como secuencia visual que se ilumina en cascada al entrar en pantalla y responde al hover. Con el texto explicativo del enfoque full funnel de la spec.

- [ ] **Step 2: `Chip.astro` y `Medidor.astro`**

`Chip`: variantes funnel (coral tinte), canal (azul tinte) y resultado (borde). `Medidor`: los niveles de visibilidad y performance como cuatro segmentos que se llenan según `baja | media | medio-alta | alta | muy-alta`, con `aria-label` que diga el nivel en palabras — **no** solo color, porque el nivel tiene que ser accesible sin distinguir tonos.

- [ ] **Step 3: `TarjetaFormato.astro`**

Nombre, chip de canal, chips de etapas de funnel, los dos `Medidor`, impresiones estimadas por mes si las tiene, y un botón `Ver detalle`. Hover con levantada y rotación mínima. La tarjeta entera es un `<button>` o tiene un botón claro dentro: **no** un `<div>` con `onclick`.

- [ ] **Step 4: `FiltrosMediaKit.astro`**

Dos grupos de botones: canal (Todos, Onsite / eCommerce, Comunicación directa, In-store, Data) y funnel (Todas, Awareness, Consideración, Conversión, Fidelización). Marcados con `aria-pressed`. Más el contador vivo "N formatos disponibles" con `aria-live="polite"`.

- [ ] **Step 5: `filtros.ts`**

Lee `?canal=` y `?funnel=` de la URL al cargar y aplica el estado inicial. Al filtrar, actualiza la URL con `history.replaceState` sin recargar ni saltar el scroll. El filtrado es por `data-canal` y `data-funnel`, combinando los dos criterios con AND. Salida y entrada de tarjetas con fade y desplazamiento — **nunca** un corte seco. Actualiza el contador. Si una combinación queda vacía, muestra un mensaje con un botón para limpiar filtros (aunque los tests de la Task 3 garantizan que ninguna etapa quede vacía, una combinación canal+etapa sí puede).

- [ ] **Step 6: Bloque de estrategia Search**

Dentro del Media Kit, `BarrasSearch` con el 70/30 y el texto de la spec.

- [ ] **Step 7: Verificar el filtrado**

Con el dev server: probar las cinco opciones de canal y las cinco de funnel, y combinaciones cruzadas.
Expected: el contador coincide con las tarjetas visibles; la URL refleja el estado; recargar mantiene el filtro; el reflow es animado; los filtros se operan con teclado y `aria-pressed` cambia; la distribución da 13 / 5 / 8 / 1 al filtrar solo por canal.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: catálogo de media kit con filtros combinables y estado en URL"
```

---

### Task 11: Media Kit — detalle y mockups animados

Es el pedido explícito del cliente: media kit "con movimiento, no estático, donde los usuarios puedan entender de forma real de qué formato estamos hablando en cada caso". No se puede recortar.

**Files:**
- Create: `src/components/mediakit/DetalleFormato.astro`, `MockupOnsite.astro`, `MockupInStore.astro`
- Create: `src/scripts/detalle-formato.ts`
- Create: `public/img/onsite/*.webp`, `public/img/instore/*.webp`
- Modify: `src/components/mediakit/TarjetaFormato.astro`

**Interfaces:**
- Consumes: `formatos.ts`, `Isotipo`, `Chip`, `Medidor`, `Boton`.
- Produces: un `<dialog>` por formato, o uno solo que se rellena por `id`. El CTA `Consultar por este formato` navega a `#contacto` y precarga el textarea; el contrato con la Task 13 es: **el script del detalle escribe en `sessionStorage` la clave `formato-consultado` con el nombre del formato, y `formulario.ts` la lee al inicializarse y la borra después de usarla.**

- [ ] **Step 1: Curar los assets**

Correr `tools/extraer-assets.py` si no se corrió. Del deck: las capturas de app/web de las páginas de formatos onsite (páginas 22-41) y las fotos in-store (páginas 51-58). Mapeo completo en `docs/anexo-claude-code.md`.

Recortar al contenido útil, convertir a WebP en 1x y 2x, y guardar con el `id` del formato como nombre de archivo.

- [ ] **Step 2: Neutralizar las marcas de terceros**

⚠️ Los mockups del deck tienen creatividades de **AXE**, **Nestlé** y **Sprite**. Ver la advertencia de la sección 4 de `docs/anexo-claude-code.md`.

Decisión por defecto: **conservar las fotos in-store** (el valor está en el soporte físico) y en los mockups onsite **reemplazar la creatividad de terceros por una pieza genérica de TiendaAds** en azul y coral con el isotipo. Dejar la lista de marcas que queden visibles documentada en el README, para que la decisión sea explícita y revisable.

- [ ] **Step 3: `MockupOnsite.astro`**

Marco de celular (y notebook donde aplique) **dibujado en CSS**, con la captura de pantalla adentro y un **resaltado animado** sobre la zona donde aparece el aviso: un contorno que pulsa, o un recorte que se ilumina mientras el resto se atenúa. Ese resaltado es el punto: es lo que hace que el usuario entienda de qué formato se habla.

- [ ] **Step 4: `MockupInStore.astro`**

La foto del local con el mismo tratamiento de resaltado sobre el soporte publicitario. `alt` descriptivo real ("Pantalla digital colgada sobre la línea de cajas de una sucursal de Tienda Inglesa"), `width`/`height` explícitos, `loading="lazy"`.

- [ ] **Step 5: `DetalleFormato.astro`**

`<dialog>` nativo con la descripción completa, disponibilidad, medidas web y mobile, impresiones estimadas por mes, CTR esperado si lo tiene, segmentación si la tiene, los resultados medibles como chips, el mockup animado, y el CTA `Consultar por este formato`.

- [ ] **Step 6: `detalle-formato.ts`**

Abre el `<dialog>` con `showModal()`, que ya da trampa de foco y cierre con `Escape` nativos. Al cerrar, devuelve el foco al botón que lo abrió. Al hacer clic en el CTA, guarda el nombre del formato en `sessionStorage` bajo `formato-consultado`, cierra el diálogo y navega a `#contacto`.

- [ ] **Step 7: Verificar accesibilidad del diálogo**

Expected: abre con teclado; el foco entra al diálogo y no se escapa con `Tab`; `Escape` cierra; al cerrar el foco vuelve al botón de origen; el fondo no scrollea mientras está abierto; en 360 px el diálogo cabe y su contenido scrollea internamente sin desbordar.

- [ ] **Step 8: Verificar los 27 mockups**

Abrir el detalle de los 27 formatos, uno por uno, y mirar cada mockup.
Expected: los 27 tienen mockup; el resaltado señala la ubicación correcta según la descripción del formato; ninguna imagen 404; ninguna creatividad de terceros quedó sin decisión explícita.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: detalle de formatos con mockups animados y assets extraídos"
```

---

### Task 12: Sección Resultados / Casos de éxito

**Files:**
- Create: `src/components/secciones/Resultados.astro`
- Create: `src/components/casos/CasoDestacado.astro`, `CasoIlustrativo.astro`
- Create: `src/components/ui/BadgeIlustrativo.astro`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: `casos.ts` (Task 3), `LineaGiroYTD` y `MiniBarras` (Task 8), `Cifra`, `Revelar`.
- Produces: la sección `#resultados`.

Contenido: sección **"5. Resultados / Casos de éxito"** de la spec.

- [ ] **Step 1: `CasoDestacado` — cabecera del caso Avanti**

Marca, campaña, categoría, período y objetivo. Las tres cifras de resumen (200.403 impresiones, 2.197 clicks, CTR 1,1%) como `Cifra` grandes.

- [ ] **Step 2: Impacto en negocio**

El párrafo de la spec, con **+190% vs. mes anterior** y **+65% vs. año anterior** destacados. Al lado, `LineaGiroYTD` con el giro de −3% a +10%.

- [ ] **Step 3: Desglose por formato**

Los 7 formatos con impresiones, clicks y CTR, como `MiniBarras` o tabla animada, ordenados por impresiones descendente. Fila de total. **Los datos se leen de `casos.ts`, no se re-escriben en el markup**: los tests de la Task 3 garantizan que cierran, y duplicarlos rompería esa garantía.

Destacar el insight: First Position aportó el 61% de los clicks con menos de un tercio de las impresiones.

- [ ] **Step 4: Evidencia visual**

Las capturas del reporte extraídas en `public/img/casos/`, mostrando el aviso de Avanti en su ubicación real. Valen más que una gráfica sola.

- [ ] **Step 5: `BadgeIlustrativo` y los dos casos ilustrativos**

Badge discreto pero legible que diga "Caso ilustrativo" — texto de verdad, no solo un color o un ícono. `CasoIlustrativo.astro` con menos peso visual que el destacado: tarjeta más chica, sin gráficas grandes. Renderizados desde los registros con `ilustrativo: true`.

- [ ] **Step 6: Verificar**

Expected: los totales en pantalla coinciden con `npm test` (correrlo de nuevo); el desglose suma 200.403 y 2.197 a la vista; los dos casos ilustrativos tienen el badge visible y claramente menos peso que Avanti; la línea del giro cruza el cero de forma legible en mobile.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: sección de resultados con el caso Avanti y casos ilustrativos marcados"
```

---

### Task 13: Sección Contacto y formulario

**Files:**
- Create: `src/components/secciones/Contacto.astro`, `src/components/forms/FormularioContacto.astro`
- Create: `src/components/ui/Pasos.astro`
- Create: `src/scripts/formulario.ts`
- Modify: `src/pages/index.astro`, `.env.example`, `README.md`

**Interfaces:**
- Consumes: `Boton`, `Isotipo`, `Patron`, y la clave `formato-consultado` de `sessionStorage` que escribe la Task 11.
- Produces: la sección `#contacto`.

- [ ] **Step 1: `Pasos.astro`**

Los tres pasos de la spec (contanos tu objetivo → armamos la propuesta a medida → lanzamos tu campaña) como secuencia que se completa al scrollear, con una línea que se dibuja entre ellos.

- [ ] **Step 2: Markup del formulario**

Campos Nombre, Marca, E-mail y Objetivo o comentario. Cada uno con `<label>` asociado (no placeholder como etiqueta), `required` donde corresponda, `type="email"`, `autocomplete` apropiado, y `aria-describedby` apuntando al contenedor de su mensaje de error.

Campos ocultos de Web3Forms: `access_key` con valor `import.meta.env.PUBLIC_WEB3FORMS_KEY`, `subject`, `from_name`, y el honeypot `botcheck` (oculto con CSS, nunca con `type="hidden"`, que los bots ignoran).

**La clave sale de variable de entorno. Nunca hardcodeada.** Si falta, el formulario muestra un aviso en desarrollo en lugar de fallar en silencio.

- [ ] **Step 3: `formulario.ts` — validación**

Validación en el `submit`: nombre y marca no vacíos, e-mail con formato válido, comentario con al menos 10 caracteres. Mensajes de error en español, insertados en el contenedor de cada campo, con `aria-invalid="true"` en el input y foco automático en el primer campo con error.

- [ ] **Step 4: `formulario.ts` — envío y estados**

`fetch` POST a `https://api.web3forms.com/submit` con `Content-Type: application/json`. Cuatro estados:

- **normal**
- **enviando** — botón deshabilitado, `<Isotipo girando />` visible, `aria-busy="true"`
- **éxito** — mensaje cálido en tono de marca, en la misma página, sin redirección; el formulario se reemplaza por la confirmación
- **error** — mensaje claro con la opción de reintentar, y sin perder lo que el usuario escribió

La zona de mensajes lleva `aria-live="polite"`.

- [ ] **Step 5: Precarga desde el Media Kit**

Al inicializar, `formulario.ts` lee `sessionStorage.getItem('formato-consultado')`; si hay valor, precarga el textarea con "Me interesa el formato {nombre}." y **borra la clave** para que no reaparezca en la próxima visita.

- [ ] **Step 6: Probar el envío de punta a punta**

Crear una cuenta de prueba en Web3Forms, poner la clave en `.env` local, y enviar el formulario de verdad.
Expected: el mail llega a la casilla; se ven los cuatro estados; el honeypot no rompe el envío legítimo.

- [ ] **Step 7: Probar la validación y la precarga**

Expected: enviar vacío muestra errores y mueve el foco al primer campo con error; un e-mail inválido se rechaza; un error de red muestra el estado de error sin perder los datos escritos; entrar desde el CTA de un formato precarga el textarea con el nombre correcto; recargar después no vuelve a precargar.

- [ ] **Step 8: Documentar en el README y commitear**

Cómo obtener la clave de Web3Forms, dónde ponerla en local y cómo cargarla como secret en GitHub Actions.

```bash
git add -A
git commit -m "feat: sección de contacto con formulario Web3Forms y precarga desde el media kit"
```

---

### Task 14: SEO, metadatos y documentación

**Files:**
- Create: `public/robots.txt`, `public/og-image.png`, `src/pages/404.astro`
- Modify: `src/layouts/Base.astro`, `astro.config.mjs`, `package.json`, `README.md`

**Interfaces:**
- Consumes: `sitio.ts` (Task 3).
- Produces: `Base.astro` con props ampliadas `{ titulo, descripcion, imagenOg?: string }`.

- [ ] **Step 1: Metadatos completos en `Base.astro`**

`<title>` y meta description propios, canonical resuelto contra `site`, Open Graph (`og:title`, `og:description`, `og:image`, `og:url`, `og:type`, `og:locale="es_UY"`), Twitter Card `summary_large_image`, y `theme-color` con el azul de marca.

- [ ] **Step 2: JSON-LD**

`Organization` con nombre "Tienda Ads", `url`, `logo`, `description`, y `parentOrganization` "Tienda Inglesa". Solo datos verificables: **sin teléfonos ni direcciones inventados**.

- [ ] **Step 3: Sitemap y robots**

Instalar `@astrojs/sitemap` y agregarlo a la config. `robots.txt` permitiendo todo y apuntando al sitemap.

- [ ] **Step 4: Imagen de compartir**

`og-image.png` de 1200×630: logo, el patrón de marca y una frase corta. Diseñada, no un screenshot recortado.

- [ ] **Step 5: Página 404**

Con la marca, un mensaje breve en tono de sitio y un link de vuelta al inicio. Que respete el `base`.

- [ ] **Step 6: README completo**

Instalación, `dev`, `build`, `preview`, `test`; configuración de la clave de Web3Forms; deploy en GitHub Pages y en servidor propio con `BASE_PATH`; **una tabla de "dónde se edita cada dato"** con la ruta de cada archivo de `src/data/` y qué contiene; la lista de pendientes del cliente (sección 6 de `docs/anexo-claude-code.md`); y la decisión que se tomó sobre las marcas de terceros.

- [ ] **Step 7: Verificar**

Run: `npm run build`
Expected: `dist/sitemap-index.xml` existe; el HTML tiene canonical, OG y JSON-LD; validar el JSON-LD en el validador de Schema.org; abrir `dist/404.html`.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: SEO, metadatos, sitemap y documentación del proyecto"
```

---

### Task 15: Verificación final contra los criterios de aceptación

No es una tarea de relleno: es donde se comprueba, con evidencia, cada uno de los 18 criterios de la spec. **Reportar números y observaciones reales, no afirmaciones.** Si un criterio no se cumple, decirlo.

**Files:**
- Modify: los que hagan falta según lo que aparezca.
- Create: `docs/verificacion.md` con los resultados.

- [ ] **Step 1: Build limpio en las dos configuraciones**

Run: `npm run build`
Run: `BASE_PATH=/tiendaads/ npm run build`
Expected: ambos sin errores ni warnings. Servir el segundo build en un subdirectorio y confirmar que no hay 404.

- [ ] **Step 2: Suite de tests**

Run: `npm test`
Expected: todos en verde. Anotar la cantidad de tests.

- [ ] **Step 3: Consola y red**

Recorrer la página entera en el navegador con la consola abierta.
Expected: cero errores, cero warnings, cero 404 en la pestaña Network.

- [ ] **Step 4: Responsive**

Screenshots a 360, 768, 1024, 1440 y 1920 px, de cada sección, y mirarlas.
Expected: sin scroll horizontal en el `<body>` en ningún ancho; tablas y grillas anchas scrollean dentro de su propio contenedor; nada de texto cortado ni superpuesto.

- [ ] **Step 5: Teclado y foco**

Recorrer todo el sitio solo con teclado.
Expected: salto al contenido funciona; foco visible en todo elemento interactivo; menú mobile y diálogos de formato atrapan el foco, cierran con `Escape` y lo devuelven al origen; ningún foco queda atrapado fuera de un diálogo.

- [ ] **Step 6: Reduced motion**

Emular `prefers-reduced-motion: reduce` y recorrer todo.
Expected: ningún loop (blobs, patrón, marquee, isotipo); ningún parallax; todos los números en su valor final; el sitio completamente legible y usable.

- [ ] **Step 7: Contraste**

Medir cada combinación de color efectivamente usada.
Expected: ≥ 4.5:1 en texto normal, ≥ 3:1 en texto grande. Documentar los valores medidos en `docs/verificacion.md`.

- [ ] **Step 8: Lighthouse**

Correr Lighthouse sobre el build de producción, en las cuatro categorías.
Expected: ≥ 90 en Performance, Accessibility, Best Practices y SEO. LCP < 2,5 s, CLS < 0,1. **Anotar los números obtenidos.** Si alguno no llega, identificar la causa concreta y arreglarla, no bajar la vara.

- [ ] **Step 9: Repaso de datos contra la spec**

Leer la spec y el sitio en paralelo, y verificar cifra por cifra: las del hero, las siete del ecosistema, las de concentración, el perfil, TOP y VIP, las de eCommerce, las dos distribuciones de categorías, las specs de los 27 formatos, y todo el caso Avanti.

Expected: coincidencia exacta. Cualquier `TODO` pendiente sigue visible y sin datos inventados.

- [ ] **Step 10: Revisar los 18 criterios de aceptación**

Recorrer la lista de la sección **"Criterios de aceptación"** de la spec, uno por uno, y volcar el resultado en `docs/verificacion.md`: cumplido, con qué evidencia, o no cumplido y por qué.

- [ ] **Step 11: Commit**

```bash
git add -A
git commit -m "docs: verificación final contra los criterios de aceptación"
```

- [ ] **Step 12: Cierre**

Presentar el resumen de verificación y **preguntar** si se quiere commit final, push de la rama y apertura de PR. No hacer ninguna de las tres sin autorización explícita.

---

## Notas de ejecución

- **Si el plan y `docs/prompt-sitio-tiendaads.md` se contradicen, manda la spec.** Este plan define orden y verificación, no contenido.
- **Ninguna cifra se inventa.** Dato que falte va como `TODO` visible. La lista de pendientes del cliente está en la sección 6 de `docs/anexo-claude-code.md`.
- **Las Tasks 6 a 12 se pueden reordenar** entre sí si conviene, pero todas dependen de las Tasks 1 a 5, y las 9, 10 y 12 dependen de la 8.
- **No pushear nunca sin autorización.** Los commits van a la rama `feat/sitio-web`.
