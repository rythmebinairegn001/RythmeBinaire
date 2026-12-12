/**
 * Suppression de SON PROPRE compte — Supabase Edge Function (Deno), fichier unique.
 *
 * Un élève connecté peut supprimer définitivement son compte. Le serveur :
 *   1. vérifie qui demande (jeton de connexion) ;
 *   2. refuse si c'est un compte enfant (c'est l'adulte responsable qui le supprime, via « Famille ») ;
 *   3. refuse si le compte n'est pas un compte élève (professeurs et administrateurs : nous contacter) ;
 *   4. refuse si l'élève est responsable d'enfants (il doit d'abord supprimer leurs comptes) ;
 *   5. exige le mot de confirmation « SUPPRIMER » (ou « DELETE ») ;
 *   6. supprime le compte d'authentification : la base supprime en cascade la progression, les soumissions,
 *      les messages Mansara AI, les notifications, les certificats, etc.
 *
 * La clé de service reste côté serveur. Déploiement : supabase functions deploy delete-account
 */

// deno-lint-ignore no-explicit-any
declare const Deno: any;

const CONFIRM_WORDS = ['SUPPRIMER', 'DELETE'];

export interface Deps {
  allowedOrigin: string;
  getUser(token: string): Promise<{ id: string } | null>;
  getProfile(userId: string): Promise<{ role: string; lang: 'fr' | 'en' } | null>;
  isChild(userId: string): Promise<boolean>;
  countChildren(guardianId: string): Promise<number>;
  deleteAuthUser(id: string): Promise<void>;
}

const MSG = {
  fr: {
    unauthorized: 'Connecte-toi pour continuer.',
    badRequest: 'Demande invalide.',
    confirm: 'Écris SUPPRIMER pour confirmer.',
    child: "Un compte enfant est supprimé par l'adulte responsable, depuis l'espace « Famille ».",
    role: 'Ce type de compte ne peut pas être supprimé ici. Écris-nous pour demander la suppression.',
    hasChildren: "Tu es responsable de comptes enfants. Supprime d'abord leurs comptes depuis « Famille », puis réessaie.",
    server: 'Erreur du serveur. Réessaie dans un instant.',
  },
  en: {
    unauthorized: 'Please sign in to continue.',
    badRequest: 'Invalid request.',
    confirm: 'Type DELETE to confirm.',
    child: 'A child account is deleted by the responsible adult, from the "Family" space.',
    role: 'This type of account cannot be deleted here. Write to us to request deletion.',
    hasChildren: 'You are responsible for child accounts. Delete their accounts from "Family" first, then try again.',
    server: 'Server error. Please try again in a moment.',
  },
} as const;

function cors(origin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
}
function json(status: number, body: unknown, origin: string): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(origin), 'Content-Type': 'application/json' } });
}

export async function handle(req: Request, deps: Deps): Promise<Response> {
  const origin = deps.allowedOrigin;
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed', code: 'method' }, origin);

  const auth = req.headers.get('Authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const caller = token ? await deps.getUser(token).catch(() => null) : null;
  if (!caller) return json(401, { error: MSG.fr.unauthorized, code: 'unauthorized' }, origin);

  // deno-lint-ignore no-explicit-any
  let body: any;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: MSG.fr.badRequest, code: 'bad_request' }, origin);
  }

  try {
    const profile = await deps.getProfile(caller.id);
    const m = MSG[profile?.lang === 'en' ? 'en' : 'fr'];
    if (!profile) return json(404, { error: m.badRequest, code: 'no_profile' }, origin);

    const word = typeof body?.confirm === 'string' ? body.confirm.trim().toUpperCase() : '';
    if (!CONFIRM_WORDS.includes(word)) return json(400, { error: m.confirm, code: 'confirm' }, origin);

    if (await deps.isChild(caller.id)) return json(403, { error: m.child, code: 'child_forbidden' }, origin);
    if (profile.role !== 'eleve') return json(403, { error: m.role, code: 'role_forbidden' }, origin);
    if ((await deps.countChildren(caller.id)) > 0) return json(409, { error: m.hasChildren, code: 'has_children' }, origin);

    await deps.deleteAuthUser(caller.id);
    return json(200, { ok: true }, origin);
  } catch {
    return json(500, { error: MSG.fr.server, code: 'server' }, origin);
  }
}

export function makeDeps(): Deps {
  const env = (k: string) => Deno.env.get(k) as string | undefined;
  const url = (env('SUPABASE_URL') || '').replace(/\/$/, '');
  const serviceKey = env('SUPABASE_SERVICE_ROLE_KEY') || '';
  const h = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` };
  const rest = (path: string, init: RequestInit = {}) => fetch(`${url}/rest/v1/${path}`, { ...init, headers: { ...h, ...(init.headers || {}) } });

  return {
    allowedOrigin: env('ALLOWED_ORIGIN') || '*',
    async getUser(token) {
      const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey: serviceKey, Authorization: `Bearer ${token}` } });
      if (!r.ok) return null;
      const u = await r.json();
      return u?.id ? { id: u.id as string } : null;
    },
    async getProfile(userId) {
      const r = await rest(`users?id=eq.${userId}&select=role,preferred_language&limit=1`);
      if (!r.ok) throw new Error('profile fetch failed');
      const rows = await r.json();
      const row = rows?.[0];
      return row ? { role: String(row.role), lang: row.preferred_language === 'en' ? 'en' : 'fr' } : null;
    },
    async isChild(userId) {
      const r = await rest(`guardian_links?child_id=eq.${userId}&select=child_id&limit=1`);
      if (!r.ok) throw new Error('child check failed');
      return ((await r.json()) as unknown[]).length > 0;
    },
    async countChildren(guardianId) {
      const r = await rest(`guardian_links?guardian_id=eq.${guardianId}&select=child_id`, {
        headers: { Prefer: 'count=exact', 'Range-Unit': 'items', Range: '0-0' },
      });
      if (!r.ok) throw new Error('count failed');
      return Number((r.headers.get('content-range') || '').split('/')[1]) || 0;
    },
    async deleteAuthUser(id) {
      const r = await fetch(`${url}/auth/v1/admin/users/${id}`, { method: 'DELETE', headers: { ...h, 'Content-Type': 'application/json' } });
      if (!r.ok && r.status !== 404) throw new Error('auth delete failed');
    },
  };
}

if (typeof Deno !== 'undefined' && typeof Deno.serve === 'function') {
  Deno.serve((req: Request) => handle(req, makeDeps()));
}
