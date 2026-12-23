import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { QuizAttempt } from './quizAttemptStats';

export type { QuizAttempt } from './quizAttemptStats';

/** « saved » : note enregistrée ; « failed » : pas de connexion ou refus ; « skipped » : rien à enregistrer (non connecté, cours d'exemple). */
export type QuizRecordResult = 'saved' | 'failed' | 'skipped';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Enregistre une tentative de quiz. On envoie seulement les réponses cochées : la note est calculée
 * par la base (fonction submit_quiz), un élève ne peut donc pas s'inventer un score.
 * Ne casse jamais le quiz : hors connexion, il reste jouable mais n'est pas enregistré.
 */
export async function recordQuizAttempt(exerciseId: string | undefined, lang: 'fr' | 'en', picks: number[][]): Promise<QuizRecordResult> {
  try {
    if (!isSupabaseConfigured() || !exerciseId || !UUID_RE.test(exerciseId)) return 'skipped';
    const { data } = await supabase.auth.getSession();
    if (!data?.session) return 'skipped';
    const { error } = await supabase.rpc('submit_quiz', { p_exercise: exerciseId, p_lang: lang, p_picks: picks });
    return error ? 'failed' : 'saved';
  } catch {
    return 'failed';
  }
}

/** Tentatives d'un ou plusieurs élèves (la base ne renvoie que ce que l'utilisateur a le droit de voir). */
export async function loadQuizAttempts(userIds: string[]): Promise<QuizAttempt[]> {
  if (!isSupabaseConfigured() || userIds.length === 0) return [];
  const { data, error } = await supabase
    .from('quiz_attempts')
    .select('id, user_id, course_id, lesson_id, course_title, lesson_title, score, total, percent, passed, wrong, created_at')
    .in('user_id', userIds)
    .order('created_at', { ascending: false })
    .limit(2000);
  if (error) throw new Error(error.message);
  return (data || []) as QuizAttempt[];
}

// ---------------------------------------------------------------- Révision espacée (supabase/revision.sql)
import type { QuizReviewRow } from './quizReviewStats';

export async function loadQuizReviews(userId: string): Promise<QuizReviewRow[]> {
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await supabase
    .from('quiz_reviews')
    .select('course_id, lesson_id, q_index, correct, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(2000);
  if (error) throw new Error(error.message);
  return (data || []) as QuizReviewRow[];
}

/** Enregistre les réponses d'une séance de révision (silencieux en cas de souci). */
export async function recordQuizReviews(rows: { courseId: string; lessonId: string; qIndex: number; correct: boolean }[]): Promise<void> {
  try {
    if (!isSupabaseConfigured() || rows.length === 0) return;
    const { data } = await supabase.auth.getUser();
    const uid = data?.user?.id;
    if (!uid) return;
    await supabase.from('quiz_reviews').insert(rows.map((r) => ({ user_id: uid, course_id: r.courseId, lesson_id: r.lessonId, q_index: r.qIndex, correct: r.correct })));
  } catch {
    /* suivi facultatif */
  }
}
