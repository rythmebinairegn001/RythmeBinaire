/**
 * Ateliers de prompts (type d'exercice « prompt ») : l'élève écrit une vraie demande pour une IA,
 * Mansara la corrige critère par critère et le guide par indices progressifs.
 *
 * Comme les quiz, l'atelier est stocké dans un exercice normal : sa description est écrite en JSON
 * dans le champ « consigne » de chaque langue (FR et EN). Pas de nouvelle table pour le contenu.
 * La correction, elle, se fait côté serveur (fonction Supabase « prompt-coach »).
 */
export const PROMPT_TYPE = 'prompt';
export const PROMPT_MIN_CHARS = 20;
export const PROMPT_MAX_CHARS = 2000;

export interface PromptCriterion {
  /** Identifiant court et stable (ex : "role", "contexte") */
  id: string;
  /** Ce que Mansara vérifie, en une phrase visible par l'élève */
  label: string;
  /** Indice affiché quand le critère manque et que l'IA n'est pas disponible */
  hint?: string;
  /** Mots qui signalent le critère (correction de secours sans IA) */
  keywords?: string[];
  /** Mots interdits (critère « absence », correction de secours) : le critère échoue s'ils apparaissent */
  forbidden?: string[];
  /** Critère obligatoire : sans lui, l'atelier n'est jamais validé (ex : « aucune donnée personnelle ») */
  required?: boolean;
}

export interface PromptTask {
  /** La situation de départ (qui est l'élève, quel est son problème) */
  situation: string;
  /** Ce qu'on lui demande d'écrire */
  task: string;
  /** 2 à 7 critères */
  criteria: PromptCriterion[];
  /** Exemple de bonne demande, montré après réussite ou en dernier recours */
  example: string;
  /** Nombre de critères à remplir pour valider (par défaut : tous) */
  pass?: number;
}

/** Lit et vérifie un atelier. Renvoie null si le texte n'est pas un atelier valide. */
export function parsePromptTask(raw: string | undefined | null): PromptTask | null {
  if (!raw) return null;
  let d: any;
  try {
    d = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!d || typeof d.situation !== 'string' || typeof d.task !== 'string' || !d.task.trim()) return null;
  if (typeof d.example !== 'string' || !d.example.trim()) return null;
  if (!Array.isArray(d.criteria) || d.criteria.length < 2 || d.criteria.length > 7) return null;
  const ids = new Set<string>();
  for (const c of d.criteria) {
    if (!c || typeof c.id !== 'string' || !/^[a-z0-9_-]{1,30}$/i.test(c.id) || ids.has(c.id)) return null;
    if (typeof c.label !== 'string' || !c.label.trim()) return null;
    for (const f of ['keywords', 'forbidden'])
      if (c[f] !== undefined && (!Array.isArray(c[f]) || c[f].some((k: unknown) => typeof k !== 'string'))) return null;
    ids.add(c.id);
  }
  if (d.pass !== undefined && (!Number.isInteger(d.pass) || d.pass < 1 || d.pass > d.criteria.length)) return null;
  return d as PromptTask;
}

export function promptTaskProblem(raw: string | undefined | null): string | null {
  return parsePromptTask(raw)
    ? null
    : 'atelier de prompt invalide (JSON illisible, consigne vide, 2 à 7 critères avec un identifiant unique, exemple obligatoire…)';
}

export function passCount(task: PromptTask): number {
  return task.pass ?? task.criteria.length;
}

// ---------------------------------------------------------------- Édition (Administration)

export interface PromptDraft {
  situation: string;
  task: string;
  example: string;
  pass: number;
  criteria: Array<{ id: string; label: string; hint: string; keywords: string; forbidden: string; required: boolean }>;
}

export function emptyPromptDraft(): PromptDraft {
  return {
    situation: '',
    task: '',
    example: '',
    pass: 3,
    criteria: [
      { id: 'role', label: 'Rôle : tu dis à l’IA qui elle doit être', hint: '', keywords: 'tu es, agis comme, en tant que', forbidden: '', required: false },
      { id: 'contexte', label: 'Contexte : tu expliques ta situation', hint: '', keywords: '', forbidden: '', required: false },
      { id: 'tache', label: 'Tâche : tu dis précisément ce que tu veux', hint: '', keywords: '', forbidden: '', required: false },
      { id: 'format', label: 'Format : tu précises la forme ou la longueur de la réponse', hint: '', keywords: 'liste, tableau, lignes, mots, paragraphe', forbidden: '', required: false },
    ],
  };
}

export function promptTaskToDraft(t: PromptTask | null): PromptDraft {
  if (!t) return emptyPromptDraft();
  return {
    situation: t.situation,
    task: t.task,
    example: t.example,
    pass: passCount(t),
    criteria: t.criteria.map((c) => ({
      id: c.id,
      label: c.label,
      hint: c.hint || '',
      keywords: (c.keywords || []).join(', '),
      forbidden: (c.forbidden || []).join(', '),
      required: !!c.required,
    })),
  };
}

export function promptDraftProblem(d: PromptDraft): string | null {
  if (!d.task.trim()) return 'la consigne de l’atelier est vide';
  if (!d.example.trim()) return 'ajoute un exemple de bonne demande';
  const filled = d.criteria.filter((c) => c.label.trim());
  if (filled.length < 2) return 'au moins 2 critères';
  if (filled.length > 7) return '7 critères maximum';
  if (d.pass < 1 || d.pass > filled.length) return `le nombre de critères à remplir doit être entre 1 et ${filled.length}`;
  return null;
}

/** Transforme le brouillon en atelier enregistrable (identifiants générés et rendus uniques). */
export function promptDraftToTask(d: PromptDraft): PromptTask {
  const used = new Set<string>();
  const criteria: PromptCriterion[] = d.criteria
    .filter((c) => c.label.trim())
    .map((c, i) => {
      let id = (c.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30) || `c${i + 1}`;
      while (used.has(id)) id = `${id.slice(0, 27)}${i + 1}`;
      used.add(id);
      const out: PromptCriterion = { id, label: c.label.trim() };
      if (c.hint.trim()) out.hint = c.hint.trim();
      const kw = c.keywords.split(',').map((k) => k.trim()).filter(Boolean);
      if (kw.length) out.keywords = kw;
      const fb = (c.forbidden || '').split(',').map((k) => k.trim()).filter(Boolean);
      if (fb.length) out.forbidden = fb;
      if (c.required) out.required = true;
      return out;
    });
  const task: PromptTask = { situation: d.situation.trim(), task: d.task.trim(), criteria, example: d.example.trim() };
  const pass = Math.min(Math.max(1, d.pass), criteria.length);
  if (pass !== criteria.length) task.pass = pass;
  return task;
}
