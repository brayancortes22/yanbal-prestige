import React, { useEffect, useRef, useState } from 'react';
import {
  getStagePoses,
  interpolateStagePose,
} from '../../data/homeMotionKeyframes';
import {
  STAGE_SUBJECT_LIST,
  STAGE_SUBJECTS,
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

const MORPH_DURATION_SEC = 0.42;

function syncMorphLayers(
  layerRefs: Record<string, HTMLImageElement | undefined>,
  auraEl: HTMLDivElement | null,
  fromKey: StageSubjectKey,
  activeKey: StageSubjectKey,
  morphT: number,
  reducedMotion: boolean,
  compactMobile: boolean
) {
  const settled = reducedMotion || morphT >= 1 || fromKey === activeKey;
  const eased = morphT * morphT * (3 - 2 * morphT);
  const pulse = settled ? 0 : Math.sin(eased * Math.PI);

  if (auraEl) {
    auraEl.style.opacity = (0.56 + 0.24 * pulse).toFixed(3);
    auraEl.style.transform = `scale(${(1 + 0.16 * pulse).toFixed(3)})`;
  }

  for (const item of STAGE_SUBJECT_LIST) {
    const imgEl = layerRefs[item.key];
    if (!imgEl) continue;

    if (settled) {
      const visible = item.key === activeKey;
      imgEl.style.visibility = visible ? 'visible' : 'hidden';
      imgEl.style.opacity = visible ? '1' : '0';
      if (visible) {
        imgEl.style.transform = `scale3d(${item.scaleAdjust.toFixed(3)}, ${item.scaleAdjust.toFixed(3)}, 1)`;
      }
      continue;
    }

    if (item.key === fromKey) {
      const s = item.scaleAdjust * (1 - 0.16 * eased);
      imgEl.style.visibility = 'visible';
      imgEl.style.opacity = (1 - eased).toFixed(3);
      imgEl.style.transform = compactMobile
        ? `scale3d(${s.toFixed(3)}, ${s.toFixed(3)}, 1)`
        : `perspective(900px) rotateY(${(-28 * eased).toFixed(1)}deg) scale3d(${s.toFixed(3)}, ${s.toFixed(3)}, 1)`;
    } else if (item.key === activeKey) {
      const s = item.scaleAdjust * (0.84 + 0.16 * eased);
      imgEl.style.visibility = 'visible';
      imgEl.style.opacity = eased.toFixed(3);
      imgEl.style.transform = compactMobile
        ? `scale3d(${s.toFixed(3)}, ${s.toFixed(3)}, 1)`
        : `perspective(900px) rotateY(${(28 * (1 - eased)).toFixed(1)}deg) scale3d(${s.toFixed(3)}, ${s.toFixed(3)}, 1)`;
    } else {
      imgEl.style.visibility = 'hidden';
      imgEl.style.opacity = '0';
    }
  }
}

const StageContent: React.FC<Props> = ({ stageRef, reducedMotion }) => {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const subjectRef = useRef<HTMLDivElement | null>(null);
  const auraRef = useRef<HTMLDivElement | null>(null);
  const layerRefs = useRef<Record<string, HTMLImageElement | undefined>>({});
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

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let isMobile = vw < 768 || window.matchMedia('(pointer: coarse)').matches;

    const onResize = () => {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      const widthChanged = Math.abs(nextW - vw) > 2;
      // En móvil evita saltos al ocultarse o abrirse la barra de direcciones al hacer scroll
      if (!isMobile || widthChanged || Math.abs(nextH - vh) > 120) {
        vw = nextW;
        vh = nextH;
        isMobile = vw < 768 || window.matchMedia('(pointer: coarse)').matches;
      }
    };
    window.addEventListener('resize', onResize, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();
    const initialPose = getStagePoses(vw)[0];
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

      const poses = getStagePoses(vw);
      const target = interpolateStagePose(poses, stageRef.current.progress);
      const spring = reducedMotion ? 1 : 1 - Math.exp(-dt * 5.2);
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
        if (auraRef.current) auraRef.current.style.background = STAGE_SUBJECTS[activeKey].auraGradient;
      }
      if (morphT < 1) morphT = Math.min(1, morphT + dt / MORPH_DURATION_SEC);

      syncMorphLayers(layerRefs.current, auraRef.current, fromKey, activeKey, morphT, reducedMotion, isMobile);

      const ptr = pointerRef.current;
      ptr.sx += (ptr.tx - ptr.sx) * 0.08;
      ptr.sy += (ptr.ty - ptr.sy) * 0.08;
      sceneRef.current?.updateTelemetry(ptr.sx, ptr.sy, stageRef.current.progress, stageRef.current.darkFactor);

      const el = subjectRef.current;
      if (el) {
        const floatAmp = reducedMotion ? 0 : isMobile ? 0.55 : 1;
        const floatX = Math.sin(elapsed * 0.85) * 4 * floatAmp;
        const floatY = Math.sin(elapsed * 1.45) * 8 * floatAmp;
        const floatRot = Math.sin(elapsed * 0.95) * 2.0 * floatAmp;
        const ptrX = reducedMotion || isMobile ? 0 : ptr.sx * 14;
        const ptrY = reducedMotion || isMobile ? 0 : ptr.sy * 10;

        // Cero left/top en cada frame: translate3d puro en GPU sin provocar Layout/Reflow
        const posXPx = (curX / 100) * vw + floatX + ptrX;
        const posYPx = (curY / 100) * vh + floatY + ptrY;

        el.style.opacity = curOpacity.toFixed(3);
        el.style.visibility = curOpacity < 0.01 ? 'hidden' : 'visible';
        el.style.transform = isMobile
          ? `translate3d(${posXPx.toFixed(1)}px, ${posYPx.toFixed(1)}px, 0) translate3d(-50%, -50%, 0) rotateZ(${(curRot + floatRot).toFixed(2)}deg) scale3d(${curScale.toFixed(3)}, ${curScale.toFixed(3)}, 1)`
          : `translate3d(${posXPx.toFixed(1)}px, ${posYPx.toFixed(1)}px, 0) translate3d(-50%, -50%, 0) perspective(1100px) rotateX(${(-ptr.sy * 4).toFixed(2)}deg) rotateY(${(ptr.sx * 5).toFixed(2)}deg) rotateZ(${(curRot + floatRot).toFixed(2)}deg) scale3d(${curScale.toFixed(3)}, ${curScale.toFixed(3)}, 1)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    if (!document.hidden) rafId = window.requestAnimationFrame(tick);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [stageRef, pointerRef, reducedMotion]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[12] overflow-hidden">
      {!webglDisabled && <div ref={canvasHostRef} className="absolute inset-0" />}
      <div ref={subjectRef} className="absolute top-0 left-0 will-change-transform select-none">
        <div className="relative h-[175px] w-[155px] sm:h-[210px] sm:w-[190px] md:h-[250px] md:w-[225px] lg:h-[320px] lg:w-[275px] xl:h-[370px] xl:w-[315px] flex items-center justify-center">
          <div
            ref={auraRef}
            className="pointer-events-none absolute -inset-8 rounded-full will-change-[opacity,transform]"
            style={{ background: STAGE_SUBJECTS.hero.auraGradient, opacity: 0.56 }}
          />
          {STAGE_SUBJECT_LIST.map((item) => (
            <img
              key={item.key}
              ref={(el) => {
                if (el) layerRefs.current[item.key] = el;
                else delete layerRefs.current[item.key];
              }}
              src={item.src}
              alt=""
              decoding="async"
              className="pointer-events-none absolute inset-0 h-full w-full object-contain will-change-[opacity,transform] md:drop-shadow-[0_24px_34px_rgba(59,36,29,0.26)]"
              style={{
                opacity: item.key === 'hero' ? 1 : 0,
                visibility: item.key === 'hero' ? 'visible' : 'hidden',
              }}
            />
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
