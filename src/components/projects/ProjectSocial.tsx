import React, { useCallback, useEffect, useState } from 'react';
import { Flag, Heart, MessageCircle, Share2, Trash2 } from 'lucide-react';
import { PROJECT_LIMITS, ProjectComment, ProjectError, addComment, listComments, projectError, removeComment, reportProject, setBravo } from '../../services/projectService';

type Lang = 'fr' | 'en';
/** Qui regarde : visiteur, membre (peut aimer et commenter) ou compte enfant (lecture seule). */
export interface Viewer { loggedIn: boolean; member: boolean; child: boolean; onLogin: () => void }

export const ProjectAlert: React.FC<{ error: ProjectError | null; lang: Lang }> = ({ error, lang }) =>
  error ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{projectError(error, lang)}</p> : null;

/** Demande le motif puis signale. Renvoie le message à afficher, ou null si la personne annule. */
export async function askReport(id: string, comment: string | null, fr: boolean): Promise<{ note?: string; error?: ProjectError } | null> {
  const reason = window.prompt(fr ? 'Pourquoi signales-tu ce contenu ? (facultatif)' : 'Why are you reporting this? (optional)');
  if (reason === null) return null;
  const r = await reportProject(id, comment, reason);
  if (!r.ok) return { error: r.error };
  return { note: r.data === 'already' ? (fr ? 'Tu as déjà signalé ce contenu.' : 'You already reported this.') : fr ? "Merci, l'administrateur va regarder." : 'Thanks, the administrator will take a look.' };
}

const ACT = 'flex-1 inline-flex items-center justify-center gap-2 px-2 py-3 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60';

/** Barre « J'aime · Commenter · Partager », la même dans le fil et sur la page d'un projet. */
export const ProjectActions: React.FC<{
  lang: Lang; viewer: Viewer; id: string; title: string; likes: number; liked: boolean; mine: boolean; comments: number; commentsOpen?: boolean;
  onLike: (liked: boolean, likes: number) => void; onComment: () => void; onError: (e: ProjectError | null) => void;
}> = ({ lang, viewer, id, title, likes, liked, mine, comments, commentsOpen, onLike, onComment, onError }) => {
  const fr = lang === 'fr';
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const like = async () => {
    if (!viewer.loggedIn) return viewer.onLogin();
    const next = !liked;
    setBusy(true); onError(null);
    onLike(next, Math.max(0, likes + (next ? 1 : -1))); // tout de suite à l'écran, puis le vrai nombre
    const r = await setBravo(id, next);
    setBusy(false);
    if (r.ok) onLike(next, Number(r.data)); else { onLike(liked, likes); onError(r.error); }
  };
  const share = async () => {
    const url = `${window.location.origin}/?projet=${id}`;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2500); }
    } catch { /* partage annulé */ }
  };
  const count = `${likes} ${fr ? "j'aime" : likes === 1 ? 'like' : 'likes'}`;
  return (
    <div>
      <div className="flex items-center justify-between gap-3 px-1 pb-2 text-xs text-slate-600">
        <span data-likes={likes} className="inline-flex items-center gap-1.5"><Heart className="w-3.5 h-3.5 text-rose-500 fill-current" aria-hidden="true" />{count}</span>
        <button type="button" className="py-1 hover:underline" onClick={onComment}>{comments} {fr ? (comments > 1 ? 'commentaires' : 'commentaire') : comments === 1 ? 'comment' : 'comments'}</button>
      </div>
      <div className="flex border-t border-slate-200 pt-1">
        {!viewer.child && !mine && (
          <button type="button" data-like={id} aria-pressed={liked} disabled={busy} className={ACT} onClick={() => void like()}>
            <Heart className={`w-5 h-5 ${liked ? 'text-rose-500 fill-current' : ''}`} aria-hidden="true" />{fr ? "J'aime" : 'Like'}
          </button>
        )}
        <button type="button" data-comment={id} aria-expanded={commentsOpen} className={ACT} onClick={onComment}><MessageCircle className="w-5 h-5" aria-hidden="true" />{viewer.child ? (fr ? 'Voir' : 'View') : fr ? 'Commenter' : 'Comment'}</button>
        <button type="button" className={ACT} onClick={() => void share()}><Share2 className="w-5 h-5" aria-hidden="true" />{copied ? (fr ? 'Lien copié' : 'Link copied') : fr ? 'Partager' : 'Share'}</button>
      </div>
    </div>
  );
};

/** Commentaires d'un projet : lecture pour tous, écriture pour les membres. */
export const ProjectComments: React.FC<{ id: string; lang: Lang; viewer: Viewer; onCount: (n: number) => void }> = ({ id, lang, viewer, onCount }) => {
  const fr = lang === 'fr';
  const [items, setItems] = useState<ProjectComment[] | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ProjectError | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const load = useCallback(async () => {
    const r = await listComments(id);
    if (!r.ok) { setItems((x) => x || []); setError(r.error); return; }
    setItems(r.data);
    onCount(r.data.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  useEffect(() => { void load(); }, [load, viewer.loggedIn]);
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null); setNote(null);
    const r = await addComment(id, text);
    setBusy(false);
    if (!r.ok) { setError(r.error); return; }
    setText(''); await load();
  };
  const icon = 'p-2 rounded-lg text-slate-600 hover:bg-slate-100';
  return (
    <section aria-label={fr ? 'Commentaires' : 'Comments'} className="space-y-3 pt-3">
      {items === null && <p role="status" className="text-sm text-slate-500">{fr ? 'Chargement…' : 'Loading…'}</p>}
      {items?.length === 0 && !error && <p className="text-sm text-slate-600">{fr ? 'Aucun commentaire. Écris le premier !' : 'No comments yet. Write the first one!'}</p>}
      <ul className="space-y-2">
        {items?.map((c) => (
          <li key={c.id} className="rounded-2xl bg-slate-50 px-4 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">{c.author_name}{c.author_is_teacher && ` · ${fr ? 'Professeur' : 'Teacher'}`}</span>
              <span className="flex">
                {c.can_delete && <button type="button" aria-label={fr ? 'Supprimer ce commentaire' : 'Delete this comment'} className={icon} onClick={async () => { if (!window.confirm(fr ? 'Supprimer ce commentaire ?' : 'Delete this comment?')) return; const r = await removeComment(c.id); if (!r.ok) setError(r.error); await load(); }}><Trash2 className="w-4 h-4" /></button>}
                {viewer.member && !c.mine && <button type="button" aria-label={fr ? 'Signaler ce commentaire' : 'Report this comment'} className={icon} onClick={async () => { const r = await askReport(id, c.id, fr); if (!r) return; setError(r.error || null); setNote(r.note || null); await load(); }}><Flag className="w-4 h-4" /></button>}
              </span>
            </div>
            <p className="text-sm text-slate-800 whitespace-pre-wrap break-words">{c.body}</p>
          </li>
        ))}
      </ul>
      {note && <p role="status" className="text-sm text-emerald-700">{note}</p>}
      <ProjectAlert error={error} lang={lang} />
      {viewer.member ? (
        <form onSubmit={(e) => void send(e)} className="flex items-end gap-2">
          <textarea aria-label={fr ? 'Ton commentaire' : 'Your comment'} data-comment-box={id} rows={1} className="flex-1 min-w-0 min-h-[46px] border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white text-slate-900" maxLength={PROJECT_LIMITS.commentMax} value={text} onChange={(e) => setText(e.target.value)} placeholder={fr ? 'Écris un commentaire…' : 'Write a comment…'} />
          <button type="submit" disabled={busy || text.trim().length < 2} className="h-[46px] px-4 rounded-xl text-sm font-bold bg-[#F5C744] hover:bg-[#f7d367] text-[#070D1E] disabled:opacity-50">{fr ? 'Envoyer' : 'Send'}</button>
        </form>
      ) : !viewer.loggedIn ? (
        <button type="button" className="text-sm font-semibold underline underline-offset-4 text-slate-800 py-1" onClick={viewer.onLogin}>{fr ? 'Connecte-toi pour commenter' : 'Sign in to comment'}</button>
      ) : null}
    </section>
  );
};
