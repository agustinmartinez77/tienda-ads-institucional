import { describe, expect, test } from 'vitest';
import { ecosistema, ecommerce, perfil, segmentos, categorias } from '../src/data/metricas';

describe('métricas del ecosistema', () => {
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

  test('hay segmentos de ejemplo cargados', () => {
    expect(segmentos.length).toBeGreaterThan(0);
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
