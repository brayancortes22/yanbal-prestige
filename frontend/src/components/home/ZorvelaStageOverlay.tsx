import React, { useEffect, useRef, useState } from 'react';
import {
  getStagePoses,
  interpolateStagePose,
} from '../../data/homeMotionKeyframes';
import { usePointerParallax } from '../../hooks/usePointerParallax';
import type { ScrollStageSnapshot } from '../../hooks/useScrollChoreography';
import { GoldDustScene } from '../../scenes/GoldDustScene';
import { ThreeErrorBoundary } from '../common/ThreeErrorBoundary';

interface Props {
  stageRef: React.MutableRefObject<ScrollStageSnapshot>;
  reducedMotion: boolean;
}

const StageContent: React.FC<Props> = ({ stageRef, reducedMotion }) => {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const subjectRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = usePointerParallax(reducedMotion);
  const sceneRef = useRef<GoldDustScene | null>(null);
  const [webglDisabled, setWebglDisabled] = useState(false);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host || webglDisabled) return;

    try {
      const controller = new GoldDustScene(host, {
        reducedMotion,
        onContextLost: () => setWebglDisabled(true),
      });
      sceneRef.current = controller;
      return () => {
        sceneRef.current = null;
        controller.dispose();
      };
    } catch {
      const timer = window.setTimeout(() => setWebglDisabled(true), 0);
      return () => window.clearTimeout(timer);
    }
  }, [webglDisabled, reducedMotion]);

  useEffect(() => {
    sceneRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let rafId = 0;
    let lastTime = performance.now();
    const initialPose = getStagePoses(window.innerWidth)[0];
    let curX = initialPose.x;
    let curY = initialPose.y;
    let curScale = initialPose.scale;
    let curRot = initialPose.rotDeg;
    let curOpacity = initialPose.opacity;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;
      const elapsed = now * 0.001;

      const poses = getStagePoses(window.innerWidth);
      const target = interpolateStagePose(poses, stageRef.current.progress);

      const spring = reducedMotion ? 1 : 1 - Math.exp(-dt * 4.8);
      curX += (target.x - curX) * spring;
      curY += (target.y - curY) * spring;
      curScale += (target.scale - curScale) * spring;
      curRot += (target.rotDeg - curRot) * spring;
      curOpacity += (target.opacity - curOpacity) * spring;

      const ptr = pointerRef.current;
      ptr.sx += (ptr.tx - ptr.sx) * 0.08;
      ptr.sy += (ptr.ty - ptr.sy) * 0.08;

      sceneRef.current?.updateTelemetry(
        ptr.sx,
        ptr.sy,
        stageRef.current.progress,
        stageRef.current.darkFactor
      );

      const el = subjectRef.current;
      if (el) {
        const floatX = reducedMotion ? 0 : Math.sin(elapsed * 0.85) * 4;
        const floatY = reducedMotion ? 0 : Math.sin(elapsed * 1.45) * 9;
        const floatRot = reducedMotion ? 0 : Math.sin(elapsed * 0.95) * 2.2;
        const ptrX = reducedMotion ? 0 : ptr.sx * 14;
        const ptrY = reducedMotion ? 0 : ptr.sy * 10;
        const tiltY = reducedMotion ? 0 : ptr.sx * 5;
        const tiltX = reducedMotion ? 0 : -ptr.sy * 4;

        el.style.left = `${curX.toFixed(2)}%`;
        el.style.top = `${curY.toFixed(2)}%`;
        el.style.opacity = curOpacity.toFixed(3);
        el.style.transform =
          `translate3d(calc(-50% + ${(floatX + ptrX).toFixed(1)}px), calc(-50% + ${(floatY + ptrY).toFixed(1)}px), 0) ` +
          `perspective(1100px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) ` +
          `rotateZ(${(curRot + floatRot).toFixed(2)}deg) scale(${curScale.toFixed(3)})`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [stageRef, pointerRef, reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[12] overflow-hidden"
    >
      {!webglDisabled && <div ref={canvasHostRef} className="absolute inset-0" />}

      <div
        ref={subjectRef}
        className="absolute will-change-transform select-none"
        style={{ left: '50%', top: '78%' }}
      >
        <div className="relative h-[175px] w-[124px] sm:h-[210px] sm:w-[150px] md:h-[250px] md:w-[175px] lg:h-[320px] lg:w-[220px] xl:h-[370px] xl:w-[250px] flex items-center justify-center">
          <div
            className="absolute inset-4 rounded-full opacity-50 blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(232, 212, 139, 0.48) 0%, rgba(232, 93, 54, 0.16) 55%, transparent 75%)',
            }}
          />
          <img
            src="/images/home/zorvela-serum-cutout.png"
            alt=""
            className="relative h-full w-auto max-w-full object-contain drop-shadow-[0_26px_38px_rgba(59,36,29,0.28)]"
          />
        </div>
      </div>
    </div>
  );
};

export const ZorvelaStageOverlay: React.FC<Props> = (props) => (
  <ThreeErrorBoundary fallback={null}>
    <StageContent {...props} />
  </ThreeErrorBoundary>
);
