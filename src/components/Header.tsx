import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from '../data/site';

const links = [
  ['Início', '#inicio'],
  ['Quem nós somos', '#quem-somos'],
  ['O que fazemos', '#o-que-fazemos'],
  ['Onde competimos', '#competicoes'],
  ['A equipe', '#equipe'],
  ['Fotos', '#fotos'],
  ['Marketing', '#marketing'],
] as const;

export default function Header() {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const menuRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const hero = document.getElementById('inicio');
      const limit = hero ? hero.offsetHeight - window.innerHeight - 40 : 200;
      setSolid(window.scrollY > limit);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle('menu-open', open);
    if (menuRef.current) menuRef.current.inert = !open;
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <header className={`header ${solid && !open ? 'is-solid' : ''}`}>
        <div className="header-inner">
          <a className="header-logo" href="#inicio" aria-label="Quarteto Fantástico — início" onClick={() => setOpen(false)}>
            <img src="./images/brasao-quarteto.png" alt="" width="44" height="44" />
          </a>
          <button
            className={`burger ${open ? 'is-open' : ''}`}
            type="button"
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={open}
            aria-controls="menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span /><span /><span />
          </button>
        </div>
      </header>

      <nav id="menu" className={`menu ${open ? 'is-open' : ''}`} aria-label="Menu principal" ref={menuRef}>
        <ol className="menu-list">
          {links.map(([label, href], i) => (
            <li key={href} style={{ transitionDelay: open ? `${80 + i * 45}ms` : '0ms' }}>
              <a href={href} onClick={() => setOpen(false)}>
                <span className="menu-num">{String(i + 1).padStart(2, '0')}</span>
                {label}
              </a>
            </li>
          ))}
        </ol>
        <div className="menu-foot">
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
            {INSTAGRAM_HANDLE} <ArrowUpRight size={16} />
          </a>
          <span>Apucarana · Paraná · Brasil</span>
        </div>
      </nav>
    </>
  );
}
