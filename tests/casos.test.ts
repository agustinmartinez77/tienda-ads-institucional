import { describe, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { casos } from '../src/data/casos';

const CASO_DESTACADO = 'src/components/casos/CasoDestacado.astro';

describe('casos de éxito', () => {
  const avanti = casos.find((c) => c.id === 'avanti');

  test('el caso Avanti existe y no está marcado como ilustrativo', () => {
    expect(avanti).toBeDefined();
    expect(avanti!.ilustrativo).toBe(false);
  });

  test('las impresiones del desglose suman el total reportado', () => {
    const suma = avanti!.desglose.reduce((a, f) => a + f.impresiones, 0);
    expect(suma).toBe(avanti!.impresiones);
  });

  test('los clicks del desglose suman el total reportado', () => {
    const suma = avanti!.desglose.reduce((a, f) => a + f.clicks, 0);
    expect(suma).toBe(avanti!.clicks);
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

  test('el desglose no está vacío', () => {
    expect(avanti!.desglose.length).toBeGreaterThan(0);
  });

  test('hay exactamente dos casos ilustrativos', () => {
    const ilustrativos = casos.filter((c) => c.ilustrativo);
    expect(ilustrativos).toHaveLength(2);
    expect(ilustrativos.map((c) => c.id)).not.toContain('avanti');
    for (const c of ilustrativos) {
      expect(c.marca.length).toBeGreaterThan(0);
      expect(c.desglose.length).toBeGreaterThan(0);
    }
  });

  test('el caso Avanti tiene impacto de negocio estructurado', () => {
    expect(avanti!.impacto).toBeDefined();
    expect(avanti!.impacto!.titular.length).toBeGreaterThan(0);
  });

  test('las cifras de impacto coinciden con el texto del resumen, cada una en su contexto', () => {
    const impacto = avanti!.impacto!;
    // Busca "190% por encima del mes anterior" (ata vsMesAnterior al contexto correcto)
    expect(avanti!.resumen).toContain(`${impacto.vsMesAnterior.porcentaje}% por encima del mes anterior`);
    // Busca "65% por encima del mismo período del año pasado" (ata vsAnioAnterior al contexto correcto)
    expect(avanti!.resumen).toContain(`${impacto.vsAnioAnterior.porcentaje}% por encima del mismo período del año pasado`);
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

  test('CasoDestacado.astro distingue en el markup el salto aproximado del exacto', () => {
    // El dato tiene `aproximado: true` (ver test de arriba), pero nada en
    // los datos obliga a que el componente lo use: si alguien borra el
    // ternario de CasoDestacado.astro y deja `prefijo="+"` a secas, "casi
    // +190%" pasa a mostrarse como "+190%" sin que ningún test de datos lo
    // note. Esta aserción ata el markup en sí, no el dato, al ternario que
    // hace esa distinción — falla si el ternario desaparece, se invierte,
    // o se hardcodea uno de los dos lados.
    const fuente = readFileSync(CASO_DESTACADO, 'utf8');
    expect(fuente).toMatch(
      /prefijo=\{caso\.impacto\.vsMesAnterior\.aproximado \? 'casi \+' : '\+'\}/
    );
  });
});
