import React, { Suspense } from 'react';
import { HeroSlider } from '../components/home/HeroSlider';
import { LineAccordion } from '../components/home/LineAccordion';
import { DigitalCatalogBanner } from '../components/home/DigitalCatalogBanner';
import { VideoSection } from '../components/home/VideoSection';
import { useConfig } from '../context/ConfigContext';
import {
  usePrefersReducedMotion,
  useScrollChoreography,
} from '../hooks/useScrollChoreography';

const ZorvelaStageOverlay = React.lazy(() =>
  import('../components/home/ZorvelaStageOverlay').then((mod) => ({
    default: mod.ZorvelaStageOverlay,
  }))
);

export const HomeView: React.FC = () => {
  const { linesAccordion, heroSlides } = useConfig();
  const reducedMotion = usePrefersReducedMotion();
  const refreshKey = `${heroSlides.length}-${linesAccordion.length}`;
  const stageRef = useScrollChoreography(reducedMotion, refreshKey);

  return (
    <div className="relative space-y-0 animate-fadeIn">
      <Suspense fallback={null}>
        <ZorvelaStageOverlay stageRef={stageRef} reducedMotion={reducedMotion} />
      </Suspense>
      <HeroSlider />
      <LineAccordion />
      <DigitalCatalogBanner />
      <VideoSection />
    </div>
  );
};
