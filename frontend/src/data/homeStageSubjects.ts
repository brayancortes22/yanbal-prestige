export type StageSubjectKey =
  | 'hero'
  | 'solar'
  | 'rostro'
  | 'perfumes'
  | 'joyeria'
  | 'maquillaje';

export interface StageSubjectConfig {
  key: StageSubjectKey;
  src: string;
  label: string;
  auraGradient: string;
  scaleAdjust: number;
}

export const STAGE_SUBJECTS: Record<StageSubjectKey, StageSubjectConfig> = {
  hero: {
    key: 'hero',
    src: '/images/home/zorvela-serum-cutout.webp',
    label: 'Sérum Facial Botánico',
    auraGradient:
      'radial-gradient(closest-side, rgba(232, 212, 139, 0.42) 0%, rgba(232, 93, 54, 0.14) 50%, transparent 100%)',
    scaleAdjust: 1.0,
  },
  solar: {
    key: 'solar',
    src: '/images/home/solar-spf-cutout.webp',
    label: 'Protección Solar Total Block',
    auraGradient:
      'radial-gradient(closest-side, rgba(125, 168, 255, 0.30) 0%, rgba(232, 212, 139, 0.18) 50%, transparent 100%)',
    scaleAdjust: 1.03,
  },
  rostro: {
    key: 'rostro',
    src: '/images/home/crema-sentiva-cutout.webp',
    label: 'Tratamiento Facial Sentiva',
    auraGradient:
      'radial-gradient(closest-side, rgba(242, 214, 145, 0.48) 0%, rgba(232, 93, 54, 0.14) 50%, transparent 100%)',
    scaleAdjust: 0.96,
  },
  perfumes: {
    key: 'perfumes',
    src: '/images/home/perfume-ccori-cutout.webp',
    label: 'Alta Perfumería Ccori',
    auraGradient:
      'radial-gradient(closest-side, rgba(245, 195, 168, 0.42) 0%, rgba(201, 162, 39, 0.18) 50%, transparent 100%)',
    scaleAdjust: 1.02,
  },
  joyeria: {
    key: 'joyeria',
    src: '/images/home/joyeria-oro-cutout.webp',
    label: 'Joyería Artesanal Oro 24K',
    auraGradient:
      'radial-gradient(closest-side, rgba(255, 224, 130, 0.48) 0%, rgba(212, 160, 23, 0.18) 50%, transparent 100%)',
    scaleAdjust: 1.08,
  },
  maquillaje: {
    key: 'maquillaje',
    src: '/images/home/labial-luxe-cutout.webp',
    label: 'Maquillaje Hydra-Lip Luxe',
    auraGradient:
      'radial-gradient(closest-side, rgba(232, 93, 54, 0.32) 0%, rgba(232, 212, 139, 0.18) 50%, transparent 100%)',
    scaleAdjust: 1.02,
  },
};

export const STAGE_SUBJECT_LIST: StageSubjectConfig[] = Object.values(STAGE_SUBJECTS);

/** Mapea dinámicamente categorías del CMS hacia una silueta RGBA del escenario. */
export function resolveStageSubjectKey(rawCategory?: string | null): StageSubjectKey | 'none' {
  const normalized = (rawCategory || '').trim().toLowerCase();
  if (!normalized || normalized === 'hero') return 'hero';
  if (normalized === 'none') return 'none';
  if (normalized.includes('solar')) return 'solar';
  if (normalized.includes('rostro') || normalized.includes('facial') || normalized.includes('cuidado')) {
    return 'rostro';
  }
  if (normalized.includes('perfum') || normalized.includes('fragancia')) return 'perfumes';
  if (normalized.includes('joy')) return 'joyeria';
  if (normalized.includes('maquill') || normalized.includes('labial')) return 'maquillaje';
  return 'hero';
}
