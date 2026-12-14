import React from 'react';
import { ArrowRight } from 'lucide-react';
import { PreferredLanguage } from '../../types/database';

/** Page 404 : une lanterne qui vacille (CSS pur, animation coupée en mode léger). */
export const NotFoundPage: React.FC<{ lang: PreferredLanguage; onHome: () => void }> = ({ lang, onHome }) => {
  const fr = lang === 'fr';
  return (
    <div id="not-found-page" className="flex-1 flex flex-col items-center justify-center text-center px-4 py-16 gap-6">
      <div className="rb-404">
        <span className="rb-404-num">4</span>
        <svg className="rb-lantern" viewBox="0 0 120 170" role="img" aria-label={fr ? 'Lanterne' : 'Lantern'}>
          <defs>
            <radialGradient id="nf-glow" cx="50%" cy="55%" r="55%">
              <stop offset="0%" stopColor="#ffd166" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#ffd166" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle className="rb-lantern-glow" cx="60" cy="96" r="58" fill="url(#nf-glow)" />
          <path d="M60 6v20" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
          <path d="M40 34h40l6 12H34z" fill="#1e293b" stroke="#475569" strokeWidth="2" />
          <rect x="36" y="46" width="48" height="84" rx="10" fill="#fbbf24" fillOpacity="0.22" stroke="#cbd5e1" strokeWidth="2.5" />
          <path d="M48 46v84M72 46v84" stroke="#cbd5e1" strokeOpacity="0.5" strokeWidth="1.5" />
          <ellipse className="rb-flame" cx="60" cy="96" rx="9" ry="16" fill="#ffd166" />
          <rect x="32" y="130" width="56" height="12" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        </svg>
        <span className="rb-404-num">4</span>
      </div>
      <div className="space-y-2 max-w-md">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          {fr ? 'Page introuvable' : 'Page not found'}
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          {fr
            ? "On a cherché partout avec la lanterne, mais cette page n'existe pas (ou n'existe plus)."
            : "We searched everywhere with the lantern, but this page doesn't exist (or no longer does)."}
        </p>
      </div>
      <button id="notfound-home" type="button" onClick={onHome} className="rb-cta">
        <span>{fr ? "Retour à l'accueil" : 'Back to home'}</span>
        <span className="rb-cta-arrow" aria-hidden="true">
          <ArrowRight className="w-4 h-4" />
        </span>
      </button>
    </div>
  );
};
