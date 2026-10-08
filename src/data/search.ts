// Split de búsquedas en Search, para el bloque "Estrategia Search" del
// Media Kit (spec, sección 4). Hogar tipado de este dato: antes vivía como
// una constante local sin tipo (`SEARCH_HARNESS`) en el arnés de
// verificación de la Task 8, en `index.astro`.
//
// TODO cliente (mismo conflicto que ya deja anotado `metricas.ts`, sin
// resolver acá tampoco): el deck da dos versiones de este dato que no
// cierran entre sí.
//   Versión A (por porcentaje): 70% consideración / 30% conversión.
//   Versión B (por volumen): ~75.000 búsquedas de consideración / ~5.000 de
//   conversión, que da 93,75% / 6,25% — no 70% / 30%.
// Este archivo carga la versión A (70/30) porque es la que la spec narra en
// prosa en la sección "Estrategia Search", y agrega los volúmenes
// aproximados de la versión B como anotación adicional de `BarrasSearch`
// (la cifra chica debajo de cada barra), sin recalcularlos para que
// cierren con el porcentaje ni elegir en silencio cuál de las dos versiones
// es la correcta. Confirmar con el cliente antes de publicar.
export interface SplitSearch {
  consideracion: number;
  conversion: number;
  totalConsideracion: number;
  totalConversion: number;
}

export const splitSearch: SplitSearch = {
  consideracion: 70,
  conversion: 30,
  totalConsideracion: 75_000,
  totalConversion: 5_000,
};
