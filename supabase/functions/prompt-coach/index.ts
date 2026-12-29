/**
 * Ateliers de prompts — point d'entrée de la fonction Supabase « prompt-coach ».
 * La logique (vérifications, limites, notation, niveaux d'indice) est dans logic.ts ;
 * ici, on la branche sur la base Supabase (REST) et sur les « cerveaux » IA (Gemini, Groq, Claude).
 */
import { handle, parseTask, type Deps, type Reservation } from './logic.ts';

// deno-lint-ignore no-explicit-any
declare const Deno: any;

/* ------------------------------------------------------------------------------------------
 * Branchement réel (Deno + REST Supabase + API des cerveaux). Non exécuté dans les tests.
 * ---------------------------------------------------------------------------------------- */

export function makeDeps(): Deps {
  const env = (k: string) => Deno.env.get(k) as string | undefined;
  const url = (env('SUPABASE_URL') || '').replace(/\/$/, '');
  const serviceKey = env('SUPABASE_SERVICE_ROLE_KEY') || '';
  const anthropicKey = env('ANTHROPIC_API_KEY') || '';
  const geminiKey = env('GEMINI_API_KEY') || '';
  const groqKey = env('GROQ_API_KEY') || '';
  const claudeModel = env('PROMPT_COACH_MODEL') || env('TUTOR_MODEL') || 'claude-haiku-5-5';
  const geminiModel = env('PROMPT_COACH_MODEL_GEMINI') || env('TUTOR_MODEL_GEMINI') || 'gemini-2.5-flash';
  const groqModel = env('PROMPT_COACH_MODEL_GROQ') || env('TUTOR_MODEL_GROQ') || 'llama-3.3-70b-versatile';
  const keys: Record<string, string> = { anthropic: anthropicKey, gemini: geminiKey, groq: groqKey };
  const order = (env('PROMPT_COACH_PROVIDERS') || env('ASSISTANT_PROVIDERS') || 'gemini,groq,anthropic')
    .split(',')
    .map((x) => x.trim())
    .filter((x) => keys[x]);
  const dailyQuota = Number(env('PROMPT_COACH_DAILY_QUOTA') || 30);
  const monthlyCap = Number(env('PROMPT_COACH_MONTHLY_CAP') || 6000);
  const userMonthlyCap = Number(env('PROMPT_COACH_USER_MONTHLY_CAP') || 300);
  const dbHeaders = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` };

  async function rest(path: string, init: RequestInit = {}): Promise<Response> {
    return fetch(`${url}/rest/v1/${path}`, { ...init, headers: { ...dbHeaders, ...(init.headers || {}) } });
  }
  async function count(query: string): Promise<number> {
    const r = await rest(`prompt_attempts?select=id&${query}`, {
      headers: { Prefer: 'count=exact', 'Range-Unit': 'items', Range: '0-0' },
    });
    if (!r.ok) throw new Error('count failed');
    const total = (r.headers.get('content-range') || '').split('/')[1];
    return Number(total) || 0;
  }

  return {
    config: { dailyQuota, monthlyCap, userMonthlyCap, hasKey: order.length > 0, allowedOrigin: env('ALLOWED_ORIGIN') || '*' },
    async getUser(token) {
      const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey: serviceKey, Authorization: `Bearer ${token}` } });
      if (!r.ok) return null;
      const u = await r.json();
      return u?.id ? { id: u.id as string } : null;
    },
    async getUserLang(userId) {
      const r = await rest(`users?id=eq.${userId}&select=preferred_language`);
      const rows = r.ok ? await r.json() : [];
      return rows?.[0]?.preferred_language === 'en' ? 'en' : 'fr';
    },
    async getChildLink(userId) {
      const r = await rest(`guardian_links?child_id=eq.${userId}&select=ai_allowed,suspended&limit=1`);
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('child link fetch failed');
      const rows = await r.json();
      return rows?.[0] ?? null;
    },
    async getTask(exerciseId, userToken, lang) {
      // Jeton de l'élève + clé publique : les règles de lecture de la base s'appliquent (accès payant compris)
      const r = await fetch(
        `${url}/rest/v1/exercises?id=eq.${exerciseId}&select=id,type,exercise_translations(lang,instructions)`,
        { headers: { apikey: env('SUPABASE_ANON_KEY') || serviceKey, Authorization: `Bearer ${userToken}` } }
      );
      if (!r.ok) throw new Error('exercise fetch failed');
      const rows = await r.json();
      const row = rows?.[0];
      if (!row || row.type !== 'prompt') return null;
      // deno-lint-ignore no-explicit-any
      const tr = (row.exercise_translations || []) as any[];
      const pick = (l: string) => tr.find((t) => t.lang === l)?.instructions;
      return parseTask(pick(lang)) ?? parseTask(pick('fr')) ?? parseTask(pick('en'));
    },
    async exerciseCount(userId, exerciseId) {
      return count(`user_id=eq.${userId}&exercise_id=eq.${exerciseId}`);
    },
    async reserve(userId) {
      const r = await rest('rpc/ai_reserve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_user: userId, p_kind: 'prompt', p_daily: dailyQuota, p_monthly_user: userMonthlyCap, p_monthly_global: monthlyCap }),
      });
      if (!r.ok) throw new Error('reserve failed');
      return (await r.json()) as Reservation;
    },
    async release(reservationId) {
      await rest('rpc/ai_release', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_id: reservationId }),
      });
    },
    async callModel(system, userPrompt) {
      async function viaGemini(): Promise<string> {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent`, {
          method: 'POST',
          headers: { 'x-goog-api-key': geminiKey, 'content-type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: {
              maxOutputTokens: 700,
              temperature: 0.2,
              responseMimeType: 'application/json',
              thinkingConfig: { thinkingBudget: 0 },
            },
          }),
          signal: AbortSignal.timeout(25000),
        });
        if (!r.ok) throw new Error(`gemini ${r.status}`);
        const data = await r.json();
        // deno-lint-ignore no-explicit-any
        return (data?.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || '').join('\n');
      }
      async function viaGroq(): Promise<string> {
        const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { Authorization: `Bearer ${groqKey}`, 'content-type': 'application/json' },
          body: JSON.stringify({
            model: groqModel,
            max_tokens: 600,
            temperature: 0.2,
            response_format: { type: 'json_object' },
            messages: [{ role: 'system', content: system }, { role: 'user', content: userPrompt }],
          }),
          signal: AbortSignal.timeout(25000),
        });
        if (!r.ok) throw new Error(`groq ${r.status}`);
        const data = await r.json();
        return data?.choices?.[0]?.message?.content || '';
      }
      async function viaAnthropic(): Promise<string> {
        const r = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'x-api-key': anthropicKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
          body: JSON.stringify({ model: claudeModel, max_tokens: 600, system, messages: [{ role: 'user', content: userPrompt }] }),
          signal: AbortSignal.timeout(25000),
        });
        if (!r.ok) throw new Error(`anthropic ${r.status}`);
        const data = await r.json();
        // deno-lint-ignore no-explicit-any
        return (data?.content || []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('\n');
      }
      const runners: Record<string, () => Promise<string>> = { gemini: viaGemini, groq: viaGroq, anthropic: viaAnthropic };
      let lastError: unknown = new Error('no provider');
      let unusable = '';
      for (const name of order) {
        try {
          const text = await runners[name]();
          if (text && text.includes('{')) return text;
          if (text && text.trim()) unusable = text; // a répondu, mais pas au bon format
        } catch (e) {
          console.error(`[prompt-coach] ${name} a échoué:`, String((e as Error)?.message || e));
          lastError = e;
        }
      }
      // Un cerveau a répondu (appel payé) : ce n'est pas une panne, la demande reste comptée.
      if (unusable) return unusable;
      throw lastError;
    },
    async record(row) {
      const r = await rest('prompt_attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ ...row, feedback: row.feedback.slice(0, 2000) }),
      });
      if (!r.ok) throw new Error('record failed');
    },
  };
}

if (typeof Deno !== 'undefined' && typeof Deno.serve === 'function') {
  Deno.serve((req: Request) => handle(req, makeDeps()));
}
