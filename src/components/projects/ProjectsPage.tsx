import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink, Flag, Plus } from 'lucide-react';
import {
  MyProject, PROJECT_KINDS, PROJECT_LIMITS, ProjectCard, ProjectDetail, ProjectError, ProjectForm, ProjectKind,
  compressImage, getProject, kindLabel, listProjects, myProjects, removeProject, submitProject,
} from '../../services/projectService';
import { ProjectCover } from './ProjectCover';
import { ProjectActions, ProjectAlert, ProjectComments, Viewer, askReport } from './ProjectSocial';

type Lang = 'fr' | 'en';
const BTN = 'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 disabled:opacity-50';
const MAIN = 'inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-[#F5C744] hover:bg-[#f7d367] text-[#070D1E] disabled:opacity-50';
const FIELD = 'w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white text-slate-900';
const EMPTY: ProjectForm = { id: null, title: '', description: '', kind: 'site', link: '', image: null, hasOldImage: false };

const Wait: React.FC<{ lang: Lang }> = ({ lang }) => <p role="status" className="py-10 text-center text-sm text-slate-500">{lang === 'fr' ? 'Chargement…' : 'Loading…'}</p>;

/** « il y a 2 h », puis la date au-delà d'une semaine. */
function when(iso: string, lang: Lang): string {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  if (min < 1) return lang === 'fr' ? "à l'instant" : 'just now';
  if (min < 60) return rtf.format(-min, 'minute');
  if (min < 1440) return rtf.format(-Math.round(min / 60), 'hour');
  if (min < 10_080) return rtf.format(-Math.round(min / 1440), 'day');
  return new Date(iso).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Une publication du fil : on aime, commente et partage sans quitter la page. */
const Post: React.FC<{ p: ProjectCard; lang: Lang; viewer: Viewer; onOpen: (id: string) => void; onChange: (x: Partial<ProjectCard>) => void }> = ({ p, lang, viewer, onOpen, onChange }) => {
  const fr = lang === 'fr';
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<ProjectError | null>(null);
  return (
    <article data-project={p.id} className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
      <div className="px-4 sm:px-5 pt-4 pb-3 space-y-2">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="w-10 h-10 shrink-0 rounded-full bg-[#BEF264] text-[#070D1E] font-bold flex items-center justify-center">{p.author_name.charAt(0).toUpperCase()}</span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900">{p.author_name}{p.author_is_teacher && ` · ${fr ? 'Professeur' : 'Teacher'}`}</p>
            <p className="text-xs text-slate-600">{when(p.published_at, lang)} · {kindLabel(p.kind, lang)}</p>
          </div>
        </div>
        <h2 className="font-display text-lg font-bold text-slate-900 break-words"><button type="button" data-open={p.id} className="text-left hover:underline" onClick={() => onOpen(p.id)}>{p.title}</button></h2>
        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap break-words">{p.excerpt}{p.excerpt.length >= 300 && <> <button type="button" className="font-semibold underline" onClick={() => onOpen(p.id)}>{fr ? 'Lire la suite' : 'Read more'}</button></>}</p>
      </div>
      {p.image_rev && <ProjectCover id={p.id} rev={p.image_rev} kind={p.kind} alt={p.title} fit="natural" className="w-full min-h-48" />}
      <div className="px-4 sm:px-5 py-3 space-y-3">
        {p.link && !viewer.child && <a href={p.link} target="_blank" rel="noopener noreferrer nofollow ugc" className={`${BTN} w-full`}><ExternalLink className="w-4 h-4 shrink-0" /><span className="truncate">{fr ? 'Ouvrir' : 'Open'} {p.link.replace(/^https:\/\//, '').split(/[/?#]/)[0]}</span></a>}
        <ProjectActions lang={lang} viewer={viewer} id={p.id} title={p.title} likes={p.bravos} liked={p.bravoed} mine={p.mine} comments={p.comments} commentsOpen={open}
          onLike={(bravoed, bravos) => onChange({ bravoed, bravos })} onComment={() => setOpen((v) => !v)} onError={setError} />
        <ProjectAlert error={error} lang={lang} />
        {open && <ProjectComments id={p.id} lang={lang} viewer={viewer} onCount={(comments) => onChange({ comments })} />}
      </div>
    </article>
  );
};

/** Fil d'actualité : les projets publiés, du plus récent au plus ancien. */
const Feed: React.FC<{ lang: Lang; viewer: Viewer; onOpen: (id: string) => void }> = ({ lang, viewer, onOpen }) => {
  const fr = lang === 'fr';
  const [kind, setKind] = useState<ProjectKind | null>(null);
  const [items, setItems] = useState<ProjectCard[] | null>(null);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<ProjectError | null>(null);
  useEffect(() => {
    let cancelled = false;
    setItems(null); setError(null);
    void listProjects(kind).then((r) => {
      if (cancelled) return;
      if (!r.ok) { setItems([]); setMore(false); setError(r.error); return; }
      setItems(r.data); setMore(r.data.length === PROJECT_LIMITS.pageSize);
    });
    return () => { cancelled = true; };
  }, [kind, viewer.loggedIn]);
  const loadMore = async () => {
    const r = await listProjects(kind, items?.length || 0);
    if (!r.ok) { setError(r.error); return; }
    setItems((old) => { const seen = new Set((old || []).map((x) => x.id)); return [...(old || []), ...r.data.filter((x) => !seen.has(x.id))]; });
    setMore(r.data.length === PROJECT_LIMITS.pageSize);
  };
  const change = (id: string, x: Partial<ProjectCard>) => setItems((old) => (old || []).map((p) => (p.id === id ? { ...p, ...x } : p)));
  const chip = (on: boolean) => `shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold border ${on ? 'bg-[#BEF264] border-[#BEF264] text-[#070D1E]' : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'}`;
  return (
    <div className="space-y-5">
      <div role="group" aria-label={fr ? 'Filtrer par type' : 'Filter by type'} className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={!kind} className={chip(!kind)} onClick={() => setKind(null)}>{fr ? 'Tout' : 'All'}</button>
        {PROJECT_KINDS.map((k) => <button key={k.id} type="button" aria-pressed={kind === k.id} className={chip(kind === k.id)} onClick={() => setKind(k.id)}>{k.many[lang]}</button>)}
      </div>
      <ProjectAlert error={error} lang={lang} />
      {items === null ? <Wait lang={lang} /> : items.length === 0 && !error ? (
        <div className="rounded-2xl border border-dashed border-slate-300 px-5 py-12 text-center space-y-1">
          <p className="font-display text-lg font-bold text-slate-900">{fr ? 'Aucun projet ici pour le moment' : 'No projects here yet'}</p>
          <p className="text-sm text-slate-600">{fr ? 'Publie le tien : il sera le premier.' : 'Publish yours: it will be the first.'}</p>
        </div>
      ) : (
        <div className="space-y-5">{items.map((p) => <Post key={p.id} p={p} lang={lang} viewer={viewer} onOpen={onOpen} onChange={(x) => change(p.id, x)} />)}</div>
      )}
      {more && <div className="text-center"><button type="button" className={BTN} onClick={() => void loadMore()}>{fr ? 'Voir plus' : 'Load more'}</button></div>}
    </div>
  );
};

/** Page d'un seul projet (lien partagé). */
const Detail: React.FC<{ id: string; lang: Lang; viewer: Viewer; onBack: () => void }> = ({ id, lang, viewer, onBack }) => {
  const fr = lang === 'fr';
  const [p, setP] = useState<ProjectDetail | null>(null);
  const [count, setCount] = useState(0);
  const [error, setError] = useState<ProjectError | null>(null);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    void getProject(id).then((r) => { if (cancelled) return; if (r.ok) setP(r.data); else setError(r.error); });
    return () => { cancelled = true; };
  }, [id, viewer.loggedIn]);
  const back = <button type="button" className={BTN} onClick={onBack}><ArrowLeft className="w-4 h-4" />{fr ? 'Tous les projets' : 'All projects'}</button>;
  if (!p) return <div className="space-y-4">{back}{error ? <ProjectAlert error={error} lang={lang} /> : <Wait lang={lang} />}</div>;
  const live = p.status === 'approved';
  return (
    <article className="space-y-6">
      {back}
      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
        <ProjectCover id={p.id} rev={p.image_rev} kind={p.kind} alt={`${fr ? 'Image du projet' : 'Project image'} : ${p.title}`} fit="natural" className="w-full min-h-40" />
        <div className="p-4 sm:p-5 space-y-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-emerald-700">{kindLabel(p.kind, lang)}</p>
            <h1 className="font-display text-2xl font-bold text-slate-900 break-words">{p.title}</h1>
            <p className="text-sm text-slate-600">{fr ? 'Par' : 'By'} {p.author_name}{p.published_at && live && ` · ${when(p.published_at, lang)}`}</p>
          </div>
          {!live && <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{fr ? "Ce projet n'est pas public en ce moment. Toi seul peux le voir ici." : 'This project is not public right now. Only you can see it here.'}</p>}
          <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap break-words">{p.description}</p>
          {p.link && !viewer.child && (
            <div className="space-y-1.5">
              <a href={p.link} target="_blank" rel="noopener noreferrer nofollow ugc" className={MAIN}><ExternalLink className="w-4 h-4" />{fr ? 'Ouvrir le projet' : 'Open the project'}</a>
              <p className="text-xs text-slate-600 break-all">{fr ? 'Ce lien ouvre un autre site' : 'This link opens another site'} : {p.link}</p>
            </div>
          )}
          {live && (
            <>
              <ProjectActions lang={lang} viewer={viewer} id={p.id} title={p.title} likes={p.bravos} liked={p.bravoed} mine={p.mine} comments={count}
                onLike={(bravoed, bravos) => setP((x) => x && { ...x, bravoed, bravos })} onComment={() => document.querySelector<HTMLElement>(`[data-comment-box="${p.id}"]`)?.focus()} onError={setError} />
              <ProjectAlert error={error} lang={lang} />
              <ProjectComments id={p.id} lang={lang} viewer={viewer} onCount={setCount} />
              {note && <p role="status" className="text-sm text-emerald-700">{note}</p>}
              {viewer.member && !p.mine && <button type="button" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:underline py-1" onClick={async () => { const r = await askReport(p.id, null, fr); if (r) { setError(r.error || null); setNote(r.note || null); } }}><Flag className="w-3.5 h-3.5" />{fr ? 'Signaler ce projet' : 'Report this project'}</button>}
            </>
          )}
        </div>
      </div>
    </article>
  );
};

const Editor: React.FC<{ lang: Lang; initial: ProjectForm; oldRev: string | null; onCancel: () => void; onDone: () => void }> = ({ lang, initial, oldRev, onCancel, onDone }) => {
  const fr = lang === 'fr';
  const [f, setF] = useState<ProjectForm>(initial);
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState<'image' | 'send' | null>(null);
  const [error, setError] = useState<ProjectError | null>(null);
  const set = (x: Partial<ProjectForm>) => setF((s) => ({ ...s, ...x }));
  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy('image'); setError(null);
    const data = await compressImage(file);
    setBusy(null);
    if (data) set({ image: data }); else setError('bad_image');
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('send'); setError(null);
    const r = await submitProject(f, lang);
    setBusy(null);
    if (r.ok) onDone(); else setError(r.error);
  };
  const showOld = f.image === null && f.hasOldImage && f.id && oldRev;
  const over = f.description.trim().length - PROJECT_LIMITS.descMax;
  const label = 'block text-sm font-semibold text-slate-800';
  return (
    <form id="project-form" onSubmit={(e) => void submit(e)} className="max-w-2xl mx-auto space-y-5">
      <h1 className="font-display text-2xl font-bold text-slate-900">{f.id ? (fr ? 'Modifier mon projet' : 'Edit my project') : fr ? 'Publier un projet' : 'Publish a project'}</h1>
      <div className="space-y-1.5">
        <label htmlFor="project-title" className={label}>{fr ? 'Titre' : 'Title'}</label>
        <input id="project-title" className={FIELD} maxLength={PROJECT_LIMITS.titleMax} value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder={fr ? 'Ex : Le site de la boutique de ma tante' : "E.g. My aunt's shop website"} />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="project-kind" className={label}>{fr ? 'Type de projet' : 'Type of project'}</label>
        <select id="project-kind" className={FIELD} value={f.kind} onChange={(e) => set({ kind: e.target.value as ProjectKind })}>
          {PROJECT_KINDS.map((k) => <option key={k.id} value={k.id}>{k.one[lang]}</option>)}
        </select>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="project-desc" className={label}>Description</label>
        <textarea id="project-desc" className={`${FIELD} min-h-[120px]`} aria-invalid={over > 0} aria-describedby="project-desc-count" value={f.description} onChange={(e) => set({ description: e.target.value })} placeholder={fr ? "À quoi il sert ? Comment l'as-tu fait ?" : 'What is it for? How did you make it?'} />
        <p id="project-desc-count" role={over > 0 ? 'alert' : undefined} className={over > 0 ? 'text-sm font-semibold text-amber-700' : 'text-xs text-slate-600'}>
          {over > 0
            ? fr ? `Trop long : enlève ${over} caractère${over > 1 ? 's' : ''} pour pouvoir publier.` : `Too long: remove ${over} character${over > 1 ? 's' : ''} to publish.`
            : `${f.description.trim().length} / ${PROJECT_LIMITS.descMax}`}
        </p>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="project-link" className={label}>{fr ? 'Lien de ton projet' : 'Link to your project'}</label>
        <input id="project-link" inputMode="url" autoCapitalize="none" autoComplete="off" className={FIELD} maxLength={300} value={f.link} onChange={(e) => set({ link: e.target.value })} placeholder="https://mon-site.netlify.app" />
        <p className="text-xs text-slate-600">{fr ? 'Facultatif si tu ajoutes une image.' : 'Optional if you add an image.'}</p>
      </div>
      <div className="space-y-2">
        <p className={label}>{fr ? "Image ou capture d'écran" : 'Image or screenshot'}</p>
        {f.image && <img src={f.image} alt={fr ? 'Aperçu' : 'Preview'} className="max-h-64 rounded-xl border border-slate-200" />}
        {showOld && <ProjectCover id={f.id as string} rev={oldRev} kind={f.kind} alt={fr ? 'Image actuelle' : 'Current image'} fit="contain" className="w-full h-48 rounded-xl" />}
        <input id="project-image" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only peer" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} />
        <label htmlFor="project-image" className={`${BTN} w-fit cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-500`}>{f.image || showOld ? (fr ? "Changer l'image" : 'Change the image') : fr ? 'Choisir une image' : 'Choose an image'}</label>
        {(f.image || showOld) && <button type="button" className="block text-xs font-semibold underline text-slate-600 py-1" onClick={() => set({ image: f.id ? '' : null })}>{fr ? "Retirer l'image" : 'Remove the image'}</button>}
        <p className="text-xs text-slate-600">{busy === 'image' ? (fr ? "Préparation de l'image…" : 'Preparing the image…') : fr ? "L'image est réduite sur ton appareil avant l'envoi, pour économiser tes données." : 'The image is reduced on your device before sending, to save your data.'}</p>
      </div>
      <label className="flex items-start gap-3 text-sm text-slate-800">
        <input id="project-consent" type="checkbox" className="mt-1" checked={ok} onChange={(e) => setOk(e.target.checked)} />
        <span>{fr ? "C'est mon travail. J'accepte que ce projet soit visible par tout le monde avec mon prénom et l'initiale de mon nom. Si une personne est reconnaissable sur l'image, elle est d'accord." : 'This is my work. I agree that this project is visible to everyone with my first name and last initial. Anyone recognisable in the image has agreed.'}</span>
      </label>
      <ProjectAlert error={error} lang={lang} />
      <div className="flex flex-wrap gap-2">
        <button id="project-send" type="submit" className={MAIN} disabled={!ok || busy !== null || over > 0}>{busy === 'send' ? (fr ? 'Publication…' : 'Publishing…') : f.id ? (fr ? 'Enregistrer' : 'Save') : fr ? 'Publier' : 'Publish'}</button>
        <button type="button" className={BTN} onClick={onCancel}>{fr ? 'Annuler' : 'Cancel'}</button>
      </div>
      <p className="text-xs text-slate-600">{fr ? "Ton projet est visible tout de suite. S'il ne respecte pas les règles, il peut être signalé puis retiré." : 'Your project is visible right away. If it breaks the rules, it can be reported and removed.'}</p>
    </form>
  );
};

const STATUS: Record<MyProject['status'], { fr: string; en: string; cls: string }> = {
  pending: { fr: "En vérification par l'administrateur", en: 'Being checked by the administrator', cls: 'bg-amber-50 border-amber-200 text-amber-900' },
  approved: { fr: 'Publié', en: 'Published', cls: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
  rejected: { fr: 'À revoir', en: 'Needs changes', cls: 'bg-amber-50 border-amber-200 text-amber-900' },
  hidden: { fr: "Retiré par l'administrateur", en: 'Removed by the administrator', cls: 'bg-slate-100 border-slate-200 text-slate-800' },
};

const Mine: React.FC<{ lang: Lang; onOpen: (id: string) => void; onEdit: (p: MyProject) => void }> = ({ lang, onOpen, onEdit }) => {
  const fr = lang === 'fr';
  const [items, setItems] = useState<MyProject[] | null>(null);
  const [error, setError] = useState<ProjectError | null>(null);
  const load = useCallback(async () => { const r = await myProjects(); if (r.ok) setItems(r.data); else { setItems([]); setError(r.error); } }, []);
  useEffect(() => { void load(); }, [load]);
  if (items === null) return <Wait lang={lang} />;
  return (
    <div className="space-y-3">
      <ProjectAlert error={error} lang={lang} />
      {items.length === 0 && !error && <p className="py-8 text-center text-sm text-slate-600">{fr ? "Tu n'as pas encore publié de projet." : 'You have not published a project yet.'}</p>}
      <ul className="space-y-3">
        {items.map((p) => (
          <li key={p.id} className="flex flex-col sm:flex-row gap-4 rounded-2xl border border-slate-200 bg-white p-4">
            <ProjectCover id={p.id} rev={p.image_rev} kind={p.kind} alt="" className="w-full sm:w-40 h-28 rounded-xl shrink-0" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-bold text-slate-900 break-words">{p.title}</h2>
                <span className={`px-2.5 py-0.5 rounded-full border text-xs font-semibold ${STATUS[p.status].cls}`}>{STATUS[p.status][lang]}</span>
              </div>
              {p.admin_note && <p className="text-sm text-slate-800 break-words"><strong>{fr ? 'Message de l’administrateur' : 'Message from the administrator'} :</strong> {p.admin_note}</p>}
              {p.status === 'approved' && <p className="text-sm text-slate-600">{p.bravos} {fr ? "j'aime" : 'likes'}</p>}
              <div className="flex flex-wrap gap-2">
                <button type="button" className={BTN} onClick={() => onOpen(p.id)}>{fr ? 'Voir' : 'View'}</button>
                {p.status !== 'hidden' && <button type="button" className={BTN} onClick={() => onEdit(p)}>{fr ? 'Modifier' : 'Edit'}</button>}
                <button type="button" className={BTN} onClick={async () => { if (!window.confirm(fr ? 'Supprimer ce projet, ses j’aime et ses commentaires ?' : 'Delete this project, its likes and its comments?')) return; const r = await removeProject(p.id); if (!r.ok) setError(r.error); await load(); }}>{fr ? 'Supprimer' : 'Delete'}</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

interface Props {
  lang: Lang; loggedIn: boolean;
  /** Peut publier et commenter (jamais un compte enfant ; la base le vérifie aussi). */
  member: boolean; child: boolean;
  onLogin: () => void;
}

export const ProjectsPage: React.FC<Props> = ({ lang, loggedIn, member, child, onLogin }) => {
  const fr = lang === 'fr';
  const [screen, setScreen] = useState<'list' | 'mine' | 'edit'>('list');
  const [openId, setOpenId] = useState<string | null>(() => new URLSearchParams(window.location.search).get('projet'));
  const [edit, setEdit] = useState<{ form: ProjectForm; rev: string | null }>({ form: EMPTY, rev: null });
  const [sent, setSent] = useState(false);
  const viewer: Viewer = { loggedIn, member, child, onLogin };
  const top = () => window.scrollTo({ top: 0 });
  const open = (id: string | null) => { setOpenId(id); window.history.replaceState(null, '', id ? `/?projet=${id}` : '/?page=projets'); top(); };
  const publish = () => { if (!loggedIn) return onLogin(); setSent(false); setEdit({ form: EMPTY, rev: null }); setScreen('edit'); top(); };
  const tab = (on: boolean) => `px-4 py-2.5 text-sm font-semibold border-b-2 ${on ? 'border-emerald-600 text-slate-900' : 'border-transparent text-slate-600 hover:text-slate-900'}`;

  return (
    <div id="projects-page" className="w-full max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {openId ? (
        <Detail key={openId} id={openId} lang={lang} viewer={viewer} onBack={() => open(null)} />
      ) : screen === 'edit' && member ? (
        <Editor lang={lang} initial={edit.form} oldRev={edit.rev} onCancel={() => { setScreen(edit.form.id ? 'mine' : 'list'); top(); }} onDone={() => { setSent(true); setScreen(edit.form.id ? 'mine' : 'list'); top(); }} />
      ) : (
        <>
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5 max-w-xl">
              <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">{fr ? 'Projets des élèves' : 'Student projects'}</h1>
              <p className="text-sm text-slate-600">{fr ? "Des sites, des affiches et des programmes créés avec ce qu'on apprend ici." : 'Websites, posters and programs made with what we learn here.'}</p>
            </div>
            {!child && <button id="project-new" type="button" className={MAIN} onClick={publish}><Plus className="w-4 h-4" />{fr ? 'Publier mon projet' : 'Publish my project'}</button>}
          </header>
          {member && (
            <div role="tablist" className="flex border-b border-slate-200">
              <button type="button" role="tab" aria-selected={screen !== 'mine'} className={tab(screen !== 'mine')} onClick={() => { setSent(false); setScreen('list'); }}>{fr ? "Fil d'actualité" : 'Feed'}</button>
              <button id="projects-mine" type="button" role="tab" aria-selected={screen === 'mine'} className={tab(screen === 'mine')} onClick={() => setScreen('mine')}>{fr ? 'Mes projets' : 'My projects'}</button>
            </div>
          )}
          {sent && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{edit.form.id ? (fr ? 'Modification enregistrée.' : 'Change saved.') : fr ? 'Ton projet est publié. Partage-le sur WhatsApp !' : 'Your project is published. Share it on WhatsApp!'}</p>}
          {screen === 'mine' && member ? (
            <Mine lang={lang} onOpen={open} onEdit={(p) => { setSent(false); setEdit({ form: { id: p.id, title: p.title, description: p.description, kind: p.kind, link: p.link || '', image: null, hasOldImage: !!p.image_rev }, rev: p.image_rev }); setScreen('edit'); top(); }} />
          ) : (
            <Feed lang={lang} viewer={viewer} onOpen={open} />
          )}
        </>
      )}
    </div>
  );
};
