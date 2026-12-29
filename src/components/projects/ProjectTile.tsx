import React from 'react';
import { Heart, MessageCircle } from 'lucide-react';
import { ProjectCard, kindLabel } from '../../services/projectService';
import { ProjectCover } from './ProjectCover';

type Lang = 'fr' | 'en';

export const ProjectTile: React.FC<{ p: ProjectCard; lang: Lang; onOpen: (id: string) => void }> = ({ p, lang, onOpen }) => (
  <button type="button" data-project={p.id} onClick={() => onOpen(p.id)} className="text-left flex flex-col rounded-2xl overflow-hidden border border-slate-200 bg-white hover:border-emerald-500 transition">
    <ProjectCover id={p.id} rev={p.image_rev} kind={p.kind} alt="" className="w-full aspect-[16/10]" />
    <span className="p-4 flex-1 flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-emerald-700">{kindLabel(p.kind, lang)}</span>
      <span className="font-display text-base font-bold text-slate-900 break-words">{p.title}</span>
      <span className="text-sm text-slate-600 line-clamp-2 break-words">{p.excerpt}</span>
      <span className="mt-auto pt-2 flex items-center justify-between gap-2 text-xs text-slate-600">
        <span>{p.author_name}</span>
        <span className="flex gap-3">
          <span className="inline-flex items-center gap-1" aria-label={`${p.bravos} ${lang === 'fr' ? 'j’aime' : 'likes'}`}><Heart className="w-3.5 h-3.5 text-rose-500 fill-current" /> {p.bravos}</span>
          <span className="inline-flex items-center gap-1" aria-label={`${p.comments} ${lang === 'fr' ? 'commentaires' : 'comments'}`}><MessageCircle className="w-3.5 h-3.5" /> {p.comments}</span>
        </span>
      </span>
    </span>
  </button>
);
