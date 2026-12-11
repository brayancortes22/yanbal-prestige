import * as THREE from 'three';
import { GOLD_DUST_FRAGMENT, GOLD_DUST_VERTEX } from '../shaders/goldDustShader';

export interface GoldDustOptions {
  reducedMotion: boolean;
  onContextLost?: () => void;
}

/** Controlador modular de partículas doradas GPU con pausa automática y `.dispose()`. */
export class GoldDustScene {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.ShaderMaterial;
  private readonly resizeObserver: ResizeObserver;
  private readonly intersectionObserver: IntersectionObserver | null;

  private rafId: number | null = null;
  private startTime = performance.now();
  private lastFrameTime = 0;
  private lastWidth = 0;
  private lastHeight = 0;
  private isCompactMobile = false;
  private disposed = false;
  private isOffscreen = false;
  private isHidden = typeof document !== 'undefined' ? document.hidden : false;
  private targetMouseX = 0;
  private targetMouseY = 0;
  private smoothMouseX = 0;
  private smoothMouseY = 0;
  private targetScroll = 0;
  private targetDark = 0;
  private smoothDark = 0;
  private readonly onContextLostHandler: (ev: Event) => void;
  private readonly onVisibilityHandler: () => void;

  constructor(container: HTMLElement, options: GoldDustOptions) {
    this.container = container;
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    this.lastWidth = width;
    this.lastHeight = height;
    this.isCompactMobile =
      width < 768 ||
      (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches);
    const dpr = this.isCompactMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);

    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: false,
      powerPreference: this.isCompactMobile ? 'default' : 'high-performance',
    });
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.domElement.className = 'block h-full w-full pointer-events-none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 30);
    this.camera.position.set(0, 0, 7.2);

    const count = this.isCompactMobile ? 200 : 1500;
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const seeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 10.5;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 7.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 4.2;
      scales[i] = 0.45 + Math.random() * 1.15;
      seeds[i] = Math.random();
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    this.geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    this.material = new THREE.ShaderMaterial({
      vertexShader: GOLD_DUST_VERTEX,
      fragmentShader: GOLD_DUST_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uReducedMotion: { value: options.reducedMotion ? 1 : 0 },
        uPixelRatio: { value: dpr },
        uPointCap: { value: this.isCompactMobile ? 14.0 : 26.0 },
        uDarkFactor: { value: 0 },
      },
    });

    this.scene.add(new THREE.Points(this.geometry, this.material));

    this.onContextLostHandler = (ev: Event) => {
      ev.preventDefault();
      this.stopLoop();
      options.onContextLost?.();
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostHandler);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.intersectionObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver((entries) => {
            this.isOffscreen = !entries[0]?.isIntersecting;
            this.syncLoopState();
          })
        : null;
    this.intersectionObserver?.observe(container);

    this.onVisibilityHandler = () => {
      this.isHidden = document.hidden;
      this.syncLoopState();
    };
    document.addEventListener('visibilitychange', this.onVisibilityHandler);

    this.syncLoopState();
  }

  public updateTelemetry(mouseX: number, mouseY: number, scrollProgress: number, darkFactor: number) {
    this.targetMouseX = mouseX;
    this.targetMouseY = mouseY;
    this.targetScroll = scrollProgress;
    this.targetDark = darkFactor;
  }

  public setReducedMotion(reduced: boolean) {
    this.material.uniforms.uReducedMotion.value = reduced ? 1 : 0;
  }

  private handleResize() {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    const widthSame = Math.abs(width - this.lastWidth) <= 2;
    // Ignorar redimensionados menores de altura por barra URL en móviles para evitar tirones WebGL
    if (this.isCompactMobile && widthSame && Math.abs(height - this.lastHeight) < 120) {
      return;
    }
    this.lastWidth = width;
    this.lastHeight = height;
    this.isCompactMobile =
      width < 768 ||
      (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches);
    const dpr = this.isCompactMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.material.uniforms.uPixelRatio.value = dpr;
    this.material.uniforms.uPointCap.value = this.isCompactMobile ? 14.0 : 26.0;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  private syncLoopState() {
    if (this.disposed) return;
    if (this.isOffscreen || this.isHidden) {
      this.stopLoop();
    } else if (this.rafId === null) {
      this.rafId = window.requestAnimationFrame(this.animate);
    }
  }

  private stopLoop() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private readonly animate = (now: number) => {
    if (this.disposed || this.isOffscreen || this.isHidden) {
      this.rafId = null;
      return;
    }

    // Limitar WebGL a ~30 FPS en móvil táctil para priorizar fluidez nativa de scroll
    if (this.isCompactMobile && now - this.lastFrameTime < 32) {
      this.rafId = window.requestAnimationFrame(this.animate);
      return;
    }
    this.lastFrameTime = now;

    this.smoothMouseX += (this.targetMouseX - this.smoothMouseX) * 0.06;
    this.smoothMouseY += (this.targetMouseY - this.smoothMouseY) * 0.06;
    this.smoothDark += (this.targetDark - this.smoothDark) * 0.08;

    this.material.uniforms.uTime.value = (now - this.startTime) * 0.001;
    this.material.uniforms.uScroll.value = this.targetScroll;
    (this.material.uniforms.uMouse.value as THREE.Vector2).set(
      this.smoothMouseX,
      this.smoothMouseY
    );
    this.material.uniforms.uDarkFactor.value = this.smoothDark;

    this.renderer.render(this.scene, this.camera);
    this.rafId = window.requestAnimationFrame(this.animate);
  };

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.stopLoop();
    this.resizeObserver.disconnect();
    this.intersectionObserver?.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibilityHandler);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostHandler);
    this.geometry.dispose();
    this.material.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
