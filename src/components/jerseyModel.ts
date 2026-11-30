import * as THREE from 'three';

/*
 * Camisa oficial do Quarteto Fantástico em 3D, no estilo "manequim invisível".
 * Corpo preto → azul com manchas pontilhadas, mangas raglan brancas, gola V branca,
 * filete branco nas laterais, escudo do 4 no peito, Colégio SESI na barra,
 * "Quarteto Fantástico" + número + nome nas costas e patches nas mangas.
 *
 * Eixos: +z = frente da camisa, +y = cima, barra da camisa em y = 0.
 */

export type JerseyArt = {
  logo: HTMLImageElement;
  obr: HTMLImageElement | null;
  sesi: HTMLImageElement | null;
  nome: string;
  numero: string;
};

/* ---------- medidas ---------- */
const RIM = 2.42; // onde o tronco vira ombro (frente/costas)
const NECK = 2.8; // altura da gola
const ARMPIT = 2.0; // onde termina o raglan
const SHOULDER_DROP = -0.08; // nas laterais o tronco sobe um pouco mais (ombro menos inclinado)
const TORSO_ROWS = 64;
const YOKE_ROWS = 16;
const SEG = 160;
const VS = TORSO_ROWS / (TORSO_ROWS + YOKE_ROWS);
const TEX_W = 2048;
const TEX_H = 1024;

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const table = (pts: [number, number][], t: number) => {
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) {
      const [t0, a0] = pts[i - 1];
      const [t1, a1] = pts[i];
      return a0 + (a1 - a0) * smooth(t0, t1, t);
    }
  }
  return pts[pts.length - 1][1];
};
// meia-largura (a) e meia-profundidade (b) do tronco ao longo da altura
const A_TABLE: [number, number][] = [[0, 0.95], [0.32, 0.9], [0.7, 0.98], [1, 0.98]];
const B_TABLE: [number, number][] = [[0, 0.37], [0.32, 0.35], [0.7, 0.45], [1, 0.42]];

type P = { x: number; y: number; z: number };

function torsoPoint(theta: number, t: number): P {
  const a = table(A_TABLE, t);
  const b = table(B_TABLE, t);
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const wrinkle = 1 + 0.007 * Math.sin(7 * theta) * Math.sin(5 * Math.PI * t);
  return {
    x: -a * c * wrinkle,
    y: t * RIM - SHOULDER_DROP * c * c * smooth(0.78, 1, t),
    z: b * s * wrinkle,
  };
}

/** Gola V: a frente (theta = π/2) desce em V. */
function neckPoint(theta: number): P {
  const d = Math.abs(theta - Math.PI / 2);
  const dip = d < 0.62 ? 0.26 * (1 - d / 0.62) : 0;
  return { x: -0.31 * Math.cos(theta), y: NECK - dip, z: 0.27 * Math.sin(theta) - 0.04 };
}

/** Superfície do corpo: u dá a volta (0.25 = frente, 0.75 = costas), v sobe da barra até a gola. */
function bodyPoint(u: number, v: number): P {
  const theta = u * Math.PI * 2;
  if (v <= VS) return torsoPoint(theta, v / VS);
  const s = (v - VS) / (1 - VS);
  const p0 = torsoPoint(theta, 1);
  const p1 = neckPoint(theta);
  // frente/costas: sobe na vertical e curva para dentro (sem quina na emenda);
  // laterais: rampa reta do ombro até a gola
  const e = Math.sin(theta) ** 2;
  const fy = e * Math.sin((s * Math.PI) / 2) + (1 - e) * s;
  const fxz = e * (1 - Math.cos((s * Math.PI) / 2)) + (1 - e) * s;
  const bulge = 1 + 0.04 * Math.sin(Math.PI * s) * (1 - e);
  return {
    x: (p0.x + (p1.x - p0.x) * fxz) * bulge,
    y: p0.y + (p1.y - p0.y) * fy,
    z: (p0.z + (p1.z - p0.z) * fxz) * bulge,
  };
}

/** A parte branca do corpo: raglan (ombros) e o filete lateral. */
function isWhite(u: number, v: number) {
  const theta = u * Math.PI * 2;
  const c = Math.abs(Math.cos(theta));
  const p = bodyPoint(u, v);
  if (v > VS) {
    // no ombro, a costura do raglan continua a mesma diagonal até a gola
    if (Math.abs(Math.sin(theta)) < 0.6) return true;
    const k = Math.min(1, Math.max(0, (p.y - RIM) / (NECK - RIM)));
    return Math.abs(p.x) > 0.5 - k * 0.34;
  }
  if (p.y > ARMPIT) {
    const rag = 0.98 - ((p.y - ARMPIT) / (RIM - ARMPIT)) * 0.48;
    if (Math.abs(p.x) > rag) return true;
  }
  return c > 0.996;
}

function gridGeometry(cols: number, rows: number, fn: (u: number, v: number) => P) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const u = i / cols;
      const v = j / rows;
      const p = fn(u, v);
      pos.push(p.x, p.y, p.z);
      uv.push(u, v);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i;
      const b = a + 1;
      const c = a + cols + 1;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ---------- textura do corpo ---------- */

const NAVY = '#0a1020';

function dotPattern(ctx: CanvasRenderingContext2D, color: string) {
  const t = document.createElement('canvas');
  t.width = t.height = 7;
  const g = t.getContext('2d')!;
  g.fillStyle = color;
  g.beginPath();
  g.arc(3.5, 3.5, 1.5, 0, Math.PI * 2);
  g.fill();
  return ctx.createPattern(t, 'repeat')!;
}

function makeBodyTexture(art: JerseyArt, maxAniso: number) {
  const W = TEX_W;
  const H = TEX_H;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  const rowOf = (y: number) => (1 - (y / RIM) * VS) * H; // linha do canvas para uma altura do tronco
  const ky = (VS * H) / RIM; // px por unidade, vertical
  const kx = W / (2 * Math.PI * 0.96); // px por unidade, horizontal (frente/costas)

  // degradê preto → azul, como na camisa
  const grad = ctx.createLinearGradient(0, rowOf(RIM), 0, rowOf(0));
  grad.addColorStop(0, NAVY);
  grad.addColorStop(0.42, '#0b1426');
  grad.addColorStop(0.6, '#0b3480');
  grad.addColorStop(0.8, '#0f55bf');
  grad.addColorStop(1, '#1667d6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // manchas pontilhadas
  const light = dotPattern(ctx, 'rgba(150,170,205,0.2)');
  const darkDots = dotPattern(ctx, 'rgba(3,12,34,0.55)');
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    const x = rand() * W;
    const y = rowOf(RIM) + rand() * (rowOf(0) - rowOf(RIM));
    const yUnits = (1 - y / H) * (RIM / VS);
    const useLight = yUnits > 1.15 + (rand() - 0.5) * 0.35;
    const w = 18 + rand() * 70;
    const h = 7 + rand() * 22;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-1.2 + rand() * 2.4);
    ctx.fillStyle = useLight ? light : darkDots;
    ctx.beginPath();
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.rect(-w / 2, -h / 4, w * 0.9, h / 2);
    ctx.fill();
    ctx.restore();
  }

  /** Desenha em unidades da camisa (x para a direita de quem olha, y para cima), centrado em u0. */
  const at = (u0: number, x: number, y: number, draw: () => void) => {
    ctx.save();
    ctx.translate(u0 * W + x * kx, rowOf(y));
    ctx.scale(kx / ky, 1);
    draw();
    ctx.restore();
  };
  const img = (im: HTMLImageElement, wUnits: number, rot = 0) => {
    const w = wUnits * ky;
    const h = (w * im.height) / im.width;
    ctx.rotate(rot);
    ctx.drawImage(im, -w / 2, -h / 2, w, h);
  };

  /* frente (u = 0.25) */
  at(0.25, 0, 2.2, () => {
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 8;
    img(art.logo, 0.42);
  });
  if (art.sesi) {
    const sesi = art.sesi;
    at(0.25, 0.5, 0.42, () => img(sesi, 0.34, -0.12));
  }

  /* costas (u = 0.75) */
  const font = (weight: string, sizeUnits: number, italic = false) =>
    `${italic ? 'italic ' : ''}${weight} ${Math.round(sizeUnits * ky)}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  at(0.75, 0, 0, () => {
    ctx.fillStyle = '#e9edf3';
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.font = font('500', 0.26, true);
    const r = 0.085 * ky;
    const blockW = ctx.measureText('Fantástico').width + 2 * r + 0.03 * ky;
    const left = -blockW / 2;
    ctx.fillText('Quarteto', left, -2.2 * ky);
    ctx.fillText('Fantástico', left, -1.97 * ky);
    const end = left + ctx.measureText('Fantástico').width;
    // selo do 4 em contorno, colado no final de "Fantástico"
    const cx = end + r + 0.03 * ky;
    const cy = -2.05 * ky;
    ctx.strokeStyle = '#e9edf3';
    ctx.lineWidth = 0.018 * ky;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = font('700', 0.13);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('4', cx, cy + 0.005 * ky);

    // número grande com contorno deslocado
    ctx.font = font('600', 1.0);
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 0.03 * ky;
    ctx.strokeStyle = '#c9ced6';
    ctx.strokeText(art.numero, 0.05 * ky, -0.96 * ky);
    ctx.lineWidth = 0.02 * ky;
    ctx.strokeStyle = '#1b2230';
    ctx.strokeText(art.numero, 0, -1.0 * ky);
    ctx.fillStyle = '#f1f3f6';
    ctx.fillText(art.numero, 0, -1.0 * ky);

    // nome
    ctx.font = font('600', 0.24);
    ctx.lineWidth = 0.016 * ky;
    ctx.strokeStyle = '#1b2230';
    ctx.strokeText(art.nome.toUpperCase(), 0, -0.72 * ky);
    ctx.fillStyle = '#f1f3f6';
    ctx.fillText(art.nome.toUpperCase(), 0, -0.72 * ky);
  });

  // por último, o branco do raglan e do filete lateral (por cima de tudo)
  const data = ctx.getImageData(0, 0, W, H);
  const px = data.data;
  for (let j = 0; j < H; j++) {
    const v = 1 - (j + 0.5) / H;
    for (let i = 0; i < W; i++) {
      if (!isWhite((i + 0.5) / W, v)) continue;
      const k = (j * W + i) * 4;
      px[k] = 244;
      px[k + 1] = 245;
      px[k + 2] = 247;
    }
  }
  ctx.putImageData(data, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/* ---------- mangas ---------- */

const SLEEVE_ROOT = { x: 0.72, y: 2.2 };
const SLEEVE_END = { x: 1.27, y: 1.59 };

function makeSleeveTexture(patch: HTMLImageElement | null, round: boolean, frontShift: number, maxAniso: number) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f4f5f7';
  ctx.fillRect(0, 0, c.width, c.height);
  // leve sombra perto da cava
  const g = ctx.createLinearGradient(0, 0, 0, 120);
  g.addColorStop(0, 'rgba(0,0,0,0.06)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, 120);
  if (patch) {
    const kx = c.width / (2 * Math.PI * 0.33);
    const ky = c.height / 0.9;
    const w = (round ? 0.3 : 0.4) * kx;
    const h = ((w / kx) * ky * patch.height) / patch.width;
    ctx.save();
    if (round) {
      ctx.shadowColor = 'rgba(0,0,0,0.25)';
      ctx.shadowBlur = 6;
    }
    const cx = c.width * (0.5 + frontShift);
    ctx.drawImage(patch, cx - w / 2, c.height * 0.45 - h / 2, w, h);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function sleeveGeometry(side: 1 | -1) {
  const root = new THREE.Vector3(side * SLEEVE_ROOT.x, SLEEVE_ROOT.y, 0);
  const end = new THREE.Vector3(side * SLEEVE_END.x, SLEEVE_END.y, 0);
  const d = end.clone().sub(root).normalize();
  const e1 = new THREE.Vector3(-d.y, d.x, 0).multiplyScalar(side); // aponta para cima/fora
  if (e1.y < 0) e1.negate();
  // a orientação de e2 garante que o patch não fique espelhado
  const e2 = new THREE.Vector3(0, 0, side > 0 ? -1 : 1);
  const len = end.distanceTo(root);
  return gridGeometry(64, 20, (u, v) => {
    const along = 1 - v; // v = 1 na cava, para o patch ficar de pé
    const phi = u * Math.PI * 2 - Math.PI;
    // a parte de fora da manga começa mais larga para emendar no ombro (raglan)
    const outer = Math.max(0, Math.cos(phi));
    const r1 = 0.42 + (0.31 - 0.42) * along + 0.05 * outer * (1 - along) ** 2;
    const r2 = 0.39 + (0.3 - 0.39) * along;
    const flare = along > 0.92 ? (along - 0.92) * 0.25 : 0;
    const cpt = root.clone().addScaledVector(d, along * len);
    const p = cpt
      .addScaledVector(e1, Math.cos(phi) * (r1 + flare))
      .addScaledVector(e2, Math.sin(phi) * (r2 + flare));
    return { x: p.x, y: p.y, z: p.z };
  });
}

/* ---------- gola ---------- */

function collarGeometry() {
  return gridGeometry(SEG, 2, (u, v) => {
    const n = neckPoint(u * Math.PI * 2);
    if (v === 0) {
      // borda de fora: um ponto do próprio ombro, um pouco abaixo da gola, levemente levantado
      const b = bodyPoint(u, VS + (1 - VS) * 0.8);
      return { x: b.x * 1.012, y: b.y + 0.012, z: b.z * 1.012 };
    }
    if (v === 0.5) return { x: n.x * 1.03, y: n.y + 0.025, z: n.z * 1.03 };
    return { x: n.x * 0.985, y: n.y + 0.04, z: n.z * 0.985 };
  });
}

export function buildJersey(art: JerseyArt, maxAniso: number) {
  const group = new THREE.Group();
  const fabric = (map: THREE.Texture | null, color = '#ffffff') =>
    new THREE.MeshPhysicalMaterial({
      map, color, roughness: 0.8, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color('#bcd2ff'), side: THREE.DoubleSide,
    });

  const body = new THREE.Mesh(gridGeometry(SEG, TORSO_ROWS + YOKE_ROWS, bodyPoint), fabric(makeBodyTexture(art, maxAniso)));
  group.add(body);

  // manga direita (de quem veste, lado -x): patch da OBR; esquerda: escudo do 4
  const right = new THREE.Mesh(sleeveGeometry(-1), fabric(makeSleeveTexture(art.obr, false, 0.1, maxAniso)));
  const left = new THREE.Mesh(sleeveGeometry(1), fabric(makeSleeveTexture(art.logo, true, -0.1, maxAniso)));
  group.add(right, left);

  const collar = new THREE.Mesh(collarGeometry(), fabric(null, '#f4f5f7'));
  group.add(collar);

  // centraliza na altura
  group.position.y = -1.4;
  return group;
}
