import { useEffect } from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import Marketing from './components/Marketing';
import { About, Competitions, Footer, Gallery, Team, WhatWeDo } from './components/Sections';

/** Revela com animação todo elemento marcado com data-reveal quando entra na tela. */
function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('[data-reveal]');
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            io.unobserve(e.target);
          }
        }),
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

export default function App() {
  useReveal();
  return (
    <>
      <a className="skip-link" href="#quem-somos">Pular para o conteúdo</a>
      <Header />
      <main>
        <Hero />
        <About />
        <WhatWeDo />
        <Competitions />
        <Team />
        <Gallery />
        <Marketing />
      </main>
      <Footer />
    </>
  );
}
