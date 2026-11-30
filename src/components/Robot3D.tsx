import { useEffect, useRef } from 'react';
import type { MutableRefObject } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ROBOT_MODEL_FIX, ROBOT_MODEL_URL } from '../data/site';
import { buildRobot } from './robotModel';
import { disposeTree, makeShadowTexture } from './threeUtils';

type Props = {
  /** Progresso do scroll da hero, de 0 a 1. 0 = de frente, 1 = girou 180°. */
  progress: MutableRefObject<number>;
  onReady: () => void;
  onFail: () => void;
};

/** Rotação inicial: de três quartos, como na foto do robô (frente para a direita, esteira à esquerda). */
const BASE_YAW = 0.62;
/** Metade da distância entre as esteiras: define quanto cada uma anda num giro de 180°. */
const TRACK_HALF = 0.92;
/** Maior medida horizontal do robô .glb na cena (quanto maior, maior ele aparece na hero). */
const GLB_SIZE = 4.1;

export default function Robot3D({ progress, onReady, onFail }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const cb = useRef({ onReady, onFail });
  cb.current = { onReady, onFail };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      cb.current.onFail();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.55;

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    const target = new THREE.Vector3(0, 0.82, 0);

    scene.add(new THREE.HemisphereLight('#cfe4ff', '#020408', 0.5));
    const key = new THREE.DirectionalLight('#ffffff', 2.4);
    key.position.set(4, 6, 6);
    scene.add(key);
    const rimL = new THREE.DirectionalLight('#2f86ff', 5);
    rimL.position.set(-6, 3, -4);
    scene.add(rimL);
    const rimR = new THREE.DirectionalLight('#8fd3ff', 2.6);
    rimR.position.set(6, 2.5, -5);
    scene.add(rimR);

    // chão: sombra suave + anéis azuis
    const floor = new THREE.Group();
    scene.add(floor);
    const shadowTex = makeShadowTexture();
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.002;
    floor.add(shadow);
    const ringMat = new THREE.MeshBasicMaterial({ color: '#2f86ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
    const ring1 = new THREE.Mesh(new THREE.RingGeometry(1.9, 1.93, 96), ringMat);
    ring1.rotation.x = -Math.PI / 2;
    floor.add(ring1);
    const ring2Mat = ringMat.clone();
    ring2Mat.opacity = 0.2;
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(2.35, 2.36, 96), ring2Mat);
    ring2.rotation.x = -Math.PI / 2;
    floor.add(ring2);

    const pivot = new THREE.Group();
    scene.add(pivot);

    let updateRobot: ((dist: number) => void) | null = null;
    let hasModel = false;
    let disposed = false;

    const logo = new THREE.TextureLoader().load('./images/brasao-quarteto.png');
    logo.colorSpace = THREE.SRGBColorSpace;
    logo.anisotropy = 4;

    const useProcedural = () => {
      const built = buildRobot(logo);
      pivot.add(built.robot);
      updateRobot = built.update;
      hasModel = true;
    };

    if (ROBOT_MODEL_URL) {
      import('three/examples/jsm/loaders/GLTFLoader.js')
        .then(({ GLTFLoader }) => new GLTFLoader().loadAsync(ROBOT_MODEL_URL!))
        .then((gltf) => {
          if (disposed) return;
          const deg = THREE.MathUtils.degToRad;
          // endireita o modelo: inclinação da foto, depois deixa a frente em +z, depois acerta o nariz
          const fix = new THREE.Group();
          fix.add(gltf.scene);
          fix.rotation.set(deg(ROBOT_MODEL_FIX.tiltX), deg(ROBOT_MODEL_FIX.yaw), deg(ROBOT_MODEL_FIX.rollZ), 'YZX');
          const level = new THREE.Group();
          level.add(fix);
          level.rotation.set(deg(ROBOT_MODEL_FIX.pitch), 0, deg(ROBOT_MODEL_FIX.roll), 'ZYX');
          const model = new THREE.Group();
          model.add(level);
          // a textura já tem a luz da foto: material fosco, sem brilho de plástico
          gltf.scene.traverse((o) => {
            const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
            if (mat && 'roughness' in mat) {
              mat.roughness = 0.85;
              mat.metalness = 0;
              mat.envMapIntensity = 0.6;
            }
          });
          const bounds = new THREE.Box3().setFromObject(model);
          const size = bounds.getSize(new THREE.Vector3());
          model.scale.setScalar(GLB_SIZE / Math.max(size.x, size.z, 0.001));
          floor.scale.setScalar(GLB_SIZE / 3.6); // anéis e sombra acompanham o tamanho
          bounds.setFromObject(model);
          const center = bounds.getCenter(new THREE.Vector3());
          model.position.set(-center.x, -bounds.min.y - ROBOT_MODEL_FIX.sink * GLB_SIZE, -center.z);
          pivot.add(model);
          // mira a câmera no meio do robô (a altura muda de modelo para modelo)
          target.y = (bounds.max.y - bounds.min.y) * 0.5 - ROBOT_MODEL_FIX.sink * GLB_SIZE;
          resize();
          hasModel = true;
        })
        .catch(() => !disposed && useProcedural());
    } else {
      useProcedural();
    }

    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      const aspect = w / h;
      camera.aspect = aspect;
      // garante que o robô caiba na largura em telas estreitas (celular)
      const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const fitHeight = 4.6;
      const fitWidth = 4.9 / aspect;
      const dist = Math.max(fitHeight, fitWidth) / (2 * tanHalf);
      camera.position.set(0, target.y + dist * 0.2, dist);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointer = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    if (finePointer && !reduceMotion) window.addEventListener('pointermove', onPointer, { passive: true });

    const clock = new THREE.Clock();
    let smooth = progress.current;
    let raf = 0;
    let running = false;
    let first = true;

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      smooth += (progress.current - smooth) * (1 - Math.exp(-dt * 7));
      pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 3));
      pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 3));

      pivot.rotation.y = BASE_YAW + smooth * Math.PI + pointer.x * 0.18;
      pivot.rotation.x = pointer.y * 0.05;
      pivot.position.y = reduceMotion ? 0 : Math.sin(t * 1.3) * 0.035;

      // giro no próprio eixo: cada esteira anda num sentido, como no robô de verdade
      updateRobot?.(smooth * Math.PI * TRACK_HALF);

      ring1.scale.setScalar(1 + Math.sin(t * 1.6) * 0.015);
      renderer.render(scene, camera);
      if (first && hasModel) {
        first = false;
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
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()), { rootMargin: '100px' });
    io.observe(host);

    return () => {
      disposed = true;
      stop();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onPointer);
      disposeTree(scene);
      shadowTex.dispose();
      logo.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [progress]);

  return <div ref={hostRef} className="robot-canvas" />;
}
