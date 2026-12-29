import React, { useEffect, useRef, useState } from 'react';
import { Code2, FileText, Globe2, Image as ImageIcon, Sparkles } from 'lucide-react';
import { projectImage, ProjectKind } from '../../services/projectService';

const ICONS: Record<ProjectKind, typeof Code2> = { site: Globe2, affiche: ImageIcon, document: FileText, code: Code2, autre: Sparkles };

/** Image du projet, chargée seulement quand elle approche de l'écran. Sans image : une icône selon le type. */
export const ProjectCover: React.FC<{ id: string; rev: string | null; kind: ProjectKind; alt: string; fit?: 'cover' | 'contain' | 'natural'; className?: string }> = ({ id, rev, kind, alt, fit = 'cover', className = '' }) => {
  const box = useRef<HTMLDivElement | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    setSrc(null);
    if (!rev || !box.current) return;
    let cancelled = false;
    const load = () => void projectImage(id, rev).then((d) => { if (!cancelled) setSrc(d); });
    if (!('IntersectionObserver' in window)) { load(); return () => { cancelled = true; }; }
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: '200px' });
    io.observe(box.current);
    return () => { cancelled = true; io.disconnect(); };
  }, [id, rev]);
  const Icon = ICONS[kind] || Sparkles;
  return (
    <div ref={box} className={`relative overflow-hidden flex items-center justify-center bg-[#0d2233] ${className}`}>
      {src ? <img src={src} alt={alt} className={fit === 'natural' ? 'block max-w-full max-h-[70vh]' : `w-full h-full ${fit === 'cover' ? 'object-cover object-top' : 'object-contain'}`} /> : <Icon className="w-10 h-10 text-[#BEF264]" aria-hidden="true" />}
    </div>
  );
};
