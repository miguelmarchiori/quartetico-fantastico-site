import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/*
 * Modelo 3D do robô do Quarteto Fantástico (OBR Resgate), feito a partir da foto do robô real:
 * esteiras pretas com rodas cinza, viga magenta lateral, hub amarelo em pé, blocos azul-claro e magenta,
 * caixa branca na frente com o sensor de distância e o adesivo com o logo + QR code, e cabos brancos.
 *
 * Eixos: +z = frente do robô, +y = cima, origem no chão, no centro do robô.
 */

export type RobotModel = {
  robot: THREE.Group;
  /** Distância (em unidades da cena) que cada esteira percorreu; o lado -x anda para frente. */
  update: (dist: number) => void;
};

/* ---------- medidas das esteiras ---------- */
const TRACK_X = 0.92; // centro de cada esteira no eixo x
const TRACK_W = 0.3; // largura da esteira
const R = 0.3; // raio das pontas da esteira
const YC = 0.33; // altura do centro das pontas
const ZA = -0.95; // centro da ponta traseira
const ZB = 0.35; // centro da ponta dianteira
const BELT = 0.07; // espessura da borracha
const L = ZB - ZA;
const PERIM = 2 * L + 2 * Math.PI * R;
const LUGS = 40;
const ROLLER_R = 0.21;
const ROLLERS_Z = [ZA, (ZA + ZB) / 2, ZB];

/** Ponto e normal (para fora) na superfície externa da esteira, no plano z/y. */
function trackPoint(s: number) {
  s = ((s % PERIM) + PERIM) % PERIM;
  const arc = Math.PI * R;
  if (s < L) return { z: ZA + s, y: YC - R, nz: 0, ny: -1 };
  if (s < L + arc) {
    const a = (s - L) / R;
    const nz = Math.sin(a), ny = -Math.cos(a);
    return { z: ZB + R * nz, y: YC + R * ny, nz, ny };
  }
  if (s < 2 * L + arc) return { z: ZB - (s - L - arc), y: YC + R, nz: 0, ny: 1 };
  const a = (s - 2 * L - arc) / R;
  const nz = -Math.sin(a), ny = Math.cos(a);
  return { z: ZA + R * nz, y: YC + R * ny, nz, ny };
}

function stadium<T extends THREE.Path>(path: T, r: number): T {
  path.moveTo(ZA, YC - r);
  path.lineTo(ZB, YC - r);
  path.absarc(ZB, YC, r, -Math.PI / 2, Math.PI / 2, false);
  path.lineTo(ZA, YC + r);
  path.absarc(ZA, YC, r, Math.PI / 2, (3 * Math.PI) / 2, false);
  return path;
}

/** QR code decorativo (o adesivo do robô real tem um). */
function makeQrTexture() {
  const n = 25;
  const px = 10;
  const c = document.createElement('canvas');
  c.width = c.height = (n + 4) * px;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#111111';
  let seed = 44;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const finder = (x: number, y: number) => x < 8 && y < 8;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (finder(x, y) || finder(n - 1 - x, y) || finder(x, n - 1 - y)) continue;
      if (rand() > 0.52) g.fillRect((x + 2) * px, (y + 2) * px, px, px);
    }
  }
  const drawFinder = (fx: number, fy: number) => {
    g.fillRect((fx + 2) * px, (fy + 2) * px, 7 * px, 7 * px);
    g.fillStyle = '#ffffff';
    g.fillRect((fx + 3) * px, (fy + 3) * px, 5 * px, 5 * px);
    g.fillStyle = '#111111';
    g.fillRect((fx + 4) * px, (fy + 4) * px, 3 * px, 3 * px);
  };
  drawFinder(0, 0);
  drawFinder(n - 7, 0);
  drawFinder(0, n - 7);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,244,214,0.95)');
  grad.addColorStop(0.35, 'rgba(255,236,190,0.35)');
  grad.addColorStop(1, 'rgba(255,236,190,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function buildRobot(logo: THREE.Texture): RobotModel {
  const robot = new THREE.Group();

  const plastic = (color: string, roughness = 0.38) =>
    new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.45, clearcoatRoughness: 0.35 });
  const yellow = plastic('#f5b70a');
  const azure = plastic('#36aebf');
  const magenta = plastic('#c42a78');
  const black = plastic('#1c1e22', 0.5);
  const grey = plastic('#8b9198', 0.45);
  const white = plastic('#f3f3f0', 0.4);
  const blue = plastic('#1e5aa8');
  const paper = new THREE.MeshStandardMaterial({ color: '#f1f0ec', roughness: 0.92 });
  const rubber = new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.9 });
  const hole = new THREE.MeshBasicMaterial({ color: '#08090b' });
  const cable = new THREE.MeshStandardMaterial({ color: '#ecebe5', roughness: 0.55 });
  const lens = new THREE.MeshPhysicalMaterial({ color: '#040506', roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04 });
  const ledOn = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#eaf6ff', emissiveIntensity: 2.2 });
  const ledOff = new THREE.MeshStandardMaterial({ color: '#2f343b', roughness: 0.5 });

  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = robot) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const box = (w: number, h: number, d: number, r = 0.035) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2));
  const holeGeo = new THREE.CircleGeometry(0.032, 14);
  /** Furos de peça Technic numa face. axis: para onde a face aponta. */
  const holes = (axis: 'x' | 'z' | '-x' | '-z' | 'y', pts: [number, number, number][], parent: THREE.Object3D = robot) => {
    for (const [x, y, z] of pts) {
      const h = add(holeGeo, hole, x, y, z, parent);
      if (axis === 'x') h.rotation.y = Math.PI / 2;
      if (axis === '-x') h.rotation.y = -Math.PI / 2;
      if (axis === '-z') h.rotation.y = Math.PI;
      if (axis === 'y') h.rotation.x = -Math.PI / 2;
    }
  };
  const tube = (pts: [number, number, number][], radius = 0.024, mat: THREE.Material = cable) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'catmullrom', 0.5);
    return add(new THREE.TubeGeometry(curve, 64, radius, 8, false), mat);
  };

  /* =========================================================
     Esteiras
     ========================================================= */
  const ringShape = stadium(new THREE.Shape(), R);
  ringShape.holes.push(stadium(new THREE.Path(), R - BELT));
  const beltGeo = new THREE.ExtrudeGeometry(ringShape, {
    depth: TRACK_W, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 32,
  });
  beltGeo.translate(0, 0, -TRACK_W / 2);
  const lugGeo = box(TRACK_W + 0.03, 0.04, 0.075, 0.012);
  const dummy = new THREE.Object3D();

  type Side = { sign: number; lugs: THREE.InstancedMesh; rollers: THREE.Object3D[] };
  const sides: Side[] = [];

  for (const sign of [-1, 1]) {
    const x = sign * TRACK_X;
    const belt = add(beltGeo, rubber, x, 0, 0);
    belt.rotation.y = -Math.PI / 2;

    const lugs = new THREE.InstancedMesh(lugGeo, rubber, LUGS);
    robot.add(lugs);

    const rollers: THREE.Object3D[] = [];
    for (const rz of ROLLERS_Z) {
      const spin = new THREE.Group();
      spin.position.set(x, YC, rz);
      robot.add(spin);
      rollers.push(spin);
      add(new THREE.CylinderGeometry(ROLLER_R, ROLLER_R, TRACK_W - 0.04, 32), grey, 0, 0, 0, spin).rotation.z = Math.PI / 2;
      // aro com furos (deixa o giro visível) e bucha amarela no centro
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const h = add(new THREE.CircleGeometry(0.038, 14), hole, sign * ((TRACK_W - 0.04) / 2 + 0.002), Math.cos(a) * 0.13, Math.sin(a) * 0.13, spin);
        h.rotation.y = (sign * Math.PI) / 2;
      }
      add(new THREE.CylinderGeometry(0.045, 0.045, TRACK_W + 0.08, 16), yellow, 0, 0, 0, spin).rotation.z = Math.PI / 2;
    }
    sides.push({ sign, lugs, rollers });

    // viga magenta por fora da esteira, com pinos amarelos
    const bx = sign * (TRACK_X + TRACK_W / 2 + 0.07);
    add(box(0.08, 0.13, 1.5, 0.04), magenta, bx, 0.17, (ZA + ZB) / 2 - 0.02);
    holes(sign > 0 ? 'x' : '-x', Array.from({ length: 10 }, (_, i) => [bx + sign * 0.041, 0.17, ZA - 0.05 + i * 0.15] as [number, number, number]));
    for (const pz of [ZA + 0.32, ZB - 0.32]) {
      add(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 14), yellow, bx + sign * 0.05, 0.17, pz).rotation.z = Math.PI / 2;
    }
    // motor (azul-claro) que puxa a esteira pela roda traseira
    add(box(0.36, 0.44, 0.72, 0.1), azure, sign * 0.5, 0.56, -0.62);
    add(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 28), grey, sign * 0.69, 0.56, -0.62).rotation.z = Math.PI / 2;
  }

  /* =========================================================
     Chassi e miolo
     ========================================================= */
  add(box(1.5, 0.12, 1.75, 0.03), black, 0, 0.32, -0.3);
  // viga azul transversal e blocos do centro
  add(box(1.36, 0.13, 0.13, 0.04), azure, 0, 0.44, 0.42);
  holes('z', Array.from({ length: 8 }, (_, i) => [-0.56 + i * 0.16, 0.44, 0.487] as [number, number, number]));
  add(box(0.32, 0.32, 0.34, 0.06), azure, 0, 0.6, 0.18);
  for (const s of [-1, 1]) {
    add(box(0.27, 0.34, 0.3, 0.05), magenta, s * 0.31, 0.62, 0.2);
    holes('z', [[s * 0.31, 0.68, 0.352], [s * 0.31, 0.56, 0.352]]);
    add(box(0.24, 0.24, 0.26, 0.05), azure, s * 0.34, 0.86, 0.06);
  }
  add(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 14), blue, 0.3, 0.86, 0.22).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 14), blue, -0.34, 0.6, 0.36).rotation.x = Math.PI / 2;

  /* =========================================================
     Hub amarelo em pé + estrutura de cima
     ========================================================= */
  const hub = new THREE.Group();
  hub.position.set(0, 1.08, -0.22);
  robot.add(hub);
  add(box(0.92, 0.86, 0.38, 0.09), yellow, 0, 0, 0, hub);
  // grade de furos na face da frente (como na foto)
  const grid: [number, number, number][] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) grid.push([-0.3 + c * 0.15, 0.27 - r * 0.15, 0.192]);
  holes('z', grid, hub);
  // face de trás: tela branca com a matriz de LEDs mostrando o "4"
  add(box(0.74, 0.7, 0.04, 0.03), white, 0, 0, -0.19, hub);
  add(box(0.5, 0.5, 0.02, 0.02), new THREE.MeshStandardMaterial({ color: '#15181c', roughness: 0.5 }), 0, 0.05, -0.212, hub);
  const ledGeo = box(0.065, 0.065, 0.02, 0.01);
  ['...#.', '..##.', '.#.#.', '#####', '...#.'].forEach((row, r) => {
    [...row].forEach((ch, c) => add(ledGeo, ch === '#' ? ledOn : ledOff, 0.18 - c * 0.09, 0.23 - r * 0.09, -0.222, hub));
  });
  add(new THREE.TorusGeometry(0.045, 0.012, 10, 28), ledOn, 0, -0.27, -0.215, hub);

  // colunas amarelas laterais e o eixo de cima
  for (const s of [-1, 1]) {
    add(box(0.1, 1.05, 0.1, 0.03), yellow, s * 0.52, 1.03, -0.04);
    holes(s > 0 ? 'x' : '-x', Array.from({ length: 6 }, (_, i) => [s * 0.571, 0.62 + i * 0.16, -0.04] as [number, number, number]));
  }
  add(new THREE.CylinderGeometry(0.028, 0.028, 1.5, 12), grey, 0, 1.5, -0.04).rotation.z = Math.PI / 2;
  // engrenagem preta + buchas na ponta esquerda, conector azul na direita
  const gear = new THREE.Group();
  gear.position.set(-0.66, 1.5, -0.04);
  robot.add(gear);
  add(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 24), black, 0, 0, 0, gear).rotation.z = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const t = add(box(0.06, 0.05, 0.04, 0.008), black, 0, Math.cos(a) * 0.115, Math.sin(a) * 0.115, gear);
    t.rotation.x = -a;
  }
  add(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 14), yellow, -0.75, 1.5, -0.04).rotation.z = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 14), blue, 0.66, 1.5, -0.04).rotation.z = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 14), yellow, 0.75, 1.5, -0.04).rotation.z = Math.PI / 2;
  // pinos pretos com pontas amarelas espetados no topo (canto esquerdo)
  for (const [px, pz] of [[-0.44, -0.34], [-0.3, -0.36]]) {
    add(new THREE.CylinderGeometry(0.028, 0.028, 0.22, 12), black, px, 1.6, pz);
    add(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 12), yellow, px, 1.72, pz);
  }
  add(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 12), blue, 0.52, 1.6, -0.04);

  // bloco branco sobre base azul (canto traseiro esquerdo)
  add(box(0.36, 0.16, 0.38, 0.04), azure, -0.56, 0.86, -0.82);
  add(box(0.32, 0.3, 0.34, 0.07), white, -0.56, 1.08, -0.82);
  holes('-x', [[-0.721, 1.12, -0.88], [-0.721, 1.12, -0.76]]);
  add(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 12), blue, -0.56, 1.27, -0.82);

  /* =========================================================
     Frente: braços pretos + caixa branca com sensor
     ========================================================= */
  for (const s of [-1, 1]) {
    add(box(0.1, 0.12, 0.72, 0.03), black, s * 0.6, 0.5, 0.74);
    add(box(0.1, 0.46, 0.1, 0.03), black, s * 0.6, 0.3, 1.1);
    holes(s > 0 ? 'x' : '-x', [0.5, 0.66, 0.82, 0.98].map((z) => [s * 0.651, 0.5, z] as [number, number, number]));
  }
  // caixa branca (encapada com papel) na frente
  add(box(0.98, 0.38, 0.62, 0.05), paper, 0, 0.26, 1.04);
  // sensor de distância: os dois "olhos"
  add(box(0.46, 0.21, 0.07, 0.04), black, 0.1, 0.24, 1.36);
  for (const ex of [-0.11, 0.11]) {
    add(new THREE.CircleGeometry(0.066, 32), lens, 0.1 + ex, 0.24, 1.397);
    add(new THREE.TorusGeometry(0.068, 0.012, 10, 36), grey, 0.1 + ex, 0.24, 1.396);
    add(new THREE.CircleGeometry(0.016, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 0.1 + ex + 0.022, 0.262, 1.399);
  }
  // adesivo em cima: QR code + logo da equipe
  const top = 0.451;
  const qr = add(new THREE.PlaneGeometry(0.26, 0.26), new THREE.MeshStandardMaterial({ map: makeQrTexture(), roughness: 0.8 }), -0.16, top, 1.08);
  qr.rotation.x = -Math.PI / 2;
  const logoMat = new THREE.MeshStandardMaterial({ map: logo, transparent: true, roughness: 0.6 });
  const sticker = add(new THREE.CircleGeometry(0.12, 40), logoMat, 0.24, top, 0.94);
  sticker.rotation.x = -Math.PI / 2;

  // luz do sensor de cor batendo no chão (como na foto)
  const glowMat = new THREE.MeshBasicMaterial({ map: makeGlowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const glow = add(new THREE.PlaneGeometry(0.9, 0.9), glowMat, -0.42, 0.006, 1.22);
  glow.rotation.x = -Math.PI / 2;
  add(new THREE.CircleGeometry(0.05, 20), new THREE.MeshBasicMaterial({ color: '#fff3d6' }), -0.42, 0.072, 1.18).rotation.x = Math.PI / 2;
  add(box(0.18, 0.08, 0.18, 0.03), black, -0.42, 0.11, 1.18);

  /* =========================================================
     Cabos brancos
     ========================================================= */
  tube([[-0.3, 1.5, -0.2], [-0.62, 1.42, 0.05], [-0.84, 1.0, 0.3], [-0.72, 0.62, 0.55], [-0.6, 0.56, 0.78]]);
  tube([[0.3, 1.5, -0.2], [0.7, 1.4, 0.02], [0.86, 0.98, 0.25], [0.74, 0.62, 0.46], [0.6, 0.56, 0.6]]);
  tube([[-0.18, 1.51, -0.05], [-0.05, 1.78, 0.12], [0.3, 1.66, 0.24], [0.44, 1.22, 0.3], [0.32, 0.86, 0.22]]);
  tube([[0.05, 0.66, 0.05], [0.12, 0.72, 0.5], [0.08, 0.52, 0.8], [0.08, 0.46, 0.86]]);
  tube([[-0.46, 1.2, -0.42], [-0.82, 1.18, -0.6], [-0.78, 0.96, -0.82], [-0.72, 0.98, -0.82]]);
  for (const s of [-1, 1]) tube([[s * 0.4, 0.86, -0.42], [s * 0.66, 0.92, -0.38], [s * 0.7, 0.76, -0.5], [s * 0.6, 0.7, -0.62]]);

  // centraliza o eixo de giro entre a traseira das esteiras e a frente da caixa
  robot.position.z = -0.06;

  const update = (dist: number) => {
    for (const { sign, lugs, rollers } of sides) {
      // lado -x anda para frente: a parte de baixo da esteira corre para trás em relação ao robô
      const shift = sign * dist;
      const roll = (-sign * dist) / ROLLER_R;
      for (let i = 0; i < LUGS; i++) {
        const p = trackPoint((i / LUGS) * PERIM + shift);
        dummy.position.set(sign * TRACK_X, p.y + p.ny * 0.017, p.z + p.nz * 0.017);
        dummy.rotation.set(Math.atan2(p.nz, p.ny), 0, 0);
        dummy.updateMatrix();
        lugs.setMatrixAt(i, dummy.matrix);
      }
      lugs.instanceMatrix.needsUpdate = true;
      for (const r of rollers) r.rotation.x = roll;
    }
  };
  update(0);

  return { robot, update };
}
