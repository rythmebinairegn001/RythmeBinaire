import React, { useCallback, useEffect, useState } from 'react';
import { PreferredLanguage } from '../../types/database';
import { AdminProject, AdminProjectComment, adminCommentAction, adminProjectAction, adminProjectComments, adminProjects, kindLabel } from '../../services/projectService';
import { adminMute } from '../../services/forumService';
import { ProjectCover } from '../projects/ProjectCover';

const BTN = 'px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 disabled:opacity-50';
type Tab = 'all' | 'pending' | 'comments';

/** Admin : les projets sont publiés directement ; ici on surveille, on retire et on traite les signalements. */
export const ProjectsModeration: React.FC<{ lang: PreferredLanguage; onPending?: (n: number) => void }> = ({ lang, onPending }) => {
  const fr = lang === 'fr';
  const [tab, setTab] = useState<Tab>('all');
  const [items, setItems] = useState<AdminProject[] | null>(null);
  const [comments, setComments] = useState<AdminProjectComment[] | null>(null);
  const [flagged, setFlagged] = useState(true);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (tab === 'comments') {
      const r = await adminProjectComments(flagged);
      setComments(r.ok ? r.data : []); setError(!r.ok);
    } else {
      const r = await adminProjects(tab);
      setItems(r.ok ? r.data : []); setError(!r.ok);
      if (r.ok) onPending?.(r.data.filter((p) => p.status === 'pending' || (p.status === 'approved' && p.reports > 0)).length);
    }
  }, [tab, flagged, onPending]);
  useEffect(() => { setItems(null); setComments(null); void refresh(); }, [refresh]);

  const run = async (action: () => Promise<boolean>) => {
    setBusy(true);
    const ok = await action();
    await refresh();
    if (!ok) setError(true);
    setBusy(false);
  };
  const act = (p: AdminProject, a: 'approve' | 'reject' | 'hide' | 'delete') => {
    let note = '';
    if (a === 'reject') {
      const t = window.prompt(fr ? "Que doit changer l'élève ? Il recevra ce message." : 'What should the student change? They will receive this message.');
      if (t === null) return;
      note = t;
    }
    if (a === 'delete' && !window.confirm(fr ? 'Supprimer définitivement ce projet et ses commentaires ?' : 'Permanently delete this project and its comments?')) return;
    void run(() => adminProjectAction(p.id, a, note));
  };
  const mute = (id: string, on: boolean) => void run(() => adminMute(id, on, ''));
  const muteBtn = (x: { author_id: string; author_muted: boolean }) => <button type="button" className={BTN} disabled={busy} onClick={() => mute(x.author_id, !x.author_muted)}>{x.author_muted ? (fr ? 'Rendre la parole' : 'Unmute') : fr ? "Empêcher l'auteur d'écrire" : 'Mute author'}</button>;
  const TABS: [Tab, string][] = [['all', fr ? 'Tous les projets' : 'All projects'], ['pending', fr ? 'À vérifier' : 'To check'], ['comments', fr ? 'Commentaires' : 'Comments']];
  const STATUS: Record<string, string> = fr ? { pending: 'Retiré, à vérifier', approved: 'Publié', rejected: 'À revoir', hidden: 'Masqué', visible: 'Visible' } : { pending: 'Removed, to check', approved: 'Published', rejected: 'Needs changes', hidden: 'Hidden', visible: 'Visible' };
  const loading = tab === 'comments' ? comments === null : items === null;
  const empty = tab === 'comments' ? comments?.length === 0 : items?.length === 0;

  return (
    <div id="projects-moderation" className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">{fr ? 'Projets des élèves' : 'Student projects'}</h2>
        <p className="text-sm text-slate-600">{fr ? "Les projets sont publiés directement. Passe souvent ici : un projet signalé par 3 personnes est retiré et t'attend dans « À vérifier »." : 'Projects are published directly. Check here often: a project reported by 3 people is removed and waits for you in “To check”.'}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {TABS.map(([id, label]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className={tab === id ? 'px-3 py-2 rounded-xl text-xs font-semibold bg-purple-600 text-white border border-purple-600' : BTN}>{label}</button>)}
      </div>
      {tab === 'comments' && (
        <label className="flex items-center gap-2 text-sm text-slate-800">
          <input type="checkbox" checked={flagged} onChange={(e) => setFlagged(e.target.checked)} />
          {fr ? 'Seulement les commentaires signalés ou masqués' : 'Only reported or hidden comments'}
        </label>
      )}
      {error && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{fr ? 'Impossible pour le moment. Réessaie.' : 'Not possible right now. Try again.'}</p>}
      {loading && <p className="text-sm text-slate-500">{fr ? 'Chargement…' : 'Loading…'}</p>}
      {empty && !error && <p className="text-sm text-slate-600">{tab === 'pending' ? (fr ? 'Aucun projet à vérifier.' : 'No projects to check.') : fr ? 'Rien ici pour le moment.' : 'Nothing here yet.'}</p>}
      {tab !== 'comments' && (
        <ul className="space-y-3">
          {items?.map((p) => (
            <li key={p.id} data-admin-project={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row gap-4">
              <ProjectCover id={p.id} rev={p.image_rev} kind={p.kind} alt={p.title} fit="contain" className="w-full md:w-64 h-44 rounded-xl shrink-0" />
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-xs text-slate-600 break-words">{p.author_name} · {p.author_email} · {kindLabel(p.kind, lang)} · {STATUS[p.status]}{p.reports > 0 ? ` · ${p.reports} ${fr ? 'signalement(s)' : 'report(s)'}` : ''}</p>
                <h3 className="font-display text-base font-bold text-slate-900 break-words">{p.title}</h3>
                <p className="text-sm text-slate-800 whitespace-pre-wrap break-words">{p.description}</p>
                {p.link && <a href={p.link} target="_blank" rel="noopener noreferrer nofollow" className="block text-sm underline text-slate-800 break-all">{p.link}</a>}
                {p.reasons && <p className="text-xs text-slate-600">{fr ? 'Motifs' : 'Reasons'} : {p.reasons}</p>}
                {p.admin_note && <p className="text-xs text-slate-600">{fr ? 'Ton message' : 'Your message'} : {p.admin_note}</p>}
                <div className="flex flex-wrap gap-2 pt-1">
                  {(p.status !== 'approved' || p.reports > 0) && <button type="button" data-act="approve" disabled={busy} className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white disabled:opacity-50" onClick={() => act(p, 'approve')}>{p.status === 'approved' ? (fr ? 'Garder publié' : 'Keep published') : fr ? 'Publier' : 'Publish'}</button>}
                  {p.status !== 'rejected' && <button type="button" data-act="reject" disabled={busy} className={BTN} onClick={() => act(p, 'reject')}>{fr ? 'Demander une correction' : 'Ask for changes'}</button>}
                  {p.status !== 'hidden' && <button type="button" data-act="hide" disabled={busy} className={BTN} onClick={() => act(p, 'hide')}>{fr ? 'Masquer' : 'Hide'}</button>}
                  <button type="button" data-act="delete" disabled={busy} className={BTN} onClick={() => act(p, 'delete')}>{fr ? 'Supprimer' : 'Delete'}</button>
                  {muteBtn(p)}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {tab === 'comments' && (
        <ul className="space-y-2">
          {comments?.map((c) => (
            <li key={c.id} className="bg-white rounded-2xl border border-slate-200 px-4 py-3 space-y-2">
              <p className="text-xs text-slate-600 break-words">{c.author_name} · {c.author_email} · « {c.project_title} » · {STATUS[c.status]} · {c.reports} {fr ? 'signalement(s)' : 'report(s)'}</p>
              <p className="text-sm text-slate-800 whitespace-pre-wrap break-words">{c.body}</p>
              {c.reasons && <p className="text-xs text-slate-600">{fr ? 'Motifs' : 'Reasons'} : {c.reasons}</p>}
              <div className="flex flex-wrap gap-2">
                {(c.status === 'hidden' || c.reports > 0) && <button type="button" disabled={busy} className={BTN} onClick={() => void run(() => adminCommentAction(c.id, 'restore'))}>{c.status === 'hidden' ? (fr ? 'Rétablir' : 'Restore') : fr ? 'Garder' : 'Keep'}</button>}
                {c.status !== 'hidden' && <button type="button" disabled={busy} className={BTN} onClick={() => void run(() => adminCommentAction(c.id, 'hide'))}>{fr ? 'Masquer' : 'Hide'}</button>}
                <button type="button" disabled={busy} className={BTN} onClick={() => { if (window.confirm(fr ? 'Supprimer définitivement ce commentaire ?' : 'Permanently delete this comment?')) void run(() => adminCommentAction(c.id, 'delete')); }}>{fr ? 'Supprimer' : 'Delete'}</button>
                {muteBtn(c)}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
