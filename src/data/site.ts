/*
 * Conteúdo editável do site.
 * Para trocar textos, integrantes ou fotos, mexa só neste arquivo.
 * Fotos vão em public/images/ e são referenciadas como './images/nome-do-arquivo.jpg'.
 */

export const INSTAGRAM_URL = 'https://www.instagram.com/quartetofantastico_sesi/';
export const INSTAGRAM_HANDLE = '@quartetofantastico_sesi';

/**
 * Modelo 3D do robô (.glb). Enquanto for null, o site usa o robô 3D desenhado em código.
 * Quando tiverem o modelo exportado (Studio, Onshape, Blender...), coloquem em
 * public/models/robo.glb e troquem para: './models/robo.glb'
 */
export const ROBOT_MODEL_URL: string | null = './models/robo.glb';

/**
 * Ajuste do modelo .glb. Modelos gerados por IA a partir de uma foto vêm inclinados no ângulo da câmera;
 * tiltX/rollZ/yaw/pitch/roll (graus) deixam as esteiras apoiadas no chão e a frente virada para +z.
 * sink: quanto (fração do comprimento) o modelo desce para as esteiras tocarem o chão, já que a IA
 * inventa uma "barriga" embaixo do robô. Se trocar o .glb, revise.
 */
export const ROBOT_MODEL_FIX = { tiltX: 45, rollZ: -17, yaw: 140, pitch: 32, roll: 2, sink: 0.042 };

/** Foto principal da seção "Quem nós somos". null = moldura com placeholder. */
export const FOTO_EQUIPE: string | null = null;

export type Integrante = {
  nome: string;
  funcao: string;
  bio: string;
  foto: string | null;
};

export const integrantes: Integrante[] = [
  {
    nome: 'Integrante 01',
    funcao: 'Programação',
    bio: 'Campeão regional norte na Olimpíada Brasileira de Robótica. Programar é a minha paixão.',
    foto: null,
  },
  { nome: 'Integrante 02', funcao: 'Função na equipe', bio: 'Uma frase sobre quem você é e o que faz no time.', foto: null },
  { nome: 'Integrante 03', funcao: 'Função na equipe', bio: 'Uma frase sobre quem você é e o que faz no time.', foto: null },
  { nome: 'Integrante 04', funcao: 'Função na equipe', bio: 'Uma frase sobre quem você é e o que faz no time.', foto: null },
];

/** Fotos da galeria. Lista vazia = mostra o convite para o Instagram. */
export const galeria: { src: string; legenda: string }[] = [];

export const trajetoria = [
  {
    ano: '2025',
    titulo: 'Nasce o Quarteto',
    texto: 'A equipe é formada no SESI Apucarana para competir na modalidade Resgate da OBR.',
  },
  {
    ano: '2026',
    titulo: 'Campeões regionais',
    texto: '1º lugar na etapa regional Norte do Paraná da Olimpíada Brasileira de Robótica.',
    destaque: true,
  },
  {
    ano: 'Próximo',
    titulo: 'Novos desafios',
    texto: 'Cada temporada começa na bancada: mais testes, mais código, um robô melhor.',
  },
];

/** Nome e número nas costas da camisa 3D da seção de marketing. */
export const CAMISA = { nome: 'Marchiori', numero: '4' };
