// Paleta y medidas compartidas (sección 3 del documento de requerimientos).

export const PALETTE = {
  paper: '#f5f7fa',
  paperShade: '#e4e9ef',
  ink: '#1e2630',
  inkSoft: '#56616f', // texto secundario
  hatch: '#7a8796', // solo rayado y trazos, nunca texto
  blue: '#4f5ff2', // acento de datos: partículas, resaltados, notas manuscritas
  blueLight: '#a9b1fa',
  red: '#f26a1b', // error: solo trazos, partículas y 3D
  redText: '#b5490c', // texto de error
  table: '#2a3038',
  cloth: '#1b2027',
} as const;

const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

/** Razón de contraste WCAG 2.x entre dos colores `#rrggbb`. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

/** Página del libro en unidades de mundo (proporción ISO 1:√2). */
export const PAGE_W = 1;
export const PAGE_H = 1.414;
/** Lienzo de composición de página a calidad alta (RF: 2048 px por página). */
export const CANVAS_W = 1448;
export const CANVAS_H = 2048;

export type Quality = 'high' | 'medium' | 'low';

export interface Settings {
  quality: Quality;
  autoPopup: boolean;
  speed: number; // 0.5 – 2
  readerFont: number; // px del modo lectura
}

export const QUALITY = {
  high: { texScale: 1, maxDpr: 2, edges: true },
  medium: { texScale: 0.75, maxDpr: 1.5, edges: true },
  low: { texScale: 0.5, maxDpr: 1, edges: false },
} as const;

export const prefersReducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const isNarrow = (): boolean => innerWidth < 760 && innerHeight > innerWidth;

export const FONT_SERIF = '"EB Garamond", Garamond, "Times New Roman", serif';
export const FONT_HAND = 'Caveat, "Segoe Print", "Bradley Hand", cursive';
