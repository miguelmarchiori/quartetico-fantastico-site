import { Suspense, lazy, useState } from 'react';
import { ArrowUpRight, Download, Hand, Instagram } from 'lucide-react';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from '../data/site';
import type { JerseyView } from './Jersey3D';

const Jersey3D = lazy(() => import('./Jersey3D'));

const views: [JerseyView, string][] = [
  ['frente', 'Frente'],
  ['costas', 'Costas'],
  ['manga', 'Manga'],
];

const detalhes = [
  ['Peito', 'Escudo do 4'],
  ['Costas', 'Nome e número de cada integrante'],
  ['Manga', 'Patch da OBR'],
  ['Barra', 'Colégio SESI Apucarana'],
];

const cores = [
  { nome: 'Preto noturno', hex: '#0A1020' },
  { nome: 'Azul Quarteto', hex: '#1774D0' },
  { nome: 'Branco', hex: '#F4F5F7' },
];

export default function Marketing() {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [view, setView] = useState<{ v: JerseyView | null; n: number }>({ v: null, n: 0 });

  return (
    <section id="marketing" className="section marketing">
      <div className="container marketing-grid">
        <div className="marketing-head">
          <p className="label" data-reveal><span>06</span><i />Marketing</p>
          <h2 className="display" data-reveal>Vestimos<br /><span className="outline">a camisa</span></h2>
          <p className="marketing-lead" data-reveal>
            Nossa identidade vai da arena às redes. O uniforme leva as cores do Quarteto: o preto que vira azul, as mangas brancas e o escudo do 4 no peito.
          </p>
        </div>

        <div className="jersey-stage" data-reveal>
          <div className={`jersey-view is-${state}`}>
            {state !== 'failed' && (
              <Suspense fallback={null}>
                <Jersey3D view={view.v} request={view.n} onReady={() => setState('ready')} onFail={() => setState('failed')} />
              </Suspense>
            )}
            {state === 'loading' && <span className="jersey-loading">Carregando a camisa…</span>}
            {state === 'failed' && (
              <div className="jersey-fallback">
                <img src="./images/brasao-quarteto.png" alt="" />
                <span>Seu navegador não conseguiu abrir o 3D.</span>
              </div>
            )}
          </div>
          <div className="jersey-controls">
            <div className="jersey-buttons" role="group" aria-label="Ver a camisa">
              {views.map(([v, label]) => (
                <button key={v} type="button" className={view.v === v ? 'is-active' : undefined} onClick={() => setView((s) => ({ v, n: s.n + 1 }))}>
                  {label}
                </button>
              ))}
            </div>
            <span className="jersey-hint"><Hand size={15} /> Arraste para girar</span>
          </div>
        </div>

        <div className="marketing-body">

          <dl className="specs" data-reveal>
            {detalhes.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>

          <div className="palette" data-reveal>
            {cores.map((c) => (
              <div className="swatch" key={c.hex}>
                <i style={{ background: c.hex }} />
                <span>{c.nome}</span>
                <code>{c.hex}</code>
              </div>
            ))}
          </div>

          <div className="marketing-actions" data-reveal>
            <a className="button" href="./images/brasao-quarteto.png" download="quarteto-fantastico-escudo.png">
              <Download size={17} /> Baixar o escudo
            </a>
            <a className="button button--ghost" href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
              <Instagram size={17} /> {INSTAGRAM_HANDLE}
            </a>
          </div>

          <a className="sponsor" href={INSTAGRAM_URL} target="_blank" rel="noreferrer" data-reveal>
            <span className="sponsor-kicker">Seja um apoiador</span>
            <strong>Quer sua marca junto com a gente na próxima temporada?</strong>
            <span className="sponsor-cta">Fale com a equipe <ArrowUpRight size={16} /></span>
          </a>
        </div>
      </div>
    </section>
  );
}
