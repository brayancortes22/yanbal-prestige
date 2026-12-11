export interface MotionPose {
  /** Posición horizontal como porcentaje del ancho del viewport (0-100). */
  x: number;
  /** Posición vertical como porcentaje del alto del viewport (0-100). */
  y: number;
  /** Escala base del protagonista. */
  scale: number;
  /** Rotación Z en grados. */
  rotDeg: number;
  /** Opacidad del protagonista (0-1). */
  opacity: number;
}

export const STAGE_SECTIONS = [
  'hero',
  'chapter-0',
  'chapter-1',
  'chapter-2',
  'chapter-3',
  'catalog',
  'videos',
] as const;

export type StageSectionId = (typeof STAGE_SECTIONS)[number];

export const DESKTOP_POSES: MotionPose[] = [
  // Hero: carril derecho completamente despejado (texto vive en mitad izquierda)
  { x: 76, y: 51, scale: 1.0, rotDeg: -8, opacity: 1 },
  // 01: carril izquierdo despejado (texto vive en mitad derecha)
  { x: 24, y: 52, scale: 0.96, rotDeg: 10, opacity: 0.98 },
  // 02 (Banda nocturna oscura): frasco iluminado en carril derecho
  { x: 76, y: 52, scale: 1.04, rotDeg: -7, opacity: 1 },
  // 03: carril izquierdo despejado
  { x: 24, y: 52, scale: 0.96, rotDeg: 9, opacity: 0.98 },
  // 04: carril derecho despejado
  { x: 76, y: 52, scale: 0.94, rotDeg: -6, opacity: 0.95 },
  // 05 Catálogo C12: protagonista sale suavemente para dejar protagonismo total a la portada
  { x: 86, y: 58, scale: 0.72, rotDeg: 14, opacity: 0 },
  // 06 Videos: oculto limpio
  { x: 86, y: 58, scale: 0.7, rotDeg: 14, opacity: 0 },
];

export const TABLET_POSES: MotionPose[] = [
  // Hero Tablet (2 columnas): derecha despejada
  { x: 78, y: 52, scale: 0.98, rotDeg: -7, opacity: 1 },
  // 01: izquierda despejada
  { x: 22, y: 52, scale: 0.94, rotDeg: 9, opacity: 0.98 },
  // 02 (Nocturno): derecha iluminada
  { x: 78, y: 52, scale: 1.0, rotDeg: -6, opacity: 1 },
  // 03: izquierda
  { x: 22, y: 52, scale: 0.94, rotDeg: 8, opacity: 0.98 },
  // 04: derecha
  { x: 78, y: 52, scale: 0.92, rotDeg: -6, opacity: 0.95 },
  // 05 Catálogo C12: sale limpio
  { x: 88, y: 58, scale: 0.68, rotDeg: 14, opacity: 0 },
  // 06 Videos
  { x: 88, y: 58, scale: 0.68, rotDeg: 14, opacity: 0 },
];

export const MOBILE_POSES: MotionPose[] = [
  // Hero móvil: vitrina reservada debajo del selector de slides sin tocar 01 / 02
  { x: 52, y: 84, scale: 0.94, rotDeg: -5, opacity: 1 },
  // 01: bolsillo inferior derecho
  { x: 73, y: 81, scale: 0.92, rotDeg: 10, opacity: 0.98 },
  // 02 Nocturno: bolsillo inferior izquierdo
  { x: 27, y: 81, scale: 1.0, rotDeg: -8, opacity: 1 },
  // 03: bolsillo inferior derecho
  { x: 73, y: 81, scale: 0.92, rotDeg: 9, opacity: 0.98 },
  // 04: bolsillo inferior izquierdo
  { x: 28, y: 81, scale: 0.9, rotDeg: -6, opacity: 0.94 },
  // 05 Catálogo C12 y 06 Videos: salida limpia
  { x: 86, y: 86, scale: 0.66, rotDeg: 14, opacity: 0 },
  { x: 86, y: 86, scale: 0.66, rotDeg: 14, opacity: 0 },
];

/** Selecciona las poses calibradas según el ancho actual (móvil, tablet o escritorio). */
export function getStagePoses(viewportWidth: number): MotionPose[] {
  if (viewportWidth < 768) return MOBILE_POSES;
  if (viewportWidth < 1024) return TABLET_POSES;
  return DESKTOP_POSES;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothStep = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Interpola suavemente entre poses consecutivas con una caída en arco tipo Honey Bee. */
export function interpolateStagePose(poses: MotionPose[], progress: number): MotionPose {
  const maxIdx = poses.length - 1;
  const clamped = Math.max(0, Math.min(maxIdx, progress));
  const idx = Math.floor(clamped);
  const nextIdx = Math.min(maxIdx, idx + 1);
  const frac = clamped - idx;
  const a = poses[idx];
  const b = poses[nextIdx];
  const t = smoothStep(clamp01((frac - 0.14) / 0.72));
  const opacityT = b.opacity === 0 ? clamp01(frac * 2.1) : t;
  const arcDive = Math.sin(t * Math.PI) * 2.4;

  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t) + arcDive,
    scale: lerp(a.scale, b.scale, t),
    rotDeg: lerp(a.rotDeg, b.rotDeg, t),
    opacity: lerp(a.opacity, b.opacity, opacityT),
  };
}
