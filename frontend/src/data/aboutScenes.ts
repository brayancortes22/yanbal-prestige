import type { AboutTimelineItem, AboutWorkScene } from '../types';

export const DEFAULT_ABOUT_TIMELINE: AboutTimelineItem[] = [
  {
    year: '2018',
    title: 'Nace la red',
    text: 'Un grupo pequeño de consultoras decide acompañar a sus clientas con asesoría real, no solo con un catálogo.',
  },
  {
    year: '2021',
    title: 'Formación continua',
    text: 'Creamos rutinas de capacitación en dermocosmética, ventas y liderazgo para cada nueva integrante.',
  },
  {
    year: '2024',
    title: 'Liderazgo de zona',
    text: 'Las líderes acompañan equipos completos, revisan metas y comparten buenas prácticas cada campaña.',
  },
  {
    year: '2026',
    title: 'Comunidad digital',
    text: 'Digitalizamos catálogo, pedidos, abonos y facturas para que comprar y vender sea más claro y rápido.',
  },
];

export const DEFAULT_ABOUT_SCENES: AboutWorkScene[] = [
  {
    id: 'scene-aplicacion',
    badge: 'Asesoría & Aplicación',
    title: 'Mostramos cómo se aplica cada producto',
    caption:
      'Explicamos textura, orden de aplicación y dosificación real sobre tu piel para que aproveches cada gota de tu rutina.',
    advisorName: 'Yuli Cortés · Directora',
    image:
      'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'scene-entrega',
    badge: 'Entrega Personalizada',
    title: 'Cuidamos cada entrega de principio a fin',
    caption:
      'Revisamos referencias, empacamos tu pedido con detalle de regalo y coordinamos la entrega directa hasta la puerta de tu hogar.',
    advisorName: 'Carolina Mejía · Consultora',
    image:
      'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'scene-comunidad',
    badge: 'Trabajo entre Mujeres',
    title: 'Acompañamiento real en equipo y clientas',
    caption:
      'Compartimos catálogos, muestras de fragancias y consejos prácticos de negocio para crecer juntas campaña tras campaña.',
    advisorName: 'Andrea Gómez · Líder de Zona',
    image:
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80',
  },
];
