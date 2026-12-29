import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { ExerciseTest, ExerciseSubmission, AiHintRequest } from '../types/database';
import { getTestsForExercise } from '../data/exerciseTestsData';
import { runLocally } from './codeRunner';
import { runHtmlExercise } from './htmlRunner';
import { saveTests, loadTests } from '../lib/offlineStore';

export interface ExecuteRequest {
  exercise_id: string;
  language: string;
  code: string;
  tests: ExerciseTest[];
}

export interface FailedTestDetail {
  test_id?: string;
  expected?: string;
  actual?: string;
  message?: string;
}

export interface ExecuteResponse {
  status: 'pass' | 'fail' | 'error';
  output: string;
  execution_time_ms: number;
  failed_tests: FailedTestDetail[];
  /** Page HTML de l'élève, pour l'aperçu (exercices HTML/CSS). */
  preview_html?: string;
}

export interface HintRequest {
  user_id: string;
  exercise_id: string;
  code: string;
  current_hint_level: number;
  language: string;
  /** Dernière sortie de la console (aide le tuteur à repérer l'erreur). */
  last_output?: string;
}

export interface HintResponse {
  hint_level: number;
  hint_text: string;
  is_final_solution: boolean;
}

type LocalExerciseSubmission = ExerciseSubmission & { output: string };
type LocalAiHintRequest = AiHintRequest & { is_final_solution: boolean };

const DAILY_HINT_QUOTA = 20;
const HINTS_STORAGE_KEY_PREFIX = 'rythmebinaire_ai_hints_';
const SUBMISSIONS_STORAGE_KEY_PREFIX = 'rythmebinaire_submissions_';

// Local storage helpers
function getLocalHints(userId: string): LocalAiHintRequest[] {
  try {
    const raw = localStorage.getItem(`${HINTS_STORAGE_KEY_PREFIX}${userId}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalHints(userId: string, hints: LocalAiHintRequest[]): void {
  try {
    localStorage.setItem(`${HINTS_STORAGE_KEY_PREFIX}${userId}`, JSON.stringify(hints));
  } catch (e) {
    console.error('Failed to save hints locally:', e);
  }
}

function getLocalSubmissions(userId: string): LocalExerciseSubmission[] {
  try {
    const raw = localStorage.getItem(`${SUBMISSIONS_STORAGE_KEY_PREFIX}${userId}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalSubmissions(userId: string, subs: LocalExerciseSubmission[]): void {
  try {
    localStorage.setItem(`${SUBMISSIONS_STORAGE_KEY_PREFIX}${userId}`, JSON.stringify(subs));
  } catch (e) {
    console.error('Failed to save submissions locally:', e);
  }
}

/**
 * Fetch tests associated with an exercise (from Supabase exercise_tests or local dataset)
 */
export async function fetchExerciseTests(exerciseId: string): Promise<ExerciseTest[]> {
  const fallbackTests = getTestsForExercise(exerciseId);

  if (!isSupabaseConfigured()) {
    return fallbackTests;
  }

  try {
    const { data, error } = await supabase
      .from('exercise_tests')
      .select('*')
      .eq('exercise_id', exerciseId);

    if (error || !data || data.length === 0) {
      return (await loadTests(exerciseId)) ?? fallbackTests;
    }

    void saveTests(exerciseId, data as ExerciseTest[]);
    return data as ExerciseTest[];
  } catch {
    return (await loadTests(exerciseId)) ?? fallbackTests;
  }
}

/**
 * Calculate the remaining daily hint quota for a student (20 minus today's requests)
 */
export async function getDailyHintQuota(
  userId: string
): Promise<{ used: number; remaining: number; total: number }> {
  const todayStr = new Date().toISOString().slice(0, 10); // YYYY-MM-DD

  // First check local storage
  const localHints = getLocalHints(userId);
  const localTodayCount = localHints.filter((h) => h.created_at.slice(0, 10) === todayStr).length;

  if (!isSupabaseConfigured()) {
    const remaining = Math.max(0, DAILY_HINT_QUOTA - localTodayCount);
    return { used: localTodayCount, remaining, total: DAILY_HINT_QUOTA };
  }

  try {
    // Count from Supabase ai_hint_requests
    const todayStart = `${todayStr}T00:00:00.000Z`;
    const { data, error } = await supabase
      .from('ai_hint_requests')
      .select('id, created_at')
      .eq('user_id', userId)
      .gte('created_at', todayStart);

    if (error || !data) {
      const remaining = Math.max(0, DAILY_HINT_QUOTA - localTodayCount);
      return { used: localTodayCount, remaining, total: DAILY_HINT_QUOTA };
    }

    const count = Math.max(data.length, localTodayCount);
    const remaining = Math.max(0, DAILY_HINT_QUOTA - count);
    return { used: count, remaining, total: DAILY_HINT_QUOTA };
  } catch {
    const remaining = Math.max(0, DAILY_HINT_QUOTA - localTodayCount);
    return { used: localTodayCount, remaining, total: DAILY_HINT_QUOTA };
  }
}

/**
 * Fetch all hints received by the student for a specific exercise, ordered oldest to newest
 */
export async function getExerciseHintHistory(
  userId: string,
  exerciseId: string
): Promise<AiHintRequest[]> {
  const localList = getLocalHints(userId).filter((h) => h.exercise_id === exerciseId);

  if (!isSupabaseConfigured()) {
    return localList.sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
  }

  try {
    const { data, error } = await supabase
      .from('ai_hint_requests')
      .select('*')
      .eq('user_id', userId)
      .eq('exercise_id', exerciseId)
      .order('created_at', { ascending: true });

    if (error || !data || data.length === 0) {
      return localList.sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
    }

    return data as AiHintRequest[];
  } catch {
    return localList.sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
  }
}

/**
 * Execute student code:
 * Calls POST https://sandbox.rythmebinairegn.org/execute
 * With Authorization: Bearer {SANDBOX_API_KEY}
 * Falls back to mock function while sandbox is in pilot / staging.
 */
export async function executeCode(
  req: ExecuteRequest,
  userId: string
): Promise<ExecuteResponse> {
  const sandboxUrl = (import.meta.env?.VITE_SANDBOX_API_URL as string | undefined)?.trim();

  // The endpoint must validate the authenticated user server-side. Never expose
  // a shared sandbox secret in a VITE_ variable, as it is bundled to the browser.
  if (sandboxUrl && isSupabaseConfigured()) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error('No authenticated session');
      const resp = await fetch(sandboxUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(req),
      });

      if (resp.ok) {
        const result = (await resp.json()) as ExecuteResponse;
        await recordSubmission(userId, req.exercise_id, req.code, result);
        return result;
      }
    } catch {
      // Fallback to mock simulation
    }
  }

  // HTML/CSS : vraie vérification de la page, dans le navigateur
  if (req.language === 'html') {
    const tests = req.tests.length > 0 ? req.tests : getTestsForExercise(req.exercise_id);
    const htmlResult = await runHtmlExercise(req.code, tests);
    await recordSubmission(userId, req.exercise_id, req.code, htmlResult);
    return htmlResult;
  }

  // Exécution réelle dans le navigateur (Python via Pyodide, JavaScript)
  const local = await runLocally(req);
  if (local) {
    await recordSubmission(userId, req.exercise_id, req.code, local);
    return local;
  }

  // Langage non pris en charge : on le dit honnêtement, sans simuler un résultat.
  return {
    status: 'error',
    output: `L'exécution du langage « ${req.language} » n'est pas encore disponible sur la plateforme.`,
    execution_time_ms: 0,
    failed_tests: [{ message: `Langage non pris en charge : ${req.language}` }],
  };
}

/**
 * Record code submission into exercise_submissions table
 */
async function recordSubmission(
  userId: string,
  exerciseId: string,
  code: string,
  result: ExecuteResponse
): Promise<void> {
  const submissionRecord: LocalExerciseSubmission = {
    id: `sub-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    user_id: userId,
    exercise_id: exerciseId,
    code_submitted: code,
    status: result.status,
    output: result.output,
    execution_time_ms: result.execution_time_ms,
    created_at: new Date().toISOString(),
  };

  // Always save locally
  const currentLocal = getLocalSubmissions(userId);
  saveLocalSubmissions(userId, [submissionRecord, ...currentLocal]);

  // Save to Supabase if configured
  if (isSupabaseConfigured()) {
    try {
      // La base crée elle-même l'identifiant (uuid) et la date ; elle ne garde pas la sortie du programme.
      const { error } = await supabase.from('exercise_submissions').insert([
        {
          user_id: userId,
          exercise_id: exerciseId,
          code_submitted: code.slice(0, 20000),
          status: result.status,
          execution_time_ms: Math.round(result.execution_time_ms || 0),
        },
      ]);
      if (error) console.warn('Could not persist submission to Supabase:', error.message);
    } catch (err) {
      console.warn('Could not persist submission to Supabase:', err);
    }
  }
}

/**
 * Request an AI Hint from Tutor API:
 * POST https://tutor.rythmebinairegn.org/hint
 * Headers: Authorization: Bearer {TUTOR_API_KEY}
 * Body: { user_id, exercise_id, code, current_hint_level, language }
 */
export async function requestAiHint(req: HintRequest): Promise<HintResponse> {
  // 1. Quota check
  const quota = await getDailyHintQuota(req.user_id);
  if (quota.remaining <= 0) {
    throw new Error("Quota d'indices atteint pour aujourd'hui, reviens demain");
  }

  const tutorUrl = (import.meta.env?.VITE_TUTOR_API_URL as string | undefined)?.trim();

  // Tuteur réel : une Supabase Edge Function (supabase/functions/tutor-hint). Elle garde la clé IA
  // secrète, décide elle-même du niveau d'indice, applique les limites ET enregistre l'indice.
  // Ici on n'enregistre donc rien, et on ne retombe JAMAIS sur le faux tuteur en cas d'erreur :
  // un élève ne doit pas prendre un « [MOCK] » pour une vraie réponse.
  if (tutorUrl && isSupabaseConfigured()) {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) throw new Error('Reconnecte-toi pour demander un indice.');
    let resp: Response;
    try {
      resp = await fetch(tutorUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          exercise_id: req.exercise_id,
          code: req.code,
          last_output: req.last_output,
        }),
      });
    } catch {
      throw new Error('Impossible de joindre le tuteur. Vérifie ta connexion et réessaie.');
    }
    const payload = (await resp.json().catch(() => null)) as
      | (Partial<HintResponse> & { error?: string })
      | null;
    if (!resp.ok || !payload || typeof payload.hint_text !== 'string') {
      throw new Error(payload?.error || 'Le tuteur est momentanément indisponible.');
    }
    return payload as HintResponse;
  }

  // En production, jamais de faux indices : si le tuteur n'est pas configuré, on le dit honnêtement.
  if (!import.meta.env?.DEV) {
    throw new Error("Le tuteur IA n'est pas disponible pour le moment. Réessaie plus tard.");
  }

  // Mode développement (pas de tuteur configuré) : faux indices clairement marqués [MOCK].
  const mockResponse = generateMockHint(req);
  await recordHintRequest(req.user_id, req.exercise_id, req.code, mockResponse);
  return mockResponse;
}

/**
 * Generates an explicitly identifiable mock hint response.
 * Follows the instruction:
 * "Pour le mock, fais en sorte que la fonction simulant l'API renvoie des réponses plausibles mais clairement identifiables comme test (ex: "[MOCK] Ceci est un indice simulé, niveau 2"), pour qu'on ne confonde jamais un mock avec une vraie réponse une fois les vraies API branchées."
 */
function generateMockHint(req: HintRequest): HintResponse {
  const level = req.current_hint_level || 1;

  if (level === 1) {
    return {
      hint_level: 1,
      hint_text: `[MOCK] Indice simulé (Niveau 1) : Pour afficher du texte en Python, appelle la fonction intégrée print(...) en plaçant la chaîne de caractères entre guillemets doubles.`,
      is_final_solution: false,
    };
  }

  if (level === 2) {
    return {
      hint_level: 2,
      hint_text: `[MOCK] Indice simulé (Niveau 2) : Fais bien attention aux majuscules et à l'orthographe du nom du projet. La chaîne exacte demandée est "Hello RythmeBinaireGn".`,
      is_final_solution: false,
    };
  }

  // Final solution at level >= 3
  return {
    hint_level: level,
    hint_text: `[MOCK] Solution complète simulée :\nprint("Hello RythmeBinaireGn")`,
    is_final_solution: true,
  };
}

/**
 * Record hint request into ai_hint_requests table
 */
async function recordHintRequest(
  userId: string,
  exerciseId: string,
  code: string,
  response: HintResponse
): Promise<void> {
  const record: LocalAiHintRequest = {
    id: `hint-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    user_id: userId,
    exercise_id: exerciseId,
    hint_level: response.hint_level,
    request_context: code,
    response_text: response.hint_text,
    is_final_solution: response.is_final_solution,
    created_at: new Date().toISOString(),
  };

  // Save to local storage
  const currentHints = getLocalHints(userId);
  saveLocalHints(userId, [...currentHints, record]);

  // Save to Supabase if configured
  if (isSupabaseConfigured()) {
    try {
      await supabase.from('ai_hint_requests').insert([
        {
          id: record.id,
          user_id: userId,
          exercise_id: exerciseId,
          request_context: code,
          hint_level: response.hint_level,
          response_text: response.hint_text,
          created_at: record.created_at,
        },
      ]);
    } catch (err) {
      console.warn('Could not record hint in Supabase:', err);
    }
  }
}
