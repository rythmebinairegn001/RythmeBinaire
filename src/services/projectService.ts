import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { validateText } from './forumService';

/**
 * Projets des élèves. Voir supabase/projets-eleves.sql.
 * Tout passe par des fonctions de la base : c'est elle qui décide (publication directe, retrait après 3 signalements, comptes enfants exclus).
 */
export type ProjectKind = 'site' | 'affiche' | 'document' | 'code' | 'autre';
export type ProjectStatus = 'pending' | 'approved' | 'rejected' | 'hidden';
type L = { fr: string; en: string };

export const PROJECT_KINDS: { id: ProjectKind; one: L; many: L }[] = [
  { id: 'site', one: { fr: 'Site web', en: 'Website' }, many: { fr: 'Sites web', en: 'Websites' } },
  { id: 'affiche', one: { fr: 'Affiche ou visuel', en: 'Poster or visual' }, many: { fr: 'Affiches et visuels', en: 'Posters and visuals' } },
  { id: 'document', one: { fr: 'Document', en: 'Document' }, many: { fr: 'Documents', en: 'Documents' } },
  { id: 'code', one: { fr: 'Programme', en: 'Program' }, many: { fr: 'Programmes', en: 'Programs' } },
  { id: 'autre', one: { fr: 'Autre', en: 'Other' }, many: { fr: 'Autres', en: 'Others' } },
];
export const kindLabel = (k: string, lang: 'fr' | 'en') => PROJECT_KINDS.find((x) => x.id === k)?.one[lang] || k;

export const PROJECT_LIMITS = { titleMin: 5, titleMax: 80, descMin: 20, descMax: 1000, commentMax: 500, pageSize: 12, imageChars: 200_000 };

export interface ProjectCard {
  id: string; title: string; excerpt: string; kind: ProjectKind; link: string | null; lang: 'fr' | 'en'; image_rev: string | null;
  author_name: string; author_is_teacher: boolean; published_at: string; bravos: number; comments: number; bravoed: boolean; mine: boolean;
}
export interface ProjectDetail {
  id: string; title: string; description: string; kind: ProjectKind; link: string | null; lang: 'fr' | 'en'; status: ProjectStatus;
  admin_note: string | null; image_rev: string | null; author_name: string; published_at: string | null; bravos: number; bravoed: boolean; mine: boolean;
}
export interface MyProject {
  id: string; title: string; description: string; kind: ProjectKind; link: string | null; lang: 'fr' | 'en'; status: ProjectStatus;
  admin_note: string | null; image_rev: string | null; bravos: number; submitted_at: string;
}
export interface ProjectComment { id: string; body: string; author_name: string; author_is_teacher: boolean; created_at: string; can_delete: boolean; mine: boolean }
export interface AdminProject {
  id: string; title: string; description: string; kind: ProjectKind; link: string | null; status: ProjectStatus; admin_note: string | null;
  image_rev: string | null; author_id: string; author_name: string; author_email: string; author_muted: boolean; reports: number; reasons: string | null; submitted_at: string;
}
export interface AdminProjectComment {
  id: string; project_title: string; body: string; status: 'visible' | 'hidden'; author_id: string; author_name: string; author_email: string;
  author_muted: boolean; reports: number; reasons: string | null; created_at: string;
}

const ERRORS = {
  empty: { fr: 'Ton texte est trop court (titre : 5 caractères minimum, description : 20).', en: 'Your text is too short (title: 5 characters minimum, description: 20).' },
  too_long: { fr: 'Ton texte est trop long : 1 000 caractères au maximum pour la description.', en: 'Your text is too long: 1,000 characters maximum for the description.' },
  link: { fr: 'Pas de lien dans ce texte. Mets-le dans la case « Lien de ton projet ».', en: 'No links in this text. Put it in the “Link to your project” box.' },
  personal_info: { fr: "N'écris pas d'e-mail ni de numéro de téléphone : cette page est publique.", en: 'Do not write e-mails or phone numbers: this page is public.' },
  bad_url: { fr: 'Le lien doit commencer par https:// et être complet (ex : https://mon-site.netlify.app).', en: 'The link must start with https:// and be complete (e.g. https://my-site.netlify.app).' },
  bad_image: { fr: "Cette image ne peut pas être utilisée. Essaie une photo JPG ou une capture d'écran.", en: 'This image cannot be used. Try a JPG photo or a screenshot.' },
  bad_kind: { fr: 'Choisis le type de ton projet.', en: 'Choose the type of your project.' },
  need_media: { fr: 'Ajoute une image ou un lien pour montrer ton projet.', en: 'Add an image or a link to show your project.' },
  rate_limited: { fr: "Tu as atteint la limite d'aujourd'hui. Reviens demain.", en: "You reached today's limit. Come back tomorrow." },
  own_project: { fr: 'Tu ne peux pas aimer ton propre projet.', en: 'You cannot like your own project.' },
  muted: { fr: "Tu ne peux plus publier ni commenter (décision de l'administrateur).", en: 'You can no longer publish or comment (administrator decision).' },
  child_account: { fr: 'Les comptes enfants ne peuvent pas publier ni commenter.', en: 'Child accounts cannot publish or comment.' },
  not_found: { fr: "Ce projet n'est plus disponible.", en: 'This project is no longer available.' },
  not_allowed: { fr: 'Action non autorisée.', en: 'Action not allowed.' },
  unavailable: { fr: 'Impossible pour le moment. Vérifie ta connexion et réessaie.', en: 'Not possible right now. Check your connection and try again.' },
} as const;
export type ProjectError = keyof typeof ERRORS;
export const projectError = (e: ProjectError, lang: 'fr' | 'en') => ERRORS[e][lang];

export type Result<T> = { ok: true; data: T } | { ok: false; error: ProjectError };

async function call<T>(fn: string, args: Record<string, unknown> = {}): Promise<Result<T>> {
  if (!isSupabaseConfigured()) return { ok: false, error: 'unavailable' };
  try {
    const { data, error } = await supabase.rpc(fn, args);
    if (!error) return { ok: true, data: data as T };
    const m = (error.message || '').trim();
    return { ok: false, error: m in ERRORS ? (m as ProjectError) : 'unavailable' };
  } catch {
    return { ok: false, error: 'unavailable' };
  }
}
async function rows<T>(fn: string, args: Record<string, unknown> = {}): Promise<Result<T[]>> {
  const r = await call<T[]>(fn, args);
  return r.ok && !Array.isArray(r.data) ? { ok: false, error: 'unavailable' } : r;
}

export const listProjects = (kind: ProjectKind | null, offset = 0, limit = PROJECT_LIMITS.pageSize) =>
  rows<ProjectCard>('project_list', { p_kind: kind, p_limit: limit, p_offset: offset });
export async function getProject(id: string): Promise<Result<ProjectDetail>> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: 'not_found' };
  const r = await rows<ProjectDetail>('project_get', { p_id: id });
  if (!r.ok) return r;
  return r.data[0] ? { ok: true, data: r.data[0] } : { ok: false, error: 'not_found' };
}
export const listComments = (id: string) => rows<ProjectComment>('project_comments', { p_id: id });
export const myProjects = () => rows<MyProject>('project_mine');

export interface ProjectForm { id: string | null; title: string; description: string; kind: ProjectKind; link: string; /** null = inchangée, '' = retirée */ image: string | null; hasOldImage: boolean }

/** « mon-site.netlify.app » devient « https://mon-site.netlify.app ». */
export function cleanLink(raw: string): string {
  const t = raw.trim();
  if (!t) return '';
  return /^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`;
}
/** Mêmes règles que la base, pour prévenir l'élève avant l'envoi. */
export function validateProject(f: ProjectForm): ProjectError | null {
  const text = (s: string, min: number) => validateText(s, min) as ProjectError | null;
  if (f.description.trim().length > PROJECT_LIMITS.descMax) return 'too_long';
  const bad = text(f.title, PROJECT_LIMITS.titleMin) || text(f.description, PROJECT_LIMITS.descMin);
  if (bad) return bad;
  const link = cleanLink(f.link);
  if (link && (link.length > 300 || !/^https:\/\/([a-z0-9-]+\.)+[a-z]{2,}([/?#][^\s<>"]*)?$/i.test(link))) return 'bad_url';
  if (!link && !(f.image || (f.image === null && f.hasOldImage))) return 'need_media';
  return null;
}
export async function submitProject(f: ProjectForm, lang: 'fr' | 'en'): Promise<Result<string>> {
  const bad = validateProject(f);
  if (bad) return { ok: false, error: bad };
  return call<string>('project_submit', { p_id: f.id, p_title: f.title, p_description: f.description, p_kind: f.kind, p_link: cleanLink(f.link) || null, p_image: f.image, p_lang: lang });
}
export const removeProject = (id: string) => call<null>('project_remove', { p_id: id });
/** « J'aime » (la table s'appelle encore « bravos » dans la base). */
export const setBravo = (id: string, on: boolean) => call<number>('project_bravo', { p_id: id, p_on: on });
export async function addComment(id: string, body: string): Promise<Result<string>> {
  const bad = validateText(body) as ProjectError | null;
  if (bad) return { ok: false, error: bad };
  return call<string>('project_comment', { p_id: id, p_body: body });
}
export const removeComment = (id: string) => call<null>('project_comment_remove', { p_comment: id });
export const reportProject = (id: string, comment: string | null, reason: string) => call<string>('project_report', { p_id: id, p_comment: comment, p_reason: reason });

// ---- Images : une image publiée ne change jamais de version, on la garde donc dans le navigateur (économie de données) ----
const IMG_CACHE = 'projets-images-v1';
const mem = new Map<string, Promise<string | null>>();
export function projectImage(id: string, rev: string): Promise<string | null> {
  const key = `${id}/${rev}`;
  const known = mem.get(key);
  if (known) return known;
  const p = (async () => {
    const url = `/__projet-image/${key}`;
    const store = 'caches' in window ? await caches.open(IMG_CACHE).catch(() => null) : null;
    const hit = await store?.match(url).catch(() => undefined);
    if (hit) return hit.text();
    const r = await call<string | null>('project_image', { p_id: id });
    if (!r.ok || !r.data || !/^data:image\/(webp|jpeg);base64,/.test(r.data)) {
      mem.delete(key);
      return null;
    }
    if (store) {
      await store.put(url, new Response(r.data)).catch(() => undefined);
      const keys = await store.keys().catch(() => []);
      for (const k of keys.slice(0, Math.max(0, keys.length - 60))) await store.delete(k).catch(() => undefined);
    }
    return r.data;
  })();
  mem.set(key, p);
  return p;
}

/** Réduit la photo dans le navigateur (≈ 100 Ko) avant l'envoi. Supprime aussi les données cachées (lieu, appareil). */
export async function compressImage(file: File): Promise<string | null> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml' || file.size > 25_000_000) return null;
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    for (const [max, quality] of [[1200, 0.8], [1000, 0.72], [800, 0.65], [640, 0.55], [480, 0.5]] as const) {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = c.getContext('2d');
      if (!g) return null;
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      let out = c.toDataURL('image/webp', quality);
      if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', quality); // Safari
      if (out.length <= 160_000) return out;
    }
    return null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// ---- Admin ----
export const adminProjects = (filter: 'pending' | 'all') => rows<AdminProject>('project_admin_list', { p_filter: filter });
export const adminProjectComments = (flagged: boolean) => rows<AdminProjectComment>('project_admin_comments', { p_flagged: flagged });
export const adminProjectAction = async (id: string, action: 'approve' | 'reject' | 'hide' | 'delete', note = '') => {
  const r = await call<string>('project_admin_action', { p_id: id, p_action: action, p_note: note });
  return r.ok && r.data === 'ok';
};
export const adminCommentAction = async (id: string, action: 'hide' | 'restore' | 'delete') => {
  const r = await call<string>('project_admin_comment', { p_comment: id, p_action: action });
  return r.ok && r.data === 'ok';
};
