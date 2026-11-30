import type { ReactNode } from 'react';
import { ArrowUpRight, Bot, Code2, Instagram, MapPin, Trophy, Wrench } from 'lucide-react';
import { FOTO_EQUIPE, INSTAGRAM_HANDLE, INSTAGRAM_URL, galeria, integrantes, trajetoria } from '../data/site';

/* ---------- utilitários ---------- */

function Label({ n, children }: { n: string; children: ReactNode }) {
  return (
    <p className="label" data-reveal>
      <span>{n}</span>
      <i />
      {children}
    </p>
  );
}

export function PhotoSlot({ src, alt, hint }: { src: string | null; alt: string; hint: string }) {
  if (src) return <img className="photo-img" src={src} alt={alt} loading="lazy" />;
  return (
    <div className="photo-placeholder" role="img" aria-label={`${alt} (foto em breve)`}>
      <img src="./images/brasao-quarteto.png" alt="" />
      <span>{hint}</span>
    </div>
  );
}

const RAIL_WORDS = ['QUAR', 'TETO', 'FANTA', 'STICO'];

/** Faixa com o nome repetido: vertical no desktop, horizontal no celular. */
function NameRail() {
  const block = (
    <div className="rail-block">
      {[0, 1, 2, 3, 4, 5].flatMap((k) => RAIL_WORDS.map((w, i) => <span key={`${k}-${i}`} className={i % 2 ? 'is-outline' : undefined}>{w}</span>))}
    </div>
  );
  return (
    <div className="rail" aria-hidden="true">
      <div className="rail-track">{block}{block}</div>
    </div>
  );
}

/* ---------- 01 · Quem nós somos ---------- */

export function About() {
  return (
    <section id="quem-somos" className="about">
      <NameRail />
      <div className="about-inner container">
        <figure className="about-photo" data-reveal>
          <div className="frame">
            <PhotoSlot src={FOTO_EQUIPE} alt="Foto da equipe Quarteto Fantástico" hint="Foto da equipe" />
            <i className="corner tl" /><i className="corner tr" /><i className="corner bl" /><i className="corner br" />
          </div>
          <figcaption>SESI Apucarana · Paraná</figcaption>
        </figure>

        <div className="about-content">
          <Label n="01">Introdução</Label>
          <h2 className="display" data-reveal>Quem nós<br />somos</h2>
          <div className="about-box" data-reveal>
            <p className="lead">
              Somos o <strong>Quarteto Fantástico</strong>, equipe de robótica do SESI Apucarana, no Paraná. Nascemos em 2025 para competir na modalidade
              Resgate da Olimpíada Brasileira de Robótica.
            </p>
            <p>
              A gente constrói, programa e testa — e testa de novo. Nosso robô precisa seguir a pista, desviar de obstáculos e salvar as vítimas sozinho,
              sem nenhuma ajuda humana. Cada décimo de segundo ganho começa na bancada.
            </p>
          </div>
          <dl className="stats" data-reveal>
            <div><dt>2025</dt><dd>Ano de criação</dd></div>
            <div><dt>1º</dt><dd>Regional OBR<br />Norte PR 2026</dd></div>
            <div><dt>100%</dt><dd>Autônomo<br />na pista</dd></div>
          </dl>
        </div>
      </div>
    </section>
  );
}

/* ---------- 02 · O que fazemos ---------- */

const fazemos = [
  {
    icon: Wrench,
    titulo: 'Construímos',
    texto: 'Montamos o robô com LEGO SPIKE Prime: motores, sensores de cor e de distância, e um mecanismo pensado para cada desafio da pista.',
  },
  {
    icon: Code2,
    titulo: 'Programamos',
    texto: 'Todo o código é em Python. Controle PID para seguir a linha, lógica para decidir nas interseções e estratégia para a sala de resgate.',
  },
  {
    icon: Bot,
    titulo: 'Resgatamos',
    texto: 'Na arena, o robô age sozinho: lê a pista, toma decisões em tempo real e leva as vítimas até a área de resgate.',
  },
];

const pista = ['Seguir a linha', 'Marcadores verdes', 'Lacunas', 'Obstáculos', 'Rampas e redutores', 'Sala de resgate'];

export function WhatWeDo() {
  return (
    <section id="o-que-fazemos" className="section">
      <div className="container">
        <div className="section-head">
          <Label n="02">O que fazemos</Label>
          <h2 className="display" data-reveal>Da bancada<br /><span className="outline">à arena</span></h2>
        </div>
        <div className="cards">
          {fazemos.map(({ icon: Icon, titulo, texto }, i) => (
            <article className="card" key={titulo} data-reveal style={{ transitionDelay: `${i * 90}ms` }}>
              <div className="card-top">
                <span className="card-num">0{i + 1}</span>
                <Icon size={26} strokeWidth={1.6} />
              </div>
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </article>
          ))}
        </div>
        <div className="track" data-reveal>
          <p className="track-title">A pista do Resgate</p>
          <ol>
            {pista.map((item, i) => (
              <li key={item}><span>{i + 1}</span>{item}</li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ---------- 03 · Onde competimos ---------- */

export function Competitions() {
  return (
    <section id="competicoes" className="section compete">
      <div className="container compete-grid">
        <div className="compete-intro">
          <Label n="03">Onde competimos</Label>
          <h2 className="display display--md" data-reveal>Olimpíada<br />Brasileira<br /><span className="outline">de Robótica</span></h2>
          <p data-reveal>
            A OBR reúne estudantes de todo o Brasil em desafios de robótica. Competimos na modalidade prática de <strong>Resgate</strong>, em que o
            robô precisa cumprir a missão de forma totalmente autônoma.
          </p>
          <p className="compete-place" data-reveal><MapPin size={16} /> Etapa regional · Norte do Paraná</p>
        </div>

        <ol className="timeline">
          {trajetoria.map((item) => (
            <li key={item.ano} className={item.destaque ? 'is-highlight' : undefined} data-reveal>
              <span className="timeline-year">{item.ano}</span>
              <div className="timeline-body">
                <h3>{item.destaque && <Trophy size={20} />} {item.titulo}</h3>
                <p>{item.texto}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------- 04 · Equipe ---------- */

export function Team() {
  return (
    <section id="equipe" className="section team">
      <div className="container">
        <div className="section-head">
          <Label n="04">A equipe</Label>
          <h2 className="display" data-reveal>Quatro peças,<br /><span className="outline">um robô</span></h2>
        </div>
        <div className="members">
          {integrantes.map((m, i) => (
            <article className="member" key={m.nome + i} data-reveal style={{ transitionDelay: `${i * 80}ms` }}>
              <div className="member-photo">
                <PhotoSlot src={m.foto} alt={`Foto de ${m.nome}`} hint="Foto em breve" />
                <span className="member-num">0{i + 1}</span>
              </div>
              <h3>{m.nome}</h3>
              <p className="member-role">{m.funcao}</p>
              <p className="member-bio">{m.bio}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- 05 · Fotos ---------- */

export function Gallery() {
  return (
    <section id="fotos" className="section gallery">
      <div className="container">
        <div className="section-head">
          <Label n="05">Nossas fotos</Label>
          <h2 className="display" data-reveal>Bastidores</h2>
        </div>
        {galeria.length > 0 ? (
          <div className="gallery-grid">
            {galeria.map((f) => (
              <figure key={f.src} data-reveal>
                <img src={f.src} alt={f.legenda} loading="lazy" />
                <figcaption>{f.legenda}</figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <a className="insta-cta" href={INSTAGRAM_URL} target="_blank" rel="noreferrer" data-reveal>
            <Instagram size={34} strokeWidth={1.5} />
            <span className="insta-cta-text">
              <strong>Treinos, testes e competições</strong>
              <span>Acompanhe tudo no nosso Instagram</span>
            </span>
            <span className="insta-cta-handle">{INSTAGRAM_HANDLE} <ArrowUpRight size={18} /></span>
          </a>
        )}
      </div>
    </section>
  );
}

/* ---------- Rodapé ---------- */

export function Footer() {
  return (
    <footer id="contato" className="footer">
      <div className="container footer-inner">
        <div className="footer-cta" data-reveal>
          <p className="label"><span>07</span><i />Contato</p>
          <h2 className="display">Vamos<br />conversar?</h2>
          <a className="button" href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
            Fale com a equipe no Instagram <ArrowUpRight size={18} />
          </a>
        </div>
        <div className="footer-mark" aria-hidden="true">
          <img src="./images/brasao-quarteto.png" alt="" />
        </div>
      </div>
      <p className="footer-name" aria-hidden="true">QUARTETO FANTÁSTICO</p>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} Quarteto Fantástico</span>
        <span><MapPin size={13} /> Apucarana · Paraná · Brasil</span>
        <a href="#inicio">Voltar ao topo ↑</a>
      </div>
    </footer>
  );
}
