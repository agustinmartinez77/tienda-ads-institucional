# Rediseño comercial del sitio — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que quien evalúa Tienda Ads como medio entienda rápido su escala, su diferencial y la prueba de que funciona, y que la margarita se aplique con los colores institucionales.

**Architecture:** Sitio Astro estático, componentes `.astro` sin framework de UI. Todas las cifras se leen de `src/data/*.ts` — ninguna se tipea en un componente. Los cambios son de jerarquía y de datos estructurados, no estructurales: no se agregan secciones ni se cambia la paleta.

**Tech Stack:** Astro 5, Tailwind v4 (tokens en `@theme` dentro de `src/styles/global.css`), Vitest 3, TypeScript.

## Global Constraints

- **Ninguna cifra se tipea en un componente.** Fuente única: `src/data/metricas.ts` y `src/data/casos.ts`.
- **No inventar, no redondear, no "mejorar" números.** Si un dato falta, va un `TODO cliente` visible.
- **El calificador "casi" viaja con el número.** El reporte dice "casi un 190%"; mostrar "+190%" pelado es inflarlo.
- **Contraste AA obligatorio.** Coral `#F6323E` sobre azul mide 2.64:1 y NO se usa para texto. Gris `#667085` sobre `#E8F0FC` mide 4.34:1 y falla; sobre blanco mide 4.97:1 y pasa.
- **Colores institucionales de la margarita:** pétalos `#0047BA`, centro `#F6323E`. Sobre azul o imagen, todo `#FFFFFF`.
- **Agrupar varias `<Cifra />` con `flex flex-wrap`, nunca `grid-cols-N` de ancho fijo.** Un número de 10 dígitos excede el min-content de una pista angosta y desborda.
- **Gates que tienen que seguir verdes:** `npm test` (24/24 antes de empezar), `npm run typecheck` (`astro check`, 0 errores / 0 warnings / 0 hints), `npm run build`.
- **`src/pages/entrar.astro` es autocontenida a propósito** (estilos y script `is:inline`, isotipo duplicado). No agregarle imports que arrastren CSS externo: la allowlist de nginx es de una sola ruta y `tests/gate.test.ts` falla si el código de acceso aparece en el fuente.

---

### Task 1: Bicromía de la margarita, con la prop tipada

La causa raíz del feedback: `Isotipo.astro` aplica un único `fill` a los 9 paths, así que toda margarita del sitio sale monocroma. Y la prop `color` es un `string` libre que va crudo al `fill`, que es por donde entró un gris de UI. `Logo.astro`, que sí está tipado, nunca derivó.

**Files:**
- Modify: `src/components/brand/Isotipo.astro` (reescritura del bloque de props y del `<svg>`)
- Modify: `src/components/secciones/Hero.astro:100,104,108`
- Modify: `src/components/secciones/Nosotros.astro:97,111`
- Modify: `src/components/secciones/Audiencias.astro:99,147`
- Modify: `src/components/ui/Marquee.astro:46`
- Modify: `src/components/ui/MockupDashboard.astro:32`
- Modify: `src/components/mediakit/ResaltadoZona.astro:58`
- Modify: `src/components/forms/FormularioContacto.astro:103`
- Modify: `src/pages/404.astro:43`
- Modify: `src/pages/entrar.astro` (copia inline de la geometría, ~línea 140)
- Modify: `public/favicon.svg`
- Modify: `tools/generar-og.py`
- Test: `tests/marca.test.ts` (nuevo)

**Interfaces:**
- Produces: `Isotipo.astro` con `Props { tamano?: number; variante?: 'marca' | 'blanco'; girando?: boolean }`. La prop `color` **deja de existir**. Default `variante = 'marca'`.

- [ ] **Step 1: Escribir el test que falla**

Crear `tests/marca.test.ts`:

```ts
import { describe, expect, test } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const AZUL = '#0047BA';
const CORAL = '#F6323E';

function archivosAstro(dir: string): string[] {
  const salida: string[] = [];
  for (const entrada of readdirSync(dir)) {
    const ruta = join(dir, entrada);
    if (statSync(ruta).isDirectory()) salida.push(...archivosAstro(ruta));
    else if (ruta.endsWith('.astro')) salida.push(ruta);
  }
  return salida;
}

describe('aplicación de la margarita', () => {
  const isotipo = readFileSync('src/components/brand/Isotipo.astro', 'utf8');

  test('Isotipo no acepta un color libre', () => {
    expect(isotipo).not.toMatch(/color\?:\s*string/);
    expect(isotipo).toMatch(/variante\?:\s*'marca'\s*\|\s*'blanco'/);
  });

  test('Isotipo define los dos colores institucionales', () => {
    expect(isotipo).toContain(AZUL);
    expect(isotipo).toContain(CORAL);
  });

  test('ningún consumidor le pasa color= al Isotipo', () => {
    for (const archivo of archivosAstro('src')) {
      const fuente = readFileSync(archivo, 'utf8');
      expect(fuente, `${archivo} le pasa color= a <Isotipo`).not.toMatch(/<Isotipo[^>]*\scolor=/s);
    }
  });

  test('el gris de UI no se usa como color de marca en ningún componente', () => {
    for (const archivo of archivosAstro('src')) {
      const fuente = readFileSync(archivo, 'utf8');
      expect(fuente, `${archivo} usa #667085 sobre un isotipo`).not.toMatch(/<Isotipo[^>]*667085/s);
    }
  });

  test('la copia inline de entrar.astro también es bicolor', () => {
    const entrar = readFileSync('src/pages/entrar.astro', 'utf8');
    expect(entrar).toContain(AZUL);
    expect(entrar).toContain(CORAL);
  });

  test('el favicon es bicolor', () => {
    const favicon = readFileSync('public/favicon.svg', 'utf8');
    expect(favicon.toUpperCase()).toContain(AZUL);
    expect(favicon.toUpperCase()).toContain(CORAL);
  });
});
```

- [ ] **Step 2: Correr el test y verificar que falla**

Run: `npx vitest run tests/marca.test.ts`
Expected: FAIL. `color?: string` todavía existe en `Isotipo.astro` y el favicon es monocromo.

- [ ] **Step 3: Reescribir `Isotipo.astro`**

Los 9 paths actuales son 8 pétalos **más el punto central**. El punto central es el índice 1 del array `PUNTAS` actual (el círculo en 30.24 / 25.42), que además es el eje de giro declarado en el CSS (`transform-origin: 50.09% 42.1%`). Ese es el corte.

Reemplazar el frontmatter y el `<svg>` por:

```astro
---
/**
 * Isotipo: la margarita de ocho pétalos con punto central.
 * Paths exactos extraidos de la pagina 7 del manual de marca.
 *
 * Es BICOLOR por regla de marca: petalos azul institucional y centro coral
 * sobre fondos claros; todo blanco sobre azul o sobre imagen. Por eso la
 * variante es un union tipado y no un color libre — la version anterior
 * recibia `color: string` y lo escupia crudo al `fill`, y por ahi entro un
 * gris de UI (#667085) que no es color de marca de nada. `Logo.astro`, que
 * siempre estuvo tipado, nunca derivo.
 *
 * `girando` lo usa el estado "enviando" del formulario. El eje de giro es
 * el punto central, no el centro de la caja.
 */
interface Props {
  tamano?: number;
  variante?: 'marca' | 'blanco';
  girando?: boolean;
}

const { tamano = 24, variante = 'marca', girando = false } = Astro.props;

const AZUL = '#0047BA';
const CORAL = '#F6323E';
const BLANCO = '#FFFFFF';

const colorPetalos = variante === 'blanco' ? BLANCO : AZUL;
const colorCentro = variante === 'blanco' ? BLANCO : CORAL;

// Los ocho petalos. El punto central va aparte, abajo, porque lleva su
// propio color.
const PETALOS = [
  'M30.24 34.87C27.94 34.87 26.08 36.73 26.08 39.03L26.08 56.21C26.08 58.51 27.94 60.37 30.24 60.37C32.54 60.37 34.4 58.51 34.4 56.21L34.4 39.03C34.4 36.73 32.54 34.87 30.24 34.87Z',
  'M16.63 29.58L8.98 29.58C6.68 29.58 4.82 27.72 4.82 25.42C4.82 23.12 6.68 21.26 8.98 21.26L16.63 21.26C18.93 21.26 20.79 23.12 20.79 25.42C20.79 27.72 18.93 29.58 16.63 29.58Z',
  'M30.24 15.97C27.94 15.97 26.08 14.11 26.08 11.81L26.08 4.16C26.08 1.86 27.94 0 30.24 0C32.54 0 34.4 1.86 34.4 4.16L34.4 11.81C34.4 14.11 32.54 15.97 30.24 15.97Z',
  'M11.82 48C10.75 48 9.69 47.59 8.87 46.78C7.25 45.16 7.25 42.52 8.87 40.9L17.72 32.09C19.34 30.47 21.98 30.47 23.6 32.09C25.22 33.71 25.22 36.35 23.6 37.97L14.76 46.78C13.94 47.59 12.88 48 11.82 48Z',
  'M39.8 20.02C38.73 20.02 37.67 19.61 36.86 18.8C35.23 17.18 35.23 14.54 36.86 12.92L45.7 4.11C47.32 2.49 49.96 2.49 51.58 4.11C53.21 5.73 53.21 8.37 51.58 9.99L42.74 18.8C41.92 19.61 40.86 20.02 39.8 20.02Z',
  'M24.79 15.76C24.78 16.82 24.38 17.88 23.57 18.7C21.94 20.32 19.31 20.32 17.69 18.7L8.88 9.85C7.25 8.23 7.25 5.59 8.88 3.97C10.5 2.35 13.13 2.35 14.76 3.97L23.57 12.81C24.38 13.63 24.78 14.69 24.79 15.76Z',
  'M39.58 25.47C39.58 23.18 41.44 21.31 43.74 21.31L51.39 21.31C53.69 21.31 55.55 23.18 55.55 25.47C55.55 27.77 53.69 29.63 51.39 29.63L43.74 29.63C41.44 29.63 39.58 27.77 39.58 25.47Z',
  'M35.53 35.03C35.54 33.96 35.94 32.9 36.75 32.09C38.38 30.46 41.01 30.46 42.63 32.09L51.44 40.93C53.07 42.56 53.07 45.19 51.44 46.81C49.82 48.44 47.19 48.44 45.56 46.81L36.75 37.97C35.94 37.16 35.54 36.09 35.53 35.03Z',
];

const CENTRO =
  'M30.24 20.16C27.34 20.16 24.99 22.52 24.99 25.42C24.99 28.32 27.34 30.67 30.24 30.67C33.14 30.67 35.5 28.32 35.5 25.42C35.5 22.52 33.14 20.16 30.24 20.16Z';
---

<svg
  class:list={['isotipo', { girando }]}
  viewBox="0 0 60.37 60.37"
  width={tamano}
  height={tamano}
  aria-hidden="true"
  focusable="false"
>
  {PETALOS.map((d) => <path d={d} fill={colorPetalos} />)}
  <path d={CENTRO} fill={colorCentro} />
</svg>
```

El bloque `<style>` queda **sin cambios**.

- [ ] **Step 4: Actualizar los 12 consumidores**

Reemplazos exactos. Sobre fondo claro va `variante="marca"`; sobre azul, imagen o el botón coral va `variante="blanco"`.

| Archivo:línea | Antes | Después |
|---|---|---|
| `Hero.astro:100,104,108` | `color="#0047BA"` | `variante="marca"` |
| `Nosotros.astro:97` | `color="#0047BA"` | `variante="marca"` |
| `Nosotros.astro:111` | `color="#667085"` | `variante="marca"` |
| `Audiencias.astro:99` | `color="#F6323E"` | `variante="marca"` |
| `Audiencias.astro:147` | `tamano={12} color="#F6323E"` | `tamano={16} variante="marca"` |
| `Marquee.astro:46` | `color="#F6323E"` | `variante="marca"` |
| `MockupDashboard.astro:32` | `color="#0047BA"` | `variante="marca"` |
| `ResaltadoZona.astro:58` | `color="#FFFFFF"` | `variante="blanco"` |
| `FormularioContacto.astro:103` | `color="#fff"` | `variante="blanco"` |
| `404.astro:43` | `color="#FFFFFF"` | `variante="blanco"` |

**El bullet de `Audiencias.astro:147` sube de 12 a 16px a propósito:** a 12px el punto central bicolor es un pixel y se lee como suciedad. Verificar en pantalla en el Step 7; si a 16px todavía no se distingue, subir a 18.

**`Nosotros.astro:111` pierde el gris que "apagaba" la tarjeta de Tienda Farma.** La jerarquía entre las dos tarjetas la sostienen el borde punteado y el contenido, no un isotipo desteñido.

- [ ] **Step 5: Actualizar las tres copias de la geometría fuera del componente**

`src/pages/entrar.astro` (~línea 140): la copia inline es deliberada — la página del gate es autocontenida. Aplicar la misma bicromía a mano: los ocho paths de pétalo con `fill="#0047BA"` y el path del centro con `fill="#F6323E"`. Hoy el `<svg>` hereda un único color vía `.isotipo { color: var(--azul) }`; sacar ese `fill="currentColor"` heredado y poner los `fill` por path. **No agregar imports.**

`public/favicon.svg`: hoy es un único `<g fill="#0047BA">` con los 9 paths. Partirlo en dos grupos: `<g fill="#0047BA">` con los ocho pétalos y `<path fill="#F6323E">` con el centro.

`tools/generar-og.py` (~líneas 145-153): la marca de agua grande (520px, blanco al 10% sobre azul) queda **blanca**, que es la variante correcta sobre azul. El isotipo chico de acento que hoy es coral pasa a **blanco** por la misma regla.

- [ ] **Step 6: Correr los tests**

Run: `npm test`
Expected: PASS, incluidos los 6 tests nuevos de `tests/marca.test.ts`.

Run: `npm run typecheck`
Expected: 0 errores, 0 warnings, 0 hints.

- [ ] **Step 7: Verificación visual y regeneración del OG**

Run: `npm run dev` y abrir la home.
Verificar: la margarita se ve bicolor en la banda del Hero, en las tarjetas de negocio y en el bullet de la lista de plataforma; blanca en el 404 y en las piezas de mockup. Que el bullet de 16px se lea como margarita y no como mancha.

Run: `python tools/generar-og.py`
Verificar: `public/og-image.png` se regeneró y la composición sigue legible con el acento en blanco.

- [ ] **Step 8: Commit**

```bash
git add src/components/brand/Isotipo.astro src/components/secciones src/components/ui src/components/mediakit src/components/forms src/pages public/favicon.svg tools/generar-og.py tests/marca.test.ts
git commit -m "fix: la margarita vuelve a ser bicolor y la prop queda tipada"
```

---

### Task 2: Datos estructurados del impacto de negocio del caso Avanti

Hoy los dos porcentajes de impacto se extraen del párrafo con un regex sobre el texto (`PATRON_SPLIT` / `PATRON_TEST` en `CasoDestacado.astro`). Para poder mostrarlos como cifras grandes tienen que ser datos, no una coincidencia de string.

**Files:**
- Modify: `src/data/tipos.ts`
- Modify: `src/data/casos.ts`
- Test: `tests/casos.test.ts`

**Interfaces:**
- Produces: `ImpactoNegocio { titular: string; vsMesAnterior: SaltoPorcentual; vsAnioAnterior: SaltoPorcentual }` y `SaltoPorcentual { porcentaje: number; aproximado: boolean }`, exportados de `src/data/tipos.ts`. `Caso` gana el campo opcional `impacto?: ImpactoNegocio`.
- Consumes (Task 3): `caso.impacto`.

- [ ] **Step 1: Escribir los tests que fallan**

Agregar al final del `describe` de `tests/casos.test.ts`:

```ts
  test('el caso Avanti tiene impacto de negocio estructurado', () => {
    expect(avanti!.impacto).toBeDefined();
    expect(avanti!.impacto!.titular.length).toBeGreaterThan(0);
  });

  test('las cifras de impacto coinciden con el texto del resumen', () => {
    const impacto = avanti!.impacto!;
    expect(avanti!.resumen).toContain(`${impacto.vsMesAnterior.porcentaje}%`);
    expect(avanti!.resumen).toContain(`${impacto.vsAnioAnterior.porcentaje}%`);
  });

  test('el salto contra el mes anterior está marcado como aproximado', () => {
    expect(avanti!.impacto!.vsMesAnterior.aproximado).toBe(true);
    expect(avanti!.resumen).toMatch(/casi/i);
  });

  test('el salto contra el año anterior no está marcado como aproximado', () => {
    expect(avanti!.impacto!.vsAnioAnterior.aproximado).toBe(false);
  });

  test('los casos ilustrativos no declaran impacto de negocio', () => {
    for (const c of casos.filter((c) => c.ilustrativo)) {
      expect(c.impacto).toBeUndefined();
    }
  });
```

- [ ] **Step 2: Correr los tests y verificar que fallan**

Run: `npx vitest run tests/casos.test.ts`
Expected: FAIL con `expected undefined to be defined` — el campo `impacto` no existe.

- [ ] **Step 3: Agregar los tipos**

En `src/data/tipos.ts`, antes de `export interface Caso`:

```ts
/**
 * Un salto porcentual reportado por el cliente. `aproximado` existe porque
 * el reporte de Avanti dice "casi un 190%": mostrar "+190%" pelado seria
 * inflar la cifra. El calificador viaja con el numero, no se pierde en la
 * traduccion a dato.
 */
export interface SaltoPorcentual {
  porcentaje: number;
  aproximado: boolean;
}

/**
 * El resultado comercial de una campaña, separado de las metricas de
 * entrega (impresiones/clicks/CTR). Es lo que abre el caso: una compradora
 * de medios busca esto primero.
 */
export interface ImpactoNegocio {
  /** Afirmacion corta que encabeza el caso. */
  titular: string;
  /** Ventas de la categoria contra el mes anterior. */
  vsMesAnterior: SaltoPorcentual;
  /** Ventas de la categoria contra el mismo periodo del año pasado. */
  vsAnioAnterior: SaltoPorcentual;
}
```

Y dentro de `Caso`, después de `resumen: string;`:

```ts
  impacto?: ImpactoNegocio;      // solo los casos reales; los ilustrativos no lo declaran
```

- [ ] **Step 4: Cargar los datos del caso Avanti**

En `src/data/casos.ts`, dentro del objeto del caso `avanti`, justo después de la propiedad `resumen`:

```ts
    // Cifras del reporte de campaña (resources/Avanti Reporte...pdf, pag. 6),
    // las mismas que ya estan en `resumen`. El test de casos.test.ts verifica
    // que no se despeguen del texto.
    impacto: {
      titular:
        'La mejor performance de facturación de la categoría Ravioles entre 2025 y 2026.',
      vsMesAnterior: { porcentaje: 190, aproximado: true },
      vsAnioAnterior: { porcentaje: 65, aproximado: false },
    },
```

Actualizar el `import type` del tope del archivo si hace falta: `import type { Caso } from './tipos';` ya alcanza, porque `impacto` viaja dentro de `Caso`.

- [ ] **Step 5: Correr los tests**

Run: `npm test`
Expected: PASS, 24 anteriores + 5 nuevos.

Run: `npm run typecheck`
Expected: 0/0/0.

- [ ] **Step 6: Commit**

```bash
git add src/data/tipos.ts src/data/casos.ts tests/casos.test.ts
git commit -m "feat: el impacto de negocio de Avanti pasa a ser dato, no un regex sobre prosa"
```

---

### Task 3: El caso Avanti abre con el resultado

**Files:**
- Modify: `src/components/casos/CasoDestacado.astro`

**Interfaces:**
- Consumes: `caso.impacto` (Task 2), `giroAvantiYtd` de `src/data/casos.ts`, `Cifra.astro`, `LineaGiroYTD.astro`.

- [ ] **Step 1: Borrar el parsing por regex**

En el frontmatter, eliminar por completo:

```ts
const PATRON_SPLIT = /(\d+% por encima)/g;
const PATRON_TEST = /^\d+% por encima$/;
const partesResumen = caso.resumen.split(PATRON_SPLIT);
```

y el comentario de 6 líneas que los explica (empieza en "Dos expresiones separadas a propósito"). Ya no hace falta: los porcentajes son datos.

Actualizar también el comentario de cabecera del archivo: el párrafo que empieza con "El párrafo de impacto es `caso.resumen` tal cual" describe el mecanismo que se está borrando. Reemplazarlo por:

```
 * El caso abre por el RESULTADO, no por la entrega. Las metricas de medio
 * (impresiones/clicks/CTR) bajan a una fila secundaria bajo "Como se logro":
 * quien compra medios busca primero cuanto vendio la categoria. Los
 * porcentajes de impacto salen de `caso.impacto` (dato estructurado en
 * casos.ts); antes se extraian del parrafo con un regex sobre el texto, que
 * se rompia con cualquier cambio de redaccion.
```

- [ ] **Step 2: Reordenar el cuerpo del componente**

Reemplazar todo lo que va entre el `</Revelar>` del `<dl class="detalles-caso">` y el `<div class="mt-16">` que contiene `<DesgloseAvanti .../>` por:

```astro
  {
    caso.impacto && (
      <div class="impacto-grid mt-12 grid gap-10">
        <div>
          <Revelar retraso={0} desde="abajo">
            <p class="impacto-titular font-display text-tinta">{caso.impacto.titular}</p>
          </Revelar>

          <div class="mt-8 flex flex-wrap gap-x-10 gap-y-6">
            <Revelar retraso={0} desde="abajo">
              <Cifra
                valor={caso.impacto.vsMesAnterior.porcentaje}
                prefijo={caso.impacto.vsMesAnterior.aproximado ? 'casi +' : '+'}
                sufijo="%"
                etiqueta="Ventas de la categoría vs. mes anterior"
              />
            </Revelar>
            <Revelar retraso={80} desde="abajo">
              <Cifra
                valor={caso.impacto.vsAnioAnterior.porcentaje}
                prefijo={caso.impacto.vsAnioAnterior.aproximado ? 'casi +' : '+'}
                sufijo="%"
                etiqueta="Ventas de la categoría vs. mismo período del año pasado"
              />
            </Revelar>
          </div>

          <Revelar retraso={160} desde="abajo">
            <p class="mt-8 max-w-prose font-cuerpo text-base text-gris">{caso.resumen}</p>
          </Revelar>
        </div>

        <div>
          <p class="font-cuerpo text-sm text-gris">Giro del acumulado del año, Avanti en Ravioles</p>
          <div class="mt-3">
            <LineaGiroYTD desde={giroAvantiYtd.desde} hasta={giroAvantiYtd.hasta} />
          </div>
        </div>
      </div>
    )
  }

  <div class="mt-16">
    <h4 class="font-display text-xl text-tinta">Cómo se logró</h4>
    <div class="mt-6 flex flex-wrap gap-x-10 gap-y-6">
      <Revelar retraso={0} desde="abajo">
        <Cifra valor={caso.impresiones} etiqueta="Impresiones" />
      </Revelar>
      <Revelar retraso={80} desde="abajo">
        <Cifra valor={caso.clicks} etiqueta="Clicks" />
      </Revelar>
      <Revelar retraso={160} desde="abajo">
        <Cifra valor={caso.ctr} sufijo="%" decimales={1} etiqueta="CTR" />
      </Revelar>
    </div>
  </div>
```

El `<h4>Impacto en negocio</h4>` desaparece: el titular ocupa ese rol y un encabezado arriba de una afirmación grande es redundante. Los `<h4>` hermanos siguen siendo tres — "Cómo se logró" (nuevo), "Desglose por formato" (`DesgloseAvanti`) y "Evidencia visual" (`EvidenciaAvanti`) — así que la jerarquía de headings no salta ningún nivel.

- [ ] **Step 3: Agregar el estilo del titular**

En el bloque `<style>`, agregar y borrar `.destacado` (ya no se usa, era el resaltado coral del regex):

```css
  .impacto-titular {
    font-size: clamp(1.5rem, 3vw, 2.25rem);
    line-height: 1.1;
  }
```

`.impacto-grid` ya existe y se reutiliza tal cual.

- [ ] **Step 4: Verificar tipos y build**

Run: `npm run typecheck`
Expected: 0/0/0. Si aparece un error de "posiblemente undefined" sobre `caso.impacto`, es que el guard `{caso.impacto && (...)}` quedó mal cerrado.

Run: `npm test`
Expected: PASS.

Run: `npm run build`
Expected: build limpio.

- [ ] **Step 5: Verificación visual**

Run: `npm run dev` y abrir `#resultados`.
Verificar: lo primero que se lee del caso es el titular y "casi +190%", no "200.403". La cifra dice literalmente "casi +190%". Las métricas de medio están abajo, bajo "Cómo se logró". El gráfico de giro sigue a la derecha en desktop y abajo en mobile.

- [ ] **Step 6: Commit**

```bash
git add src/components/casos/CasoDestacado.astro
git commit -m "feat: el caso Avanti abre por el resultado y no por la entrega"
```

---

### Task 4: La banda de escala del Hero pasa a seis cifras

Los números ya estaban todos cargados; el problema era jerarquía y duplicación. El Hero muestra 4 y la tarjeta "Tienda Inglesa" de Nosotros repite 3 de esas mismas.

**Files:**
- Modify: `src/components/secciones/Hero.astro:88-113`
- Modify: `src/components/secciones/Nosotros.astro:102-106`
- Modify: `src/components/secciones/Audiencias.astro:79-81`

**Interfaces:**
- Consumes: `ecosistema` y `ecommerce` de `src/data/metricas.ts` (ya importados en Hero).

- [ ] **Step 1: Ampliar la banda del Hero a seis cifras**

En `Hero.astro`, dentro del `<div class="hero-cifras">`, reemplazar el contenido del grid por las seis cifras. **Sacar los `<Isotipo>` separadores**: con seis cifras la fila se llena y los separadores agregan ruido en vez de ritmo.

```astro
      <div class="mx-auto flex max-w-5xl flex-wrap gap-x-10 gap-y-8">
        <Cifra valor={ecosistema.clientesIdentificados} etiqueta="Clientes identificados" />
        <Cifra valor={ecosistema.ticketsAnuales} etiqueta="Tickets anuales de fidelización" />
        <Cifra valor={ecosistema.visitasFidelizadasAnuales} etiqueta="Visitas fidelizadas anuales" />
        <Cifra valor={ecommerce.sesiones2025} etiqueta="Sesiones en eCommerce" />
        <Cifra valor={ecosistema.ticketsPorCliente} etiqueta="Tickets por cliente, en promedio" />
        <Cifra valor={ecosistema.sucursales} etiqueta="Sucursales" />
      </div>
```

Borrar el import de `Isotipo` de `Hero.astro` si no queda ningún otro uso en el archivo, y el comentario HTML que explicaba el `<div class="hero-cifra">` ya eliminado.

`flex flex-wrap` y no `grid-cols-N`: está documentado en `Cifra.astro` que una pista de ancho fijo desborda con números de 10 dígitos, y `12.000.000` ya lo provocó antes.

- [ ] **Step 2: Sacar las cifras duplicadas de Nosotros**

En `Nosotros.astro`, dentro de `<article class="negocio negocio--principal">`, borrar el `<div class="mt-6 flex flex-wrap gap-x-8 gap-y-6">` completo con sus tres `<Cifra>`, y el comentario HTML de arriba que explica por qué es flex-wrap. Las tres cifras ya viven en el Hero.

Borrar también el import de `Cifra` de `Nosotros.astro` si no queda ningún otro uso.

- [ ] **Step 3: Sacar de Audiencias las dos cifras que subieron**

En `Audiencias.astro:79-81`, quitar del array las dos entradas que ahora están en el Hero — `ticketsPorCliente` y `visitasFidelizadasAnuales` — y dejar `facturacionPromedioPorCliente`, que no subió.

- [ ] **Step 4: Verificar que no quedaron imports muertos ni cifras duplicadas**

Run: `npm run typecheck`
Expected: 0/0/0. `astro check` marca los imports sin usar, así que un import muerto sale acá.

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Verificación visual en mobile**

Run: `npm run dev`, abrir la home y estrechar a 360px.
Verificar: las seis cifras envuelven sin superponerse y "12.000.000" no pisa a su vecina. En desktop entran en dos filas prolijas.

- [ ] **Step 6: Commit**

```bash
git add src/components/secciones/Hero.astro src/components/secciones/Nosotros.astro src/components/secciones/Audiencias.astro
git commit -m "feat: la banda de escala sube a seis cifras y se elimina la duplicacion"
```

---

### Task 5: Preparar los assets de los logos del ecosistema

Los logos están dentro del deck de Publicis, lámina 7, como imágenes incrustadas. **Resoluciones medidas**, que condicionan cómo se pueden usar:

| Logo | Fuente | Tamaño | Alfa |
|---|---|---|---|
| Tienda Farma | lámina 7, imagen 2 | 1375×1375 | sí |
| Tienda Inglesa Smart | lámina 7, imagen 1 | 800×450 | no, fondo blanco |
| Tienda Express | lámina 7, imagen 5 | 481×209 | no, fondo blanco |
| Click&Go | lámina 7, imagen 4 | 248×86 | no, fondo blanco |
| Tienda Inglesa | lámina 7, imagen 3 | 157×82 | no, fondo blanco |

**Files:**
- Create: `tools/extraer-logos.py`
- Create: `public/img/marca/ecosistema/*.webp`

- [ ] **Step 1: Escribir el extractor**

Crear `tools/extraer-logos.py`, siguiendo el patrón de los otros scripts de `tools/`: lee de `resources/`, escribe a `public/img/`, no toca nada más.

```python
"""Extrae los logos del ecosistema de la lamina 7 del deck de Publicis.

Los logos no existen como archivo suelto en ningun lado: viven incrustados
en el PPTX exportado a PDF. Este script los saca una vez y los deja como
WebP en public/img/marca/ecosistema/.

Ojo con las resoluciones: solo Tienda Farma esta en tamaño comodo
(1375x1375 con alfa). El resto son JPEG chicos con fondo blanco, asi que
SOLO se pueden usar sobre tarjetas blancas — sobre el off-white del sitio
se ve el recuadro. Ver la Task 6 del plan.
"""

import io
from pathlib import Path

import pypdf
from PIL import Image

DECK = Path('resources/Publicis - Tienda Ads Jul 26.pptx.pdf')
SALIDA = Path('public/img/marca/ecosistema')

# indice de imagen dentro de la lamina 7 -> nombre de archivo
LOGOS = {
    1: 'tienda-inglesa-smart',
    2: 'tienda-farma',
    3: 'tienda-inglesa',
    4: 'click-and-go',
    5: 'tienda-express',
}

ALTO_OBJETIVO = 96  # 2x sobre un render de 48px de alto


def main() -> None:
    SALIDA.mkdir(parents=True, exist_ok=True)
    lamina = pypdf.PdfReader(DECK).pages[6]
    imagenes = list(lamina.images)

    for indice, nombre in LOGOS.items():
        img = Image.open(io.BytesIO(imagenes[indice].data)).convert('RGBA')
        fondo = Image.new('RGBA', img.size, (255, 255, 255, 255))
        plano = Image.alpha_composite(fondo, img).convert('RGB')

        ancho = round(plano.width * ALTO_OBJETIVO / plano.height)
        plano = plano.resize((ancho, ALTO_OBJETIVO), Image.LANCZOS)

        destino = SALIDA / f'{nombre}.webp'
        plano.save(destino, 'WEBP', quality=90, method=6)
        print(f'{destino}  {plano.width}x{plano.height}  {destino.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
```

- [ ] **Step 2: Correr el extractor**

Run: `python tools/extraer-logos.py`
Expected: cinco archivos en `public/img/marca/ecosistema/`, todos de 96px de alto.

- [ ] **Step 3: Puerta de calidad — mirar los cinco a tamaño real**

Abrir cada `.webp` y evaluarlo al tamaño en que se va a mostrar (48px de alto).

**Criterio de aceptación:** el nombre de la marca tiene que leerse sin esfuerzo y los bordes no pueden verse pixelados ni con halos de compresión.

**Los dos candidatos a fallar son `tienda-inglesa` (157×82 de origen) y `click-and-go` (248×86)**: al escalarlos a 96px de alto se están agrandando, no achicando.

Si alguno no pasa:
1. Buscar una copia mejor en otra lámina del deck antes de resignarse — el archivo tiene cientos de imágenes y varias láminas repiten los mismos logos.
2. Si no aparece, **no publicar un logo borroso**: renderizar el nombre de ese negocio como texto en `font-display`, y anotarlo como `TODO cliente: falta el logo de <negocio> en resolución usable`. Un logo pixelado transmite exactamente lo contrario de lo que el feedback pide.

- [ ] **Step 4: Commit**

```bash
git add tools/extraer-logos.py public/img/marca/ecosistema
git commit -m "chore: extraer los logos del ecosistema del deck"
```

---

### Task 6: La omnicanalidad sube a argumento principal

Hoy `Nosotros.astro` muestra cinco pilares con el mismo peso: "Omnicanalidad 360°" se lee igual que "Entorno premium y brand safe". El diferencial más fuerte —un solo anunciante entrando por varias puertas— queda escondido.

**Files:**
- Modify: `src/components/secciones/Nosotros.astro`

**Interfaces:**
- Consumes: los `.webp` de `public/img/marca/ecosistema/` (Task 5).

- [ ] **Step 1: Sacar la omnicanalidad del array de pilares**

En el frontmatter, borrar del array `PILARES` el objeto cuyo `titulo` es `'Omnicanalidad 360°'`. Quedan cuatro.

Agregar debajo del array:

```ts
// Los negocios del ecosistema, en el orden en que los agrupa la lamina 7 del
// deck. Los .webp salen de tools/extraer-logos.py.
//
// TODO cliente: no hay metricas por negocio, asi que los logos van sin dato
// al lado. El borrador de contenido pedia "logos y algun dato de cada uno".
const ECOSISTEMA = [
  { nombre: 'Tienda Inglesa', archivo: 'tienda-inglesa' },
  { nombre: 'Tienda Farma', archivo: 'tienda-farma' },
  { nombre: 'Tienda Inglesa Smart', archivo: 'tienda-inglesa-smart' },
  { nombre: 'Click&Go', archivo: 'click-and-go' },
  { nombre: 'Tienda Express', archivo: 'tienda-express' },
];

const OMNICANAL =
  'Una sola campaña impacta al mismo cliente en la góndola, en la web, en la app y en el delivery. No son cuatro medios sueltos: es el mismo comprador, identificado, en los cuatro momentos en que decide.';
```

- [ ] **Step 2: Reemplazar el bloque "Los negocios del ecosistema"**

El bloque de dos tarjetas (`negocio--principal` / `negocio--sobria`) se reemplaza por la afirmación de omnicanalidad más la tira de logos.

**Se borra a propósito la línea visible "Alcance y métricas de Tienda Farma disponibles a pedido".** No es un descuido: la tarjeta entera desaparece. El `TODO cliente` por las métricas que faltan **no** se pierde — sobrevive como comentario sobre el array `ECOSISTEMA` del Step 1, que es donde se va a mirar cuando el dato llegue.

```astro
    <div class="mx-auto mt-20 max-w-6xl">
      <Revelar retraso={0} desde="abajo">
        <p class="text-sm font-semibold uppercase tracking-wide text-azul">
          Omnicanalidad 360°
        </p>
      </Revelar>
      <Revelar retraso={80} desde="abajo">
        <p class="omnicanal-frase mt-4 max-w-4xl font-display text-tinta">{OMNICANAL}</p>
      </Revelar>

      <div class="tira-logos mt-10">
        {
          ECOSISTEMA.map((negocio, i) => (
            <Revelar retraso={i * 80} desde="abajo">
              <div class="logo-negocio">
                <img
                  src={`/img/marca/ecosistema/${negocio.archivo}.webp`}
                  alt={negocio.nombre}
                  height="48"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </Revelar>
          ))
        }
      </div>
    </div>
```

- [ ] **Step 3: Agregar los estilos**

En el bloque `<style>`, borrar `.negocio`, `.negocio--principal` y `.negocio--sobria` (ya no se usan) y agregar:

```css
  .omnicanal-frase {
    font-size: clamp(1.5rem, 3vw, 2.25rem);
    line-height: 1.15;
  }

  .tira-logos {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem;
  }

  /* Fondo blanco puro, no off-white: los logos son JPEG con fondo blanco
     horneado (solo el de Farma tiene alfa). Sobre #FBFAF8 se veria el
     recuadro de cada uno. La tarjeta blanca lo hace invisible y ademas
     cumple la regla de marca: logo institucional sobre blanco. */
  .logo-negocio {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem 1.5rem;
    border-radius: 1rem;
    background-color: #fff;
  }

  .logo-negocio img {
    height: 48px;
    width: auto;
  }
```

- [ ] **Step 4: Ajustar la grilla de pilares a cuatro**

En el `<style>`, la regla que centra el quinto pilar huérfano (`.pilares-grid > :global(:nth-child(5))`, en los dos media queries) queda sin efecto porque ya no hay quinto. Borrar las cuatro reglas de `:nth-child(5)` y sus comentarios.

Con cuatro pilares, `repeat(2, 1fr)` en tablet da 2+2 y `repeat(3, 1fr)` en desktop da 3+1. Ese huérfano en desktop es aceptable; si se ve mal, cambiar el breakpoint de 1024px a `repeat(4, 1fr)`. **Decidirlo mirándolo, no de antemano.**

- [ ] **Step 5: Verificar**

Run: `npm run typecheck` → 0/0/0
Run: `npm test` → PASS
Run: `npm run build` → limpio

- [ ] **Step 6: Verificación visual**

Run: `npm run dev`.
Verificar: la frase de omnicanalidad se lee como afirmación principal, no como una tarjeta más. Los cinco logos se ven nítidos a 48px y ninguno muestra recuadro blanco contra el fondo. En 360px la tira envuelve sin cortar ningún logo. Los cuatro pilares no dejan un hueco raro.

- [ ] **Step 7: Commit**

```bash
git add src/components/secciones/Nosotros.astro
git commit -m "feat: la omnicanalidad sube a argumento principal, con los logos del ecosistema"
```

---

## Verificación final

- [ ] `npm test` — todos verdes
- [ ] `npm run typecheck` — 0 errores, 0 warnings, 0 hints
- [ ] `npm run build` — sin errores ni warnings
- [ ] Lighthouse sigue en 100/100/100/100 en desktop y mobile. Los logos nuevos son el riesgo: cinco imágenes más en la home. Todas van con `loading="lazy"` y `height` explícito para no generar CLS.
- [ ] Sin errores en consola y sin recursos 404.
