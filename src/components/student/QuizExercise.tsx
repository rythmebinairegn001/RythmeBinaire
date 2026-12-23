import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, ChevronRight, RotateCcw, Sparkle, XCircle } from 'lucide-react';
import { DetailedLesson } from '../../data/lessonsData';
import { PublicCourseItem } from '../../data/coursesData';
import { PreferredLanguage } from '../../types/database';
import { DEFAULT_PASS_PERCENT, correctSet, isQuestionCorrect, parseQuiz, scoreQuiz } from '../../data/quiz';
import { recordQuizAttempt } from '../../services/quizAttemptService';
import { tilt3DHandlers } from '../../hooks/useTilt3D';

interface Props {
  course: PublicCourseItem;
  lesson: DetailedLesson;
  lang: PreferredLanguage;
  onBackToLesson: () => void;
  onLessonCompleted?: (courseId: string, lessonId: string) => void;
  onNextLesson?: () => void;
}

const L = {
  fr: {
    title: 'Quiz de la leçon',
    back: 'Revenir à la leçon',
    one: 'Une seule bonne réponse',
    many: 'Plusieurs bonnes réponses possibles',
    validate: 'Valider cette réponse',
    progress: (d: number, t: number) => `${d} question${d > 1 ? 's' : ''} sur ${t} répondue${d > 1 ? 's' : ''} — la correction s’affiche après chaque réponse`,
    score: (c: number, t: number) => `${c} bonne${c > 1 ? 's' : ''} réponse${c > 1 ? 's' : ''} sur ${t}`,
    passed: 'Bravo, leçon validée ! 🎉',
    failed: (p: number) => `Il faut au moins ${p} % pour valider. Relis la leçon puis réessaie.`,
    retry: 'Réessayer',
    next: 'Passer à la leçon suivante',
    good: 'Bonne réponse',
    bad: 'Pas tout à fait',
    answerWas: 'Bonne réponse :',
    notSaved: 'Ce résultat n’a pas été enregistré (connexion absente ou instable). Refais le quiz en ligne pour garder ta note.',
    invalid: 'Ce quiz est mal configuré. Préviens ton professeur ou l’administrateur.',
  },
  en: {
    title: 'Lesson quiz',
    back: 'Back to the lesson',
    one: 'Only one correct answer',
    many: 'Several correct answers possible',
    validate: 'Check this answer',
    progress: (d: number, t: number) => `${d} of ${t} questions answered — each answer is corrected right away`,
    score: (c: number, t: number) => `${c} correct answer${c > 1 ? 's' : ''} out of ${t}`,
    passed: 'Well done, lesson completed! 🎉',
    failed: (p: number) => `You need at least ${p}% to pass. Re-read the lesson and try again.`,
    retry: 'Try again',
    next: 'Go to the next lesson',
    good: 'Correct',
    bad: 'Not quite',
    answerWas: 'Correct answer:',
    notSaved: 'This result was not saved (no connection or unstable). Retake the quiz online to keep your score.',
    invalid: 'This quiz is not set up correctly. Tell your teacher or the administrator.',
  },
};

export const QuizExercise: React.FC<Props> = ({ course, lesson, lang, onBackToLesson, onLessonCompleted, onNextLesson }) => {
  const t = L[lang === 'en' ? 'en' : 'fr'];
  const exercise = lesson.exercise;
  const raw = exercise?.instructions?.[lang] || exercise?.instructions?.fr;
  // Si la version anglaise n'existe pas ou est illisible, on retombe sur le français
  const quiz = useMemo(() => parseQuiz(raw) ?? parseQuiz(exercise?.instructions?.fr), [raw, exercise]);
  const [picks, setPicks] = useState<number[][]>([]);
  /** Questions déjà corrigées : la correction et l'explication s'affichent tout de suite après chaque réponse. */
  const [locked, setLocked] = useState<boolean[]>([]);
  const [checked, setChecked] = useState(false);
  /** Vrai si la note n'a pas pu être enregistrée (hors connexion par exemple) */
  const [notSaved, setNotSaved] = useState(false);

  const lessonTitle = (lesson.translations[lang] || lesson.translations.fr).title;
  const courseTitle = (course.translations[lang] || course.translations.fr).title;

  if (!quiz) {
    return (
      <div className="flex-1 p-8 text-center space-y-4">
        <p className="text-sm text-[var(--color-text-main)]">{t.invalid}</p>
        <button type="button" onClick={onBackToLesson} className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">
          {t.back}
        </button>
      </div>
    );
  }

  const passPercent = quiz.pass_percent ?? DEFAULT_PASS_PERCENT;
  const done = quiz.questions.filter((_, i) => locked[i]).length;
  const score = checked ? scoreQuiz(quiz, picks) : null;

  const finish = (finalPicks: number[][]) => {
    const s = scoreQuiz(quiz, finalPicks);
    setChecked(true);
    // Historique pour l'élève, le professeur et le parent
    // La note enregistrée est recalculée par la base, dans la langue réellement affichée
    const shownLang = lang === 'en' && parseQuiz(exercise?.instructions?.en) ? 'en' : 'fr';
    void recordQuizAttempt(exercise?.id, shownLang, quiz.questions.map((_, i) => finalPicks[i] || [])).then((r) => setNotSaved(r === 'failed'));
    if (s.passed && onLessonCompleted) onLessonCompleted(course.id, lesson.id);
  };

  /** Corrige une question ; quand toutes le sont, le score final est calculé et enregistré. */
  const lockQuestion = (qi: number, nextPicks: number[][]) => {
    if (locked[qi] || (nextPicks[qi] || []).length === 0) return;
    const nextLocked = [...locked];
    while (nextLocked.length < quiz.questions.length) nextLocked.push(false);
    nextLocked[qi] = true;
    setLocked(nextLocked);
    if (nextLocked.every(Boolean)) finish(nextPicks);
  };

  const toggle = (qi: number, oi: number, multi: boolean) => {
    if (checked || locked[qi]) return;
    const next = picks.map((p) => [...p]);
    while (next.length < quiz.questions.length) next.push([]);
    const cur = next[qi] || [];
    next[qi] = multi ? (cur.includes(oi) ? cur.filter((x) => x !== oi) : [...cur, oi]) : [oi];
    setPicks(next);
    // Une seule bonne réponse : la correction tombe dès le clic
    if (!multi) lockQuestion(qi, next);
  };

  const handleRetry = () => {
    setPicks([]);
    setLocked([]);
    setChecked(false);
    setNotSaved(false);
  };

  return (
    <div className="rb-enter flex-1 max-w-3xl w-full mx-auto p-4 md:p-6 space-y-5">
      <div className="space-y-1">
        <button
          type="button"
          onClick={onBackToLesson}
          className="inline-flex items-center gap-1 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> {t.back}
        </button>
        <p className="text-[11px] uppercase tracking-wide text-[var(--color-text-subtle)]">{courseTitle}</p>
        <h1 className="text-lg font-bold text-[var(--color-text-main)]">
          {t.title} — {lessonTitle}
        </h1>
      </div>

      {quiz.questions.map((q, qi) => {
        const multi = correctSet(q).length > 1;
        const mine = picks[qi] || [];
        const isLocked = !!locked[qi];
        const ok = isLocked && isQuestionCorrect(q, mine);
        const want = correctSet(q);
        const tilt = tilt3DHandlers(5);
        return (
          <section
            key={qi}
            className={`rb-tilt rounded-2xl border p-4 space-y-3 bg-[var(--color-card-bg)] transition-shadow ${
              isLocked ? (ok ? 'border-emerald-400/60 shadow-[0_0_0_1px_rgba(52,211,153,0.15)]' : 'border-rose-400/60 shadow-[0_0_0_1px_rgba(251,113,133,0.15)]') : 'border-[var(--color-card-border)] hover:shadow-md'
            }`}
            onMouseMove={tilt.onMouseMove}
            onMouseLeave={tilt.onMouseLeave}
          >
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-[var(--color-text-main)]">
                {qi + 1}. {q.q}
              </p>
              <p className="text-[11px] text-[var(--color-text-subtle)]">{multi ? t.many : t.one}</p>
            </div>
            {q.context && (
              <blockquote className="rounded-xl border-l-4 border-fuchsia-400/70 bg-[var(--color-bg-app)] px-3 py-2.5 text-[13px] leading-relaxed text-[var(--color-text-main)] whitespace-pre-line">
                {q.context}
              </blockquote>
            )}
            <div className="space-y-2" role={multi ? 'group' : 'radiogroup'} aria-label={q.q}>
              {q.options.map((opt, oi) => {
                const selected = mine.includes(oi);
                const isRight = want.includes(oi);
                let tone = selected
                  ? 'border-[var(--color-accent-blue)] bg-[var(--color-accent-blue)]/10'
                  : 'border-[var(--color-card-border)] hover:bg-[var(--color-bg-app)]';
                if (isLocked) {
                  tone = isRight
                    ? 'border-emerald-400 bg-emerald-500/10'
                    : selected
                    ? 'border-rose-400 bg-rose-500/10'
                    : 'border-[var(--color-card-border)] opacity-60';
                }
                return (
                  <label key={oi} className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-sm cursor-pointer transition-colors ${tone}`}>
                    <input
                      type={multi ? 'checkbox' : 'radio'}
                      name={`q-${qi}`}
                      checked={selected}
                      disabled={isLocked}
                      onChange={() => toggle(qi, oi, multi)}
                      className="mt-1"
                    />
                    <span className="text-[var(--color-text-main)]">{opt}</span>
                  </label>
                );
              })}
            </div>
            {multi && !isLocked && mine.length > 0 && (
              <button
                type="button"
                onClick={() => lockQuestion(qi, picks)}
                className="px-4 py-2 rounded-xl bg-[var(--color-accent-blue)] text-white text-xs font-semibold hover:opacity-90 active:scale-95 transition"
              >
                {t.validate}
              </button>
            )}
            {isLocked && (
              <div
                key={ok ? 'ok' : 'ko'}
                role="status"
                className={`rb-flip text-xs rounded-xl px-3 py-2 ${
                  ok ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
                }`}
              >
                <p className="font-semibold flex items-center gap-1">
                  {ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                  {ok ? t.good : t.bad}
                </p>
                {!ok && (
                  <p className="mt-0.5">
                    {t.answerWas} {want.map((i) => q.options[i]).join(' · ')}
                  </p>
                )}
                {q.explain && <p className="mt-0.5">{q.explain}</p>}
              </div>
            )}
          </section>
        );
      })}

      {!checked ? (
        <p className="text-xs text-[var(--color-text-muted)]">{t.progress(done, quiz.questions.length)}</p>
      ) : (
        score && (
          <div
            className={`rb-result3d rounded-2xl border p-5 space-y-3 overflow-hidden ${
              score.passed
                ? 'border-emerald-400/50 bg-gradient-to-br from-emerald-500/15 to-emerald-500/0'
                : 'border-amber-400/50 bg-gradient-to-br from-amber-500/15 to-amber-500/0'
            }`}
          >
            {score.passed && (
              <>
                <Sparkle className="rb-spark w-5 h-5 text-amber-400" style={{ left: '8%', top: '10%' }} />
                <Sparkle className="rb-spark w-4 h-4 text-emerald-400" style={{ right: '10%', top: '18%', animationDelay: '-1.4s' }} />
                <Sparkle className="rb-spark w-3.5 h-3.5 text-amber-300" style={{ right: '22%', bottom: '14%', animationDelay: '-2.2s' }} />
              </>
            )}
            <p className="text-sm font-bold text-[var(--color-text-main)]">
              {t.score(score.correct, score.total)} ({score.percent} %)
            </p>
            <p className="text-sm text-[var(--color-text-muted)]">{score.passed ? t.passed : t.failed(passPercent)}</p>
            {notSaved && <p role="status" className="text-xs text-amber-700 dark:text-amber-300">{t.notSaved}</p>}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--color-card-border)] bg-[var(--color-card-bg)] text-xs font-semibold text-[var(--color-text-main)] hover:bg-[var(--color-bg-app)] transition"
              >
                <RotateCcw className="w-3.5 h-3.5" /> {t.retry}
              </button>
              {score.passed && onNextLesson && (
                <button
                  type="button"
                  onClick={onNextLesson}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 active:scale-95 transition"
                >
                  {t.next} <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
};
