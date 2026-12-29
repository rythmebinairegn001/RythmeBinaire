import React, { useEffect, useRef, useState } from 'react';
import { ProjectCard, listProjects } from '../../services/projectService';
import { ProjectTile } from './ProjectTile';

/** Accueil : les 3 derniers projets publiés. Rien ne s'affiche tant qu'aucun projet n'est publié. */
export const HomeProjectsStrip: React.FC<{ lang: 'fr' | 'en'; onOpen: (id: string) => void; onAll: () => void }> = ({ lang, onOpen, onAll }) => {
  const fr = lang === 'fr';
  const mark = useRef<HTMLDivElement | null>(null);
  const [items, setItems] = useState<ProjectCard[]>([]);
  useEffect(() => {
    if (!mark.current || !('IntersectionObserver' in window)) return;
    let cancelled = false;
    const io = new IntersectionObserver((e) => {
      if (!e.some((x) => x.isIntersecting)) return;
      io.disconnect();
      void listProjects(null, 0, 3).then((r) => { if (!cancelled && r.ok) setItems(r.data); });
    }, { rootMargin: '500px' });
    io.observe(mark.current);
    return () => { cancelled = true; io.disconnect(); };
  }, []);
  return (
    <div ref={mark}>
      {items.length > 0 && (
        <section id="home-student-projects" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">{fr ? 'Créés par nos élèves' : 'Made by our students'}</h2>
            <button type="button" onClick={onAll} className="text-sm font-semibold underline underline-offset-4 text-slate-800">{fr ? 'Voir tous les projets' : 'See all projects'}</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">{items.map((p) => <ProjectTile key={p.id} p={p} lang={lang} onOpen={onOpen} />)}</div>
        </section>
      )}
    </div>
  );
};
