import React, { useEffect, useRef, useState } from 'react';
import {
  getStagePoses,
  interpolateStagePose,
} from '../../data/homeMotionKeyframes';
import {
  STAGE_SUBJECT_LIST,
  type StageSubjectKey,
} from '../../data/homeStageSubjects';
import { usePointerParallax } from '../../hooks/usePointerParallax';
import type { ScrollStageSnapshot } from '../../hooks/useScrollChoreography';
import { GoldDustScene } from '../../scenes/GoldDustScene';
import { ThreeErrorBoundary } from '../common/ThreeErrorBoundary';

interface Props {
  stageRef: React.MutableRefObject<ScrollStageSnapshot>;
  reducedMotion: boolean;
}

const MORPH_DURATION_SEC = 0.52;

function syncMorphLayers(
  layerRefs: Record<string, HTMLImageElement | undefined>,
  auraRefs: Record<string, HTMLDivElement | undefined>,
  fromKey: StageSubjectKey,
  activeKey: StageSubjectKey,
  morphT: number,
  reducedMotion: boolean
) {
  const settled = reducedMotion || morphT >= 1 || fromKey === activeKey;
  const eased = morphT * morphT * (3 - 2 * morphT);
  const pulse = settled ? 0 : Math.sin(eased * Math.PI);

  for (const item of STAGE_SUBJECT_LIST) {
    const imgEl = layerRefs[item.key];
    const auraEl = auraRefs[item.key];
    if (!imgEl || !auraEl) continue;

    if (settled) {
      const visible = item.key === activeKey;
      imgEl.style.opacity = visible ? '1' : '0';
      imgEl.style.transform = `scale(${item.scaleAdjust.toFixed(3)})`;
      imgEl.style.filter = 'none';
      auraEl.style.opacity = visible ? '0.56' : '0';
      auraEl.style.transform = 'scale(1)';
      continue;
    }

    if (item.key === fromKey) {
      const s = item.scaleAdjust * (1 - 0.18 * eased);
      imgEl.style.opacity = (1 - eased).toFixed(3);
      imgEl.style.transform = `perspective(900px) rotateY(${(-36 * eased).toFixed(1)}deg) scale(${s.toFixed(3)})`;
      imgEl.style.filter = `blur(${(eased * 2.2).toFixed(2)}px)`;
      auraEl.style.opacity = ((1 - eased) * 0.56).toFixed(3);
      auraEl.style.transform = 'scale(0.92)';
    } else if (item.key === activeKey) {
      const s = item.scaleAdjust * (0.8 + 0.2 * eased);
      imgEl.style.opacity = eased.toFixed(3);
      imgEl.style.transform = `perspective(900px) rotateY(${(36 * (1 - eased)).toFixed(1)}deg) scale(${s.toFixed(3)})`;
      imgEl.style.filter = `blur(${((1 - eased) * 2.2).toFixed(2)}px)`;
      auraEl.style.opacity = (eased * (0.56 + 0.3 * pulse)).toFixed(3);
      auraEl.style.transform = `scale(${(1 + 0.26 * pulse).toFixed(3)})`;
    } else {
      imgEl.style.opacity = '0';
      auraEl.style.opacity = '0';
    }
  }
}

const StageContent: React.FC<Props> = ({ stageRef, reducedMotion }) => {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const subjectRef = useRef<HTMLDivElement | null>(null);
  const layerRefs = useRef<Record<string, HTMLImageElement | undefined>>({});
  const auraRefs = useRef<Record<string, HTMLDivElement | undefined>>({});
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
    let fromKey: StageSubjectKey = 'hero';
    let activeKey: StageSubjectKey = 'hero';
    let morphT = 1;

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

      const keys = stageRef.current.sectionKeys;
      const secIdx = Math.min(Math.max(0, Math.floor(stageRef.current.progress + 0.16)), Math.max(0, keys.length - 1));
      const nextRaw = keys[secIdx] ?? 'hero';
      if (nextRaw !== 'none' && nextRaw !== activeKey) {
        if (reducedMotion) {
          fromKey = nextRaw;
          activeKey = nextRaw;
          morphT = 1;
        } else {
          fromKey = morphT < 0.45 ? fromKey : activeKey;
          activeKey = nextRaw;
          morphT = 0;
        }
      }
      if (morphT < 1) morphT = Math.min(1, morphT + dt / MORPH_DURATION_SEC);

      syncMorphLayers(layerRefs.current, auraRefs.current, fromKey, activeKey, morphT, reducedMotion);

      const ptr = pointerRef.current;
      ptr.sx += (ptr.tx - ptr.sx) * 0.08;
      ptr.sy += (ptr.ty - ptr.sy) * 0.08;
      sceneRef.current?.updateTelemetry(ptr.sx, ptr.sy, stageRef.current.progress, stageRef.current.darkFactor);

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
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[12] overflow-hidden">
      {!webglDisabled && <div ref={canvasHostRef} className="absolute inset-0" />}
      <div ref={subjectRef} className="absolute will-change-transform select-none" style={{ left: '50%', top: '78%' }}>
        <div className="relative h-[175px] w-[155px] sm:h-[210px] sm:w-[190px] md:h-[250px] md:w-[225px] lg:h-[320px] lg:w-[275px] xl:h-[370px] xl:w-[315px] flex items-center justify-center">
          {STAGE_SUBJECT_LIST.map((item) => (
            <React.Fragment key={item.key}>
              <div
                ref={(el) => {
                  if (el) auraRefs.current[item.key] = el;
                  else delete auraRefs.current[item.key];
                }}
                className="pointer-events-none absolute inset-3 rounded-full blur-3xl will-change-[opacity,transform]"
                style={{ background: item.auraGradient, opacity: item.key === 'hero' ? 0.56 : 0 }}
              />
              <img
                ref={(el) => {
                  if (el) layerRefs.current[item.key] = el;
                  else delete layerRefs.current[item.key];
                }}
                src={item.src}
                alt=""
                decoding="async"
                className="pointer-events-none absolute inset-0 h-full w-full object-contain will-change-[opacity,transform,filter] drop-shadow-[0_26px_38px_rgba(59,36,29,0.28)]"
                style={{ opacity: item.key === 'hero' ? 1 : 0 }}
              />
            </React.Fragment>
          ))}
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
