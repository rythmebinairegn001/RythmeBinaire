import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { PreferredLanguage } from '../../types/database';
import { getLegalDoc } from '../../data/legalContent';
import { isStatsOptedOut, setStatsOptOut } from '../../lib/analytics';

interface Props {
  kind: 'terms' | 'privacy' | 'legal' | 'refund';
  lang: PreferredLanguage;
  onNavigate: (view: string) => void;
}

/** Conditions d'utilisation / Politique de confidentialité (texte dans data/legalContent.ts). */
export const LegalPage: React.FC<Props> = ({ kind, lang, onNavigate }) => {
  const doc = getLegalDoc(kind, lang);
  const others = (['terms', 'privacy', 'legal', 'refund'] as const).filter((k) => k !== kind);
  const [optedOut, setOptedOut] = useState(isStatsOptedOut());
  const fr = lang === 'fr';
  return (
    <div id={`legal-${kind}`} className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <button type="button" onClick={() => onNavigate('home')} className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" />
        {lang === 'fr' ? "Retour à l'accueil" : 'Back to home'}
      </button>
      <header className="space-y-3">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">{doc.title}</h1>
        <p className="text-sm text-slate-600 leading-relaxed">{doc.intro}</p>
      </header>
      {doc.sections.map((s) => (
        <section key={s.title} className="space-y-2">
          <h2 className="font-display text-lg font-bold text-slate-900">{s.title}</h2>
          {s.paragraphs?.map((p) => (
            <p key={p} className="text-sm text-slate-700 leading-relaxed">{p}</p>
          ))}
          {s.bullets && (
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 leading-relaxed">
              {s.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
      {kind === 'privacy' && (
        <section id="stats-choice" className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
          <h2 className="font-display text-base font-bold text-slate-900">{fr ? 'Statistiques de visite' : 'Visit statistics'}</h2>
          <p className="text-sm text-slate-700 leading-relaxed">
            {optedOut
              ? fr ? "Tu as refusé les statistiques de visite sur cet appareil : plus rien n'est compté." : 'You have declined visit statistics on this device: nothing is counted anymore.'
              : fr ? "Les statistiques anonymes sont actives. Tu peux les refuser en un clic, sans conséquence sur ton utilisation du site." : 'Anonymous statistics are on. You can decline them in one click, with no effect on how you use the site.'}
          </p>
          <button
            type="button"
            onClick={() => { setStatsOptOut(!optedOut); setOptedOut(!optedOut); }}
            className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            {optedOut ? (fr ? 'Réactiver les statistiques' : 'Turn statistics back on') : (fr ? 'Refuser les statistiques' : 'Decline statistics')}
          </button>
        </section>
      )}
      <p className="pt-4 border-t border-slate-200 text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
        {others.map((k) => (
          <button key={k} type="button" className="underline hover:text-slate-900" onClick={() => onNavigate(k)}>
            {getLegalDoc(k, lang).title}
          </button>
        ))}
      </p>
    </div>
  );
};
