import { useEffect, useRef } from 'react';
import type { MutableRefObject } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ROBOT_MODEL_URL } from '../data/site';

type Props = {
  /** Progresso do scroll da hero, de 0 a 1. 0 = de frente, 1 = girou 180°. */
  progress: MutableRefObject<number>;
  onReady: () => void;
  onFail: () => void;
};

const BLUE = '#1774d0';
const WHEEL_RADIUS = 0.6;
const TRACK_HALF = 0.98;
/** Rotação inicial: começa levemente de três quartos para mostrar volume. */
const BASE_YAW = -0.42;

/** Padrão do número 4 na matriz de LEDs 5x5 do hub. */
const LED_FOUR = ['...#.', '..##.', '.#.#.', '#####', '...#.'];

type Built = { robot: THREE.Group; wheelL: THREE.Object3D | null; wheelR: THREE.Object3D | null };

function buildRobot(logo: THREE.Texture): Built {
  const robot = new THREE.Group();

  const white = new THREE.MeshPhysicalMaterial({ color: '#eef1f5', roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  const grey = new THREE.MeshStandardMaterial({ color: '#aab3bf', roughness: 0.5, metalness: 0.05 });
  const dark = new THREE.MeshStandardMaterial({ color: '#262b33', roughness: 0.62 });
  const rubber = new THREE.MeshStandardMaterial({ color: '#0d0f12', roughness: 0.92 });
  const blue = new THREE.MeshPhysicalMaterial({ color: BLUE, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25 });
  const hole = new THREE.MeshBasicMaterial({ color: '#0a0c10' });
  const ledOn = new THREE.MeshStandardMaterial({ color: '#e6f5ff', emissive: '#5fc4ff', emissiveIntensity: 2.4 });
  const ledOff = new THREE.MeshStandardMaterial({ color: '#303742', roughness: 0.5 });
  const glow = new THREE.MeshStandardMaterial({ color: '#bfe7ff', emissive: '#3aa8ff', emissiveIntensity: 3 });
  const lens = new THREE.MeshPhysicalMaterial({ color: '#05070a', roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 });

  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = robot) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const box = (w: number, h: number, d: number, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, r);

  /* ---------- chassi ---------- */
  add(box(1.5, 0.18, 2.1, 0.06), dark, 0, 0.42, 0.05);
  // vigas laterais com furos
  for (const s of [-1, 1]) {
    add(box(0.12, 0.2, 2.3, 0.05), grey, s * 0.72, 0.56, 0.05);
    for (let i = 0; i < 9; i++) {
      const c = add(new THREE.CircleGeometry(0.045, 16), hole, s * 0.781, 0.56, -1.0 + i * 0.26);
      c.rotation.y = (s * Math.PI) / 2;
    }
  }
  // viga transversal frontal
  add(box(1.56, 0.18, 0.12, 0.05), grey, 0, 0.56, 1.14);
  for (let i = 0; i < 6; i++) add(new THREE.CircleGeometry(0.045, 16), hole, -0.65 + i * 0.26, 0.56, 1.201);

  /* ---------- motores e rodas ---------- */
  const wheels: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    add(box(0.4, 0.5, 0.95, 0.12), white, s * 0.44, 0.62, -0.3);
    const cap = add(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 32), blue, s * 0.66, 0.62, -0.3);
    cap.rotation.z = Math.PI / 2;

    const wheel = new THREE.Group();
    wheel.position.set(s * TRACK_HALF, WHEEL_RADIUS, -0.3);
    robot.add(wheel);
    const spin = new THREE.Group();
    wheel.add(spin);
    wheels.push(spin);

    const tire = add(new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.3, 48), rubber, 0, 0, 0, spin);
    tire.rotation.z = Math.PI / 2;
    // cravos do pneu
    const lug = box(0.32, 0.07, 0.1, 0.02);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const l = add(lug, rubber, 0, Math.cos(a) * (WHEEL_RADIUS + 0.015), Math.sin(a) * (WHEEL_RADIUS + 0.015), spin);
      l.rotation.x = -a;
    }
    const rim = add(new THREE.CylinderGeometry(0.4, 0.4, 0.32, 40), white, 0, 0, 0, spin);
    rim.rotation.z = Math.PI / 2;
    const hubCap = add(new THREE.CylinderGeometry(0.13, 0.13, 0.34, 24), blue, 0, 0, 0, spin);
    hubCap.rotation.z = Math.PI / 2;
    // furos do aro (deixam o giro visível)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const h = add(new THREE.CircleGeometry(0.065, 18), hole, s * 0.161, Math.cos(a) * 0.26, Math.sin(a) * 0.26, spin);
      h.rotation.y = (s * Math.PI) / 2;
    }
  }

  // roda boba (caster)
  add(box(0.3, 0.26, 0.3, 0.06), dark, 0, 0.28, 0.78);
  add(new THREE.SphereGeometry(0.13, 24, 16), grey, 0, 0.13, 0.78);

  /* ---------- hub (cérebro) ---------- */
  const hub = new THREE.Group();
  hub.position.set(0, 1.32, -0.18);
  robot.add(hub);
  add(box(1.32, 1.06, 0.5, 0.14), blue, 0, 0, 0, hub);
  add(box(1.16, 0.9, 0.08, 0.06), white, 0, 0, 0.23, hub);
  add(box(0.74, 0.62, 0.04, 0.03), dark, 0, 0.08, 0.27, hub);
  const led = box(0.09, 0.09, 0.03, 0.015);
  LED_FOUR.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      add(led, ch === '#' ? ledOn : ledOff, -0.26 + c * 0.13, 0.34 - r * 0.13, 0.29, hub);
    });
  });
  const ring = add(new THREE.TorusGeometry(0.06, 0.018, 12, 32), glow, 0, -0.33, 0.275, hub);
  ring.rotation.set(0, 0, 0);
  add(new THREE.CircleGeometry(0.045, 24), white, 0, -0.33, 0.28, hub);
  // portas laterais
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const p = add(box(0.04, 0.12, 0.18, 0.015), dark, s * 0.665, 0.26 - i * 0.26, 0, hub);
      p.rotation.set(0, 0, 0);
    }
  }
  // logo da equipe na traseira do hub
  const logoMat = new THREE.MeshStandardMaterial({ map: logo, transparent: true, roughness: 0.4 });
  const logoMesh = add(new THREE.CircleGeometry(0.34, 48), logoMat, 0, 0.02, -0.252, hub);
  logoMesh.rotation.y = Math.PI;
  add(new THREE.TorusGeometry(0.36, 0.02, 10, 48), white, 0, 0.02, -0.252, hub).rotation.y = Math.PI;

  // suportes do hub
  for (const s of [-1, 1]) add(box(0.1, 0.5, 0.1, 0.03), grey, s * 0.5, 0.72, -0.18);

  /* ---------- sensor de distância (os "olhos") ---------- */
  add(box(0.14, 0.38, 0.12, 0.03), grey, 0, 0.66, 1.02);
  const eyes = new THREE.Group();
  eyes.position.set(0, 0.86, 1.12);
  robot.add(eyes);
  add(box(0.72, 0.3, 0.22, 0.12), white, 0, 0, 0, eyes);
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 32), dark, s * 0.18, 0, 0.1, eyes).rotation.x = Math.PI / 2;
    add(new THREE.TorusGeometry(0.1, 0.016, 12, 40), glow, s * 0.18, 0, 0.135, eyes);
    add(new THREE.CircleGeometry(0.085, 32), lens, s * 0.18, 0, 0.134, eyes);
    add(new THREE.CircleGeometry(0.022, 16), new THREE.MeshBasicMaterial({ color: '#ffffff' }), s * 0.18 + 0.03, 0.035, 0.136, eyes);
  }

  /* ---------- sensores de cor (apontados para o chão) ---------- */
  for (const s of [-1, 1]) {
    add(box(0.2, 0.16, 0.2, 0.04), white, s * 0.36, 0.3, 0.98);
    const c = add(new THREE.CircleGeometry(0.05, 20), glow, s * 0.36, 0.219, 0.98);
    c.rotation.x = Math.PI / 2;
  }

  /* ---------- garra de resgate ---------- */
  add(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 16), grey, 0, 0.46, 1.28).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    add(box(0.09, 0.09, 0.55, 0.03), blue, s * 0.78, 0.4, 1.5);
    add(box(0.26, 0.09, 0.09, 0.03), blue, s * 0.69, 0.4, 1.74);
  }

  /* ---------- caçamba traseira ---------- */
  const basket = new THREE.Group();
  basket.position.set(0, 0.72, -1.12);
  robot.add(basket);
  add(box(1.1, 0.06, 0.5, 0.02), grey, 0, -0.14, 0, basket);
  add(box(1.1, 0.34, 0.06, 0.02), grey, 0, 0.02, -0.25, basket);
  for (const s of [-1, 1]) add(box(0.06, 0.34, 0.5, 0.02), grey, s * 0.55, 0.02, 0, basket);
  for (let i = 0; i < 4; i++) {
    const h = add(new THREE.CircleGeometry(0.04, 14), hole, -0.39 + i * 0.26, 0.02, -0.281, basket);
    h.rotation.y = Math.PI;
  }

  /* ---------- cabos ---------- */
  const cable = new THREE.MeshStandardMaterial({ color: '#15181d', roughness: 0.7 });
  const cables: [number, number, number][][] = [
    [[-0.66, 1.32, -0.18], [-0.82, 1.1, -0.4], [-0.7, 0.95, -0.6], [-0.44, 0.88, -0.55]],
    [[0.66, 1.32, -0.18], [0.82, 1.1, -0.4], [0.7, 0.95, -0.6], [0.44, 0.88, -0.55]],
    [[-0.66, 1.06, -0.18], [-0.78, 1.0, 0.4], [-0.5, 0.95, 0.95], [-0.2, 0.86, 1.02]],
    [[0.66, 1.06, -0.18], [0.78, 1.0, 0.4], [0.55, 0.6, 0.95], [0.36, 0.38, 0.98]],
  ];
  for (const pts of cables) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    add(new THREE.TubeGeometry(curve, 40, 0.022, 8, false), cable);
  }

  // centraliza o eixo de giro entre a garra (frente) e a caçamba (trás)
  robot.position.z = -0.18;

  return { robot, wheelL: wheels[0], wheelR: wheels[1] };
}

function makeShadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, 'rgba(0,0,0,0.85)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.35)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function disposeTree(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
    else mat?.dispose();
  });
}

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
    const target = new THREE.Vector3(0, 0.95, 0.15);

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

    let wheelL: THREE.Object3D | null = null;
    let wheelR: THREE.Object3D | null = null;
    let disposed = false;

    const logo = new THREE.TextureLoader().load('./images/brasao-quarteto.png');
    logo.colorSpace = THREE.SRGBColorSpace;
    logo.anisotropy = 4;

    const useProcedural = () => {
      const built = buildRobot(logo);
      pivot.add(built.robot);
      wheelL = built.wheelL;
      wheelR = built.wheelR;
    };

    if (ROBOT_MODEL_URL) {
      import('three/examples/jsm/loaders/GLTFLoader.js')
        .then(({ GLTFLoader }) => new GLTFLoader().loadAsync(ROBOT_MODEL_URL!))
        .then((gltf) => {
          if (disposed) return;
          const model = gltf.scene;
          const bounds = new THREE.Box3().setFromObject(model);
          const size = bounds.getSize(new THREE.Vector3());
          const scale = 1.9 / Math.max(size.y, 0.001);
          model.scale.setScalar(scale);
          bounds.setFromObject(model);
          const center = bounds.getCenter(new THREE.Vector3());
          model.position.set(-center.x, -bounds.min.y, -center.z);
          pivot.add(model);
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
      const fitWidth = 4.2 / aspect;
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

      // giro no próprio eixo: rodas em sentidos opostos, como um robô de tração diferencial
      const roll = (smooth * Math.PI * TRACK_HALF) / WHEEL_RADIUS;
      if (wheelL) wheelL.rotation.x = roll;
      if (wheelR) wheelR.rotation.x = -roll;

      ring1.scale.setScalar(1 + Math.sin(t * 1.6) * 0.015);
      renderer.render(scene, camera);
      if (first) {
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
