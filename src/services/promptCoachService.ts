import { supabase, isSupabaseConfigured } from '../lib/supabase';

/**
 * Ateliers de prompts : appelle la fonction Supabase « prompt-coach » avec le jeton de connexion de l'élève.
 * Adresse : VITE_PROMPT_COACH_URL, ou (par défaut) la même que le tuteur avec « prompt-coach » à la place
 * de « tutor-hint » — rien de plus à régler sur Vercel si le tuteur est déjà branché.
 */
export interface CoachResult {
  criteria: Array<{ id: string; ok: boolean }>;
  passed: boolean;
  feedback: string;
  level: number;
  attempt: number;
  via_ai: boolean;
  example: string | null;
  remaining_today: number | null;
}

export function getPromptCoachUrl(): string | null {
  const explicit = (import.meta.env?.VITE_PROMPT_COACH_URL as string | undefined)?.trim();
  if (explicit) return /^https:\/\/\S+$/i.test(explicit) ? explicit : null;
  const tutor = (import.meta.env?.VITE_TUTOR_API_URL as string | undefined)?.trim();
  if (tutor && /\/tutor-hint\/?$/.test(tutor)) return tutor.replace(/\/tutor-hint\/?$/, '/prompt-coach');
  return null;
}

export async function askPromptCoach(exerciseId: string, prompt: string, lang: 'fr' | 'en'): Promise<CoachResult> {
  const fr = lang !== 'en';
  const url = getPromptCoachUrl();
  if (!url || !isSupabaseConfigured()) {
    throw new Error(fr ? 'La correction par Mansara n’est pas encore disponible.' : 'Checking by Mansara is not available yet.');
  }
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error(fr ? 'Reconnecte-toi pour faire corriger ta demande.' : 'Please sign in again.');
  let resp: Response;
  try {
    resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ exercise_id: exerciseId, prompt }),
    });
  } catch {
    throw new Error(fr ? 'Impossible de joindre Mansara. Vérifie ta connexion et réessaie.' : 'Cannot reach Mansara. Check your connection and try again.');
  }
  const payload = (await resp.json().catch(() => null)) as (Partial<CoachResult> & { error?: string }) | null;
  if (!resp.ok || !payload || !Array.isArray(payload.criteria)) {
    throw new Error(payload?.error || (fr ? 'Mansara est momentanément indisponible.' : 'Mansara is temporarily unavailable.'));
  }
  return {
    criteria: payload.criteria,
    passed: !!payload.passed,
    feedback: payload.feedback || '',
    level: payload.level || 1,
    attempt: payload.attempt || 1,
    via_ai: payload.via_ai !== false,
    example: payload.example || null,
    remaining_today: typeof payload.remaining_today === 'number' ? payload.remaining_today : null,
  };
}
