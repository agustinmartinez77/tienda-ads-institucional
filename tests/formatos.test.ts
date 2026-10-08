import { describe, expect, test } from 'vitest';
import { formatos } from '../src/data/formatos';
import { ESCENAS, MOCKUPS } from '../src/data/mockups';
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

  // Invariante estructural, no de valor (Task 3 ya dejó esa distinción
  // hecha): DetalleFormato.astro renderiza el mockup solo si hay una entrada
  // en la tabla que le corresponde (`MOCKUPS` para onsite/instore, `ESCENAS`
  // para ilustración) mientras la ficha de datos se renderiza siempre — un
  // formato nuevo sin su entrada quedaría con caption y sin mockup, sin
  // error de build ni de test. Fix ronda 1 de la revisión de Task 11.
  test('todo formato onsite o instore tiene su entrada en MOCKUPS', () => {
    for (const f of formatos) {
      if (f.mockup.tipo === 'onsite' || f.mockup.tipo === 'instore') {
        expect(MOCKUPS[f.id], `falta MOCKUPS['${f.id}']`).toBeDefined();
      }
    }
  });

  test('todo formato de ilustración tiene su entrada en ESCENAS', () => {
    for (const f of formatos) {
      if (f.mockup.tipo === 'ilustracion') {
        expect(ESCENAS[f.id], `falta ESCENAS['${f.id}']`).toBeDefined();
      }
    }
  });
});
