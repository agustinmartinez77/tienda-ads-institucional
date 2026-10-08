import { describe, expect, test } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const AZUL = '#0047BA';
const CORAL = '#F6323E';

// Prefijo del `d` del punto central (el círculo en 30.24/25.42), que además
// es el eje de giro declarado en `transform-origin: 50.09% 42.1%` del
// `<style>` de Isotipo.astro. Es la firma que identifica ese path sin
// ambigüedad entre las tres copias de la geometría.
const CENTRO_PREFIJO = 'M30.24 20.16';

function archivosAstro(dir: string): string[] {
  const salida: string[] = [];
  for (const entrada of readdirSync(dir)) {
    const ruta = join(dir, entrada);
    if (statSync(ruta).isDirectory()) salida.push(...archivosAstro(ruta));
    else if (ruta.endsWith('.astro')) salida.push(ruta);
  }
  return salida;
}

/**
 * Extrae el array `PETALOS` y la constante `CENTRO` de una fuente .astro que
 * sigue el patrón `const PETALOS = [...]; const CENTRO = '...';` (Isotipo.astro
 * y la copia inline de entrar.astro comparten ese formato). Se usa para atar
 * color a path por posición, no por mera presencia del string en el archivo.
 */
function extraerPetalosYCentro(fuente: string) {
  const petalosMatch = fuente.match(/const PETALOS = \[([\s\S]*?)\];/);
  const centroMatch = fuente.match(/const CENTRO =\s*'([^']+)';/);
  if (!petalosMatch || !centroMatch) {
    throw new Error('no se pudo extraer PETALOS/CENTRO de la fuente — ¿cambió el formato?');
  }
  const petalos = petalosMatch[1].match(/'([^']+)'/g) ?? [];
  return { bloquePetalos: petalosMatch[1], petalos, centro: centroMatch[1] };
}

describe('aplicación de la margarita', () => {
  const isotipo = readFileSync('src/components/brand/Isotipo.astro', 'utf8');

  test('Isotipo no acepta un color libre', () => {
    expect(isotipo).not.toMatch(/color\?:\s*string/);
    expect(isotipo).toMatch(/variante\?:\s*'marca'\s*\|\s*'blanco'/);
  });

  test('Isotipo aplica el coral al punto central y el azul a los pétalos, no al revés', () => {
    expect(isotipo).toContain(`const AZUL = '${AZUL}';`);
    expect(isotipo).toContain(`const CORAL = '${CORAL}';`);

    const { bloquePetalos, petalos, centro } = extraerPetalosYCentro(isotipo);

    // Si el split se hiciera mal y el punto central terminara en PETALOS (o
    // viceversa), este par de checks lo agarra aunque `#F6323E` y `#0047BA`
    // sigan apareciendo en algún lado del archivo — que es exactamente lo
    // único que miraba la aserción anterior.
    expect(centro.startsWith(CENTRO_PREFIJO), 'CENTRO no es el path del punto central').toBe(true);
    expect(bloquePetalos, 'el punto central quedó también dentro de PETALOS').not.toContain(CENTRO_PREFIJO);
    expect(petalos, 'PETALOS debe tener exactamente 8 pétalos').toHaveLength(8);

    // Ata el color a cada path: `colorPetalos` deriva de AZUL y `colorCentro`
    // de CORAL en la variante 'marca', y el render aplica cada variable al
    // array/const que le corresponde — nunca al revés.
    expect(isotipo).toMatch(/const colorPetalos = variante === 'blanco' \? BLANCO : AZUL;/);
    expect(isotipo).toMatch(/const colorCentro = variante === 'blanco' \? BLANCO : CORAL;/);
    expect(isotipo).toMatch(/PETALOS\.map\(\(d\) => <path d=\{d\} fill=\{colorPetalos\} \/>\)/);
    expect(isotipo).toMatch(/<path d=\{CENTRO\} fill=\{colorCentro\} \/>/);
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

  test('la copia inline de entrar.astro aplica el coral al centro y el azul a los pétalos', () => {
    const entrar = readFileSync('src/pages/entrar.astro', 'utf8');
    const { bloquePetalos, petalos, centro } = extraerPetalosYCentro(entrar);

    expect(centro.startsWith(CENTRO_PREFIJO), 'CENTRO no es el path del punto central').toBe(true);
    expect(bloquePetalos, 'el punto central quedó también dentro de PETALOS').not.toContain(CENTRO_PREFIJO);
    expect(petalos, 'PETALOS debe tener exactamente 8 pétalos').toHaveLength(8);

    // Página autocontenida: acá los fill son literales, no variables — el
    // azul tiene que estar atado al map de PETALOS y el coral solo al path
    // que renderiza CENTRO.
    expect(entrar).toMatch(/\{PETALOS\.map\(\(d\) => <path d=\{d\} fill="#0047BA" \/>\)\}/);
    expect(entrar).toMatch(/<path d=\{CENTRO\} fill="#F6323E" \/>/);
    expect(entrar.match(/#F6323E/g)?.length, 'el coral debe aparecer una sola vez, en el centro').toBe(1);
  });

  test('el favicon aplica el coral al centro y el azul a los ocho pétalos', () => {
    const favicon = readFileSync('public/favicon.svg', 'utf8');

    const grupoAzul = favicon.match(/<g fill="#0047BA">([\s\S]*?)<\/g>/);
    expect(grupoAzul, 'no se encontró el grupo <g fill="#0047BA"> de los pétalos').toBeTruthy();
    const bloquePetalos = grupoAzul![1];
    expect(bloquePetalos, 'el punto central quedó también dentro del grupo azul').not.toContain(
      CENTRO_PREFIJO
    );
    expect(
      bloquePetalos.match(/<path /g)?.length,
      'el grupo azul debe tener exactamente 8 pétalos'
    ).toBe(8);

    const pathCentro = favicon.match(/<path fill="#F6323E" d="([^"]+)"\s*\/>/);
    expect(pathCentro, 'no se encontró el <path fill="#F6323E"> del centro').toBeTruthy();
    expect(pathCentro![1].startsWith(CENTRO_PREFIJO), 'el path coral no es el punto central').toBe(true);
    expect(favicon.match(/#F6323E/g)?.length, 'el coral debe aparecer una sola vez, en el centro').toBe(1);
  });
});
