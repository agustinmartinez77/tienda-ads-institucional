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
  impacto?: ImpactoNegocio;      // solo los casos reales; los ilustrativos no lo declaran
  desglose: DesgloseFormato[];
  ilustrativo: boolean;          // true => badge visible + peso visual menor
}

/** Reportes reales con indicadores propios: no requieren clicks o CTR no informados. */
export interface IndicadorCampana {
  valor: number;
  prefijo?: string;
  sufijo?: string;
  etiqueta: string;
  contexto?: string;
}

export interface CasoCampana {
  id: string;
  marca: string;
  campana: string;
  periodo: string;
  categoria: string;
  objetivo: string;
  titular: string;
  resumen: string;
  resultados: IndicadorCampana[];
  alcance: IndicadorCampana[];
  desafio: string;
  estrategia: string;
  comparaciones?: { etiqueta: string; desde: number; hasta: number }[];
  contextoComparaciones?: string;
  audiencia: { etiqueta: string; valor: string; contexto?: string }[];
  imagen: { archivo: string; ancho: number; alto: number; alt: string; pie: string };
  fuente: string;
}
