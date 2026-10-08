// Etiquetas legibles para los valores de `Canal` y `EtapaFunnel` (tipos.ts,
// verbatim-mandado, no se toca). Único lugar de la sección Media Kit donde
// vive esta traducción: la comparten FiltrosMediaKit.astro (etiqueta de
// cada botón) y TarjetaFormato.astro (texto de cada chip), para que el
// texto de un chip y el de su botón de filtro correspondiente nunca
// diverjan por estar tipeados dos veces.
import type { Canal, EtapaFunnel } from '../data/tipos';

export const CANAL_ETIQUETAS: Record<Canal, string> = {
  onsite: 'Onsite / eCommerce',
  directa: 'Comunicación directa',
  instore: 'In-store',
  data: 'Data',
};

export const FUNNEL_ETIQUETAS: Record<EtapaFunnel, string> = {
  awareness: 'Awareness',
  consideracion: 'Consideración',
  conversion: 'Conversión',
  fidelizacion: 'Fidelización',
};

// Opciones de cada grupo de filtro, con la opción "todos" (valor vacío,
// que `filtros.ts` interpreta como "sin restricción en este criterio")
// primero — mismo orden que la spec (sección 4, "Doble filtro combinable").
export const OPCIONES_CANAL: { valor: Canal | ''; etiqueta: string }[] = [
  { valor: '', etiqueta: 'Todos' },
  { valor: 'onsite', etiqueta: CANAL_ETIQUETAS.onsite },
  { valor: 'directa', etiqueta: CANAL_ETIQUETAS.directa },
  { valor: 'instore', etiqueta: CANAL_ETIQUETAS.instore },
  { valor: 'data', etiqueta: CANAL_ETIQUETAS.data },
];

export const OPCIONES_FUNNEL: { valor: EtapaFunnel | ''; etiqueta: string }[] = [
  { valor: '', etiqueta: 'Todas' },
  { valor: 'awareness', etiqueta: FUNNEL_ETIQUETAS.awareness },
  { valor: 'consideracion', etiqueta: FUNNEL_ETIQUETAS.consideracion },
  { valor: 'conversion', etiqueta: FUNNEL_ETIQUETAS.conversion },
  { valor: 'fidelizacion', etiqueta: FUNNEL_ETIQUETAS.fidelizacion },
];
