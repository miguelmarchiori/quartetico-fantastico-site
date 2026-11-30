import { Suspense, lazy, useEffect, useRef, useState } from 'react';

const Robot3D = lazy(() => import('./Robot3D'));

/** Nome quebrado em sílabas: 2 linhas no desktop, 4 no celular (como no esboço). */
function TitleLines() {
  return (
    <>
      <span className="hero-line"><span>QUAR</span><span>TETO</span></span>
      <span className="hero-line"><span>FANTÁ</span><span>STICO</span></span>
    </>
  );
}

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const degRef = useRef<HTMLSpanElement>(null);
  const progress = useRef(0);
  const [robot, setRobot] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const section = sectionRef.current;
      const stage = stageRef.current;
      if (!section || !stage) return;
      const total = section.offsetHeight - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -section.getBoundingClientRect().top / total)) : 0;
      progress.current = p;
      stage.style.setProperty('--p', p.toFixed(4));
      if (degRef.current) degRef.current.textContent = String(Math.round(p * 180)).padStart(3, '0');
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return (
    <section id="inicio" className="hero" ref={sectionRef}>
      <div className="hero-stage" ref={stageRef}>
        <div className="hero-bg" aria-hidden="true" />

        <h1 className="hero-title hero-title--back">
          <span className="sr-only">Quarteto Fantástico</span>
          <span aria-hidden="true"><TitleLines /></span>
        </h1>

        <div className={`hero-robot is-${robot}`}>
          {robot !== 'failed' && (
            <Suspense fallback={null}>
              <Robot3D progress={progress} onReady={() => setRobot('ready')} onFail={() => setRobot('failed')} />
            </Suspense>
          )}
          {robot === 'failed' && <img className="hero-robot-fallback" src="./images/brasao-quarteto.png" alt="" />}
        </div>

        <div className="hero-title hero-title--front" aria-hidden="true"><TitleLines /></div>

        <div className="hero-meta container">
          <p className="hero-tag">
            <span className="dot" />Equipe de robótica · SESI Apucarana — PR
          </p>
          <p className="hero-tag hero-tag--right">Campeã regional OBR 2026 · Resgate</p>
        </div>

        <div className="hero-dial" aria-hidden="true">
          <span className="hero-dial-value"><span ref={degRef}>000</span>°</span>
          <span className="hero-dial-bar"><i /></span>
          <span className="hero-dial-hint">role para girar</span>
        </div>
      </div>
    </section>
  );
}
