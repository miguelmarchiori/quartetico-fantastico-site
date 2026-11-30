import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CAMISA } from '../data/site';
import { buildJersey } from './jerseyModel';
import { disposeTree, makeShadowTexture } from './threeUtils';

export type JerseyView = 'frente' | 'costas' | 'manga';

type Props = {
  /** Vista pedida pelos botões; `request` muda a cada clique para repetir a mesma vista. */
  view: JerseyView | null;
  request: number;
  onReady: () => void;
  onFail: () => void;
};

const VIEW_YAW: Record<JerseyView, number> = { frente: 0, costas: Math.PI, manga: 1.05 };

const loadImage = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = src;
  });

const loadFonts = () =>
  Promise.race([
    Promise.all([
      document.fonts.load('italic 500 64px "Barlow Condensed"'),
      document.fonts.load('600 64px "Barlow Condensed"'),
      document.fonts.load('700 64px "Barlow Condensed"'),
    ]),
    new Promise((r) => setTimeout(r, 2500)),
  ]).catch(() => undefined);

export default function Jersey3D({ view, request, onReady, onFail }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const cb = useRef({ onReady, onFail });
  cb.current = { onReady, onFail };
  const ctl = useRef({ yaw: -0.5, target: -0.5, pitch: 0, targetPitch: 0, auto: true });

  // botões de vista: gira pelo caminho mais curto e para o giro automático
  useEffect(() => {
    if (!view) return;
    const c = ctl.current;
    const desired = VIEW_YAW[view];
    const diff = Math.atan2(Math.sin(desired - c.target), Math.cos(desired - c.target));
    c.target += diff;
    c.targetPitch = 0;
    c.auto = false;
  }, [view, request]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      cb.current.onFail();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.28;
    scene.add(new THREE.HemisphereLight('#e6efff', '#05070c', 0.45));
    const key = new THREE.DirectionalLight('#ffffff', 1.9);
    key.position.set(3, 5, 6);
    scene.add(key);
    const fill = new THREE.DirectionalLight('#cfe0ff', 0.8);
    fill.position.set(-5, 2, 4);
    scene.add(fill);
    const rim = new THREE.DirectionalLight('#3b8cff', 3.2);
    rim.position.set(-3, 3, -6);
    scene.add(rim);

    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
    const target = new THREE.Vector3(0, 0.05, 0);

    const shadowTex = makeShadowTexture();
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.6),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.55, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -1.62;
    scene.add(shadow);

    const pivot = new THREE.Group();
    scene.add(pivot);

    let disposed = false;
    let ready = false;
    Promise.all([
      loadImage('./images/brasao-quarteto.png'),
      loadImage('./images/camisa/obr.webp'),
      loadImage('./images/camisa/sesi.webp'),
      loadFonts(),
    ]).then(([logo, obr, sesi]) => {
      if (disposed) return;
      if (!logo) {
        cb.current.onFail();
        return;
      }
      pivot.add(buildJersey({ logo, obr, sesi, nome: CAMISA.nome, numero: CAMISA.numero }, renderer.capabilities.getMaxAnisotropy()));
      ready = true;
    });

    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const dist = Math.max(3.45, 3.4 / camera.aspect) / (2 * tanHalf);
      camera.position.set(0, 0.45, dist);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    // arrastar para girar (na vertical a página continua rolando)
    const c = ctl.current;
    let drag: { id: number; x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      c.auto = false;
      host.setPointerCapture(e.pointerId);
      host.classList.add('is-dragging');
    };
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      c.target += (e.clientX - drag.x) * 0.011;
      c.targetPitch = Math.max(-0.3, Math.min(0.3, c.targetPitch + (e.clientY - drag.y) * 0.003));
      drag.x = e.clientX;
      drag.y = e.clientY;
    };
    const up = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      host.classList.remove('is-dragging');
    };
    host.addEventListener('pointerdown', down);
    host.addEventListener('pointermove', move);
    host.addEventListener('pointerup', up);
    host.addEventListener('pointercancel', up);

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) c.auto = false;

    const clock = new THREE.Clock();
    let raf = 0;
    let running = false;
    let announced = false;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      if (c.auto) c.target += dt * 0.4;
      const k = 1 - Math.exp(-dt * 6);
      c.yaw += (c.target - c.yaw) * k;
      c.pitch += (c.targetPitch - c.pitch) * k;
      pivot.rotation.y = c.yaw;
      pivot.rotation.x = c.pitch;
      pivot.position.y = reduceMotion ? 0 : Math.sin(t * 1.1) * 0.03;
      renderer.render(scene, camera);
      if (ready && !announced) {
        announced = true;
        cb.current.onReady();
      }
    };
    const start = () => {
      if (running) return;
      running = true;
      clock.getDelta();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()), { rootMargin: '120px' });
    io.observe(host);

    return () => {
      disposed = true;
      stop();
      io.disconnect();
      ro.disconnect();
      host.removeEventListener('pointerdown', down);
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerup', up);
      host.removeEventListener('pointercancel', up);
      disposeTree(scene);
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className="jersey-canvas" />;
}
