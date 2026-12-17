import React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { PromptDraft } from '../../data/promptTask';

interface Props {
  value: PromptDraft;
  onChange: (next: PromptDraft) => void;
  accent?: 'amber' | 'purple';
}

const field = 'w-full px-3 py-2 rounded-xl bg-[var(--color-card-bg)] border border-[var(--color-card-border)] text-xs focus:outline-none focus:ring-2';
const lbl = 'text-xs font-bold text-[var(--color-text-main)]';

/** Éditeur d'atelier de prompt : situation, mission, critères vérifiés par Mansara, exemple de bonne demande. */
export const PromptTaskEditor: React.FC<Props> = ({ value, onChange, accent = 'amber' }) => {
  const ring = accent === 'purple' ? 'focus:ring-purple-500' : 'focus:ring-amber-500';
  const set = (patch: Partial<PromptDraft>) => onChange({ ...value, ...patch });
  const setCrit = (i: number, patch: Partial<PromptDraft['criteria'][number]>) =>
    set({ criteria: value.criteria.map((c, k) => (k === i ? { ...c, ...patch } : c)) });
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= value.criteria.length) return;
    const next = [...value.criteria];
    [next[i], next[j]] = [next[j], next[i]];
    set({ criteria: next });
  };
  const filled = value.criteria.filter((c) => c.label.trim()).length;

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label className={lbl}>Situation (qui est l’élève, quel est son problème)</label>
        <textarea rows={3} value={value.situation} onChange={(e) => set({ situation: e.target.value })} className={`${field} ${ring} resize-y`} placeholder="Ex : Tu tiens une boutique de pagnes à Madina. Un fournisseur a 5 jours de retard…" />
      </div>
      <div className="space-y-1.5">
        <label className={lbl}>Mission *</label>
        <textarea rows={2} value={value.task} onChange={(e) => set({ task: e.target.value })} className={`${field} ${ring} resize-y`} placeholder="Ex : Écris la demande que tu donnerais à une IA pour rédiger l’e-mail au fournisseur." />
      </div>

      <div className="space-y-2">
        <p className={lbl}>Ce que Mansara vérifie (2 à 7 critères)</p>
        <p className="text-[11px] text-[var(--color-text-muted)]">
          Les mots-clés servent seulement si l’IA est indisponible (correction de secours). « Obligatoire » : sans ce critère, l’atelier n’est jamais validé.
        </p>
        {value.criteria.map((c, i) => (
          <div key={i} className="p-3 rounded-2xl bg-[var(--color-bg-app)] border border-[var(--color-card-border)] space-y-2" data-testid={`prompt-crit-${i}`}>
            <div className="flex items-center gap-2">
              <input type="text" value={c.label} onChange={(e) => setCrit(i, { label: e.target.value })} placeholder={`Critère ${i + 1}`} aria-label={`Critère ${i + 1}`} className={`${field} ${ring} font-medium`} />
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="p-1 rounded-lg hover:bg-slate-500/10 disabled:opacity-30" title="Monter">
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === value.criteria.length - 1} className="p-1 rounded-lg hover:bg-slate-500/10 disabled:opacity-30" title="Descendre">
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => set({ criteria: value.criteria.filter((_, k) => k !== i) })} className="p-1 rounded-lg text-red-500 hover:bg-red-500/10" title="Supprimer le critère">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input type="text" value={c.keywords} onChange={(e) => setCrit(i, { keywords: e.target.value })} placeholder="Mots-clés de secours, séparés par des virgules" aria-label={`Mots-clés ${i + 1}`} className={`${field} ${ring}`} />
              <input type="text" value={c.hint} onChange={(e) => setCrit(i, { hint: e.target.value })} placeholder="Indice si ce critère manque (facultatif)" aria-label={`Indice ${i + 1}`} className={`${field} ${ring}`} />
            </div>
            <input type="text" value={c.forbidden} onChange={(e) => setCrit(i, { forbidden: e.target.value })} placeholder="Mots interdits de secours (critère « absence », ex : un numéro de client), séparés par des virgules" aria-label={`Mots interdits ${i + 1}`} className={`${field} ${ring}`} />
            <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-[var(--color-text-muted)]">
              <input type="checkbox" checked={c.required} onChange={(e) => setCrit(i, { required: e.target.checked })} className="w-4 h-4 rounded" />
              Obligatoire
            </label>
          </div>
        ))}
        {value.criteria.length < 7 && (
          <button
            type="button"
            onClick={() => set({ criteria: [...value.criteria, { id: '', label: '', hint: '', keywords: '', forbidden: '', required: false }] })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" /> Ajouter un critère
          </button>
        )}
        <label className="flex items-center gap-2 text-xs font-semibold">
          Valider à partir de
          <input
            type="number"
            min={1}
            max={Math.max(1, filled)}
            value={value.pass}
            onChange={(e) => set({ pass: Math.max(1, Number(e.target.value) || 1) })}
            className="w-14 px-2 py-1 rounded-lg bg-[var(--color-card-bg)] border border-[var(--color-card-border)] text-xs"
            aria-label="Nombre de critères à remplir"
          />
          critère(s) remplis sur {filled}
        </label>
      </div>

      <div className="space-y-1.5">
        <label className={lbl}>Exemple de bonne demande * (montré après réussite ou en dernier recours)</label>
        <textarea rows={4} value={value.example} onChange={(e) => set({ example: e.target.value })} className={`${field} ${ring} resize-y`} />
      </div>
    </div>
  );
};
