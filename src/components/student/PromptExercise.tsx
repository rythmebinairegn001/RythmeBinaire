import React, { useMemo, useState } from 'react';
import { ArrowLeft, Bot, CheckCircle2, ChevronRight, Circle, Lightbulb, Loader2, MapPin, Sparkle, Target, XCircle } from 'lucide-react';
import { DetailedLesson } from '../../data/lessonsData';
import { PublicCourseItem } from '../../data/coursesData';
import { PreferredLanguage } from '../../types/database';
import { PROMPT_MAX_CHARS, PROMPT_MIN_CHARS, parsePromptTask, passCount } from '../../data/promptTask';
import { askPromptCoach, CoachResult } from '../../services/promptCoachService';

interface Props {
  course: PublicCourseItem;
  lesson: DetailedLesson;
  userId: string;
  lang: PreferredLanguage;
  onBackToLesson: () => void;
  onLessonCompleted?: (courseId: string, lessonId: string) => void;
  onNextLesson?: () => void;
}

const L = {
  fr: {
    title: 'Atelier IA',
    back: 'Revenir à la leçon',
    situation: 'La situation',
    mission: 'Ta mission',
    checks: 'Ce que Mansara vérifie',
    need: (n: number, t: number) => (n === t ? `Il faut remplir les ${t} points pour valider.` : `Il faut au moins ${n} points sur ${t} pour valider.`),
    required: 'obligatoire',
    label: 'Ta demande pour l’IA',
    placeholder: 'Écris ici la demande exacte que tu donnerais à une IA (ChatGPT, Gemini, Mansara…).',
    chars: (n: number) => `${n} / ${PROMPT_MAX_CHARS} caractères`,
    tooShort: (n: number) => `Encore ${n} caractère${n > 1 ? 's' : ''} minimum`,
    submit: 'Faire corriger par Mansara',
    submitting: 'Mansara lit ta demande…',
    again: 'Corriger ma nouvelle version',
    attempt: (n: number) => `Tentative n° ${n}`,
    simple: 'Correction simplifiée (Mansara n’était pas disponible) : vérifie aussi par toi-même.',
    score: (ok: number, t: number) => `${ok} point${ok > 1 ? 's' : ''} sur ${t}`,
    example: 'Exemple de bonne demande',
    exampleTip: 'Compare avec la tienne, puis réécris ta demande avec tes propres mots.',
    passed: 'Atelier validé ! 🎉 Ta demande donnerait un bon résultat.',
    keepTrying: 'Améliore ta demande en suivant le conseil, puis fais-la corriger à nouveau.',
    next: 'Passer à la leçon suivante',
    remaining: (n: number) => `Corrections restantes aujourd’hui : ${n}`,
    invalid: 'Cet atelier est mal configuré. Préviens ton professeur ou l’administrateur.',
    noData: 'Ne mets jamais de vraies données personnelles (noms, numéros, codes) dans une demande : invente-les.',
  },
  en: {
    title: 'AI workshop',
    back: 'Back to the lesson',
    situation: 'The situation',
    mission: 'Your mission',
    checks: 'What Mansara checks',
    need: (n: number, t: number) => (n === t ? `All ${t} points are needed to pass.` : `At least ${n} of ${t} points are needed to pass.`),
    required: 'required',
    label: 'Your request for the AI',
    placeholder: 'Write here the exact request you would give to an AI (ChatGPT, Gemini, Mansara…).',
    chars: (n: number) => `${n} / ${PROMPT_MAX_CHARS} characters`,
    tooShort: (n: number) => `${n} more character${n > 1 ? 's' : ''} minimum`,
    submit: 'Get it checked by Mansara',
    submitting: 'Mansara is reading your request…',
    again: 'Check my new version',
    attempt: (n: number) => `Attempt #${n}`,
    simple: 'Simplified check (Mansara was unavailable): check it yourself too.',
    score: (ok: number, t: number) => `${ok} point${ok > 1 ? 's' : ''} out of ${t}`,
    example: 'Example of a good request',
    exampleTip: 'Compare it with yours, then rewrite your request in your own words.',
    passed: 'Workshop completed! 🎉 Your request would get a good result.',
    keepTrying: 'Improve your request following the advice, then get it checked again.',
    next: 'Go to the next lesson',
    remaining: (n: number) => `Checks left today: ${n}`,
    invalid: 'This workshop is not set up correctly. Tell your teacher or the administrator.',
    noData: 'Never put real personal data (names, numbers, codes) in a request: make them up.',
  },
};

export const PromptExercise: React.FC<Props> = ({ course, lesson, userId, lang, onBackToLesson, onLessonCompleted, onNextLesson }) => {
  const t = L[lang === 'en' ? 'en' : 'fr'];
  const exercise = lesson.exercise;
  const task = useMemo(
    () => parsePromptTask(exercise?.instructions?.[lang]) ?? parsePromptTask(exercise?.instructions?.fr),
    [exercise, lang]
  );
  const draftKey = `rb_prompt_${userId}_${exercise?.id}`;
  const [prompt, setPrompt] = useState<string>(() => {
    try {
      return localStorage.getItem(draftKey) || '';
    } catch {
      return '';
    }
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CoachResult | null>(null);
  const [example, setExample] = useState<string | null>(null);
  const [everPassed, setEverPassed] = useState(false);

  const lessonTitle = (lesson.translations[lang] || lesson.translations.fr).title;
  const courseTitle = (course.translations[lang] || course.translations.fr).title;

  if (!task || !exercise) {
    return (
      <div className="flex-1 p-8 text-center space-y-4">
        <p className="text-sm text-[var(--color-text-main)]">{t.invalid}</p>
        <button type="button" onClick={onBackToLesson} className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">
          {t.back}
        </button>
      </div>
    );
  }

  const need = passCount(task);
  const status = (id: string): boolean | null => (result ? !!result.criteria.find((c) => c.id === id)?.ok : null);
  const okCount = result ? task.criteria.filter((c) => status(c.id)).length : 0;
  const trimmed = prompt.trim();
  const missingChars = Math.max(0, PROMPT_MIN_CHARS - trimmed.length);

  const onChange = (v: string) => {
    const next = v.slice(0, PROMPT_MAX_CHARS);
    setPrompt(next);
    try {
      localStorage.setItem(draftKey, next);
    } catch {
      /* stockage indisponible : on continue sans brouillon */
    }
  };

  const submit = async () => {
    if (busy || missingChars > 0) return;
    setBusy(true);
    setError(null);
    try {
      const r = await askPromptCoach(exercise.id, trimmed, lang === 'en' ? 'en' : 'fr');
      setResult(r);
      if (r.example) setExample(r.example);
      if (r.passed) {
        setEverPassed(true);
        if (onLessonCompleted) onLessonCompleted(course.id, lesson.id);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const card = 'rounded-2xl border border-[var(--color-card-border)] bg-[var(--color-card-bg)] p-4 space-y-2';

  return (
    <div className="rb-enter flex-1 max-w-3xl w-full mx-auto p-4 md:p-6 space-y-5" id="prompt-workshop">
      <div className="space-y-1">
        <button
          type="button"
          onClick={onBackToLesson}
          className="inline-flex items-center gap-1 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> {t.back}
        </button>
        <p className="text-[11px] uppercase tracking-wide text-[var(--color-text-subtle)]">{courseTitle}</p>
        <h1 className="text-lg font-bold text-[var(--color-text-main)] flex items-center gap-2">
          <span className="rb-icon3d rb-icon3d--purple w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4" />
          </span>
          <span>{/atelier|workshop/i.test(lessonTitle) ? lessonTitle : `${t.title} — ${lessonTitle}`}</span>
        </h1>
      </div>

      {task.situation.trim() && (
        <section className={card}>
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)] flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" /> {t.situation}
          </h2>
          <p className="text-sm text-[var(--color-text-main)] leading-relaxed whitespace-pre-line">{task.situation}</p>
        </section>
      )}

      <section className="rounded-2xl border border-fuchsia-500/30 bg-fuchsia-500/10 p-4 space-y-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-fuchsia-700 dark:text-fuchsia-300 flex items-center gap-1.5">
          <Target className="w-3.5 h-3.5" /> {t.mission}
        </h2>
        <p className="text-sm font-medium text-[var(--color-text-main)] leading-relaxed whitespace-pre-line">{task.task}</p>
      </section>

      <section className={card} aria-live="polite">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">{t.checks}</h2>
          {result && (
            <span className={`text-xs font-bold ${result.passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-300'}`}>
              {t.score(okCount, task.criteria.length)}
            </span>
          )}
        </div>
        <ul className="space-y-1.5">
          {task.criteria.map((c) => {
            const s = status(c.id);
            return (
              <li key={c.id} className="flex items-start gap-2 text-sm" data-testid={`crit-${c.id}`}>
                {s === null ? (
                  <Circle className="w-4 h-4 mt-0.5 shrink-0 text-[var(--color-text-subtle)]" />
                ) : s ? (
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-500" aria-label="✓" />
                ) : (
                  <XCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-500" aria-label="✗" />
                )}
                <span className={s === false ? 'text-[var(--color-text-main)] font-medium' : 'text-[var(--color-text-main)]'}>
                  {c.label}
                  {c.required && (
                    <span className="ml-1.5 align-middle px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase bg-rose-500/10 text-rose-700 dark:text-rose-300">
                      {t.required}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="text-[11px] text-[var(--color-text-subtle)]">{t.need(need, task.criteria.length)}</p>
      </section>

      <section className="space-y-2">
        <label htmlFor="prompt-input" className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
          {t.label}
        </label>
        <textarea
          id="prompt-input"
          value={prompt}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              e.preventDefault();
              void submit();
            }
          }}
          rows={7}
          placeholder={t.placeholder}
          className="w-full rounded-2xl border border-[var(--color-card-border)] bg-[var(--color-card-bg)] px-4 py-3 text-sm leading-relaxed text-[var(--color-text-main)] focus:outline-none focus:ring-2 focus:ring-fuchsia-500 resize-y"
        />
        <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] text-[var(--color-text-subtle)]">
          <span>{missingChars > 0 && trimmed.length > 0 ? t.tooShort(missingChars) : t.chars(prompt.length)}</span>
          <span>{t.noData}</span>
        </div>
        <button
          type="button"
          id="btn-prompt-check"
          onClick={() => void submit()}
          disabled={busy || missingChars > 0}
          className="rb-lift inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-700 text-white text-sm font-semibold disabled:opacity-40 transition"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
          {busy ? t.submitting : result ? t.again : t.submit}
        </button>
        {error && (
          <p role="alert" className="text-xs rounded-xl px-3 py-2 bg-rose-500/10 text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}
      </section>

      {result && (
        <section
          key={`${result.attempt}-${result.passed}`}
          className={`rb-flip rounded-2xl border p-4 space-y-2 ${
            result.passed ? 'border-emerald-400/50 bg-emerald-500/10' : 'border-amber-400/50 bg-amber-500/10'
          }`}
          id="prompt-feedback"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-sm font-bold text-[var(--color-text-main)] flex items-center gap-1.5">
              <Bot className="w-4 h-4 text-fuchsia-500" /> Mansara
            </p>
            <span className="text-[11px] text-[var(--color-text-subtle)]">{t.attempt(result.attempt)}</span>
          </div>
          <p className="text-sm text-[var(--color-text-main)] leading-relaxed whitespace-pre-line">{result.feedback}</p>
          {!result.via_ai && <p className="text-[11px] text-[var(--color-text-muted)]">{t.simple}</p>}
          {!result.passed && <p className="text-xs text-[var(--color-text-muted)]">{t.keepTrying}</p>}
          {result.remaining_today !== null && <p className="text-[11px] text-[var(--color-text-subtle)]">{t.remaining(result.remaining_today)}</p>}
        </section>
      )}

      {example && (
        <section className={card} id="prompt-example">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)] flex items-center gap-1.5">
            <Lightbulb className="w-3.5 h-3.5 text-amber-500" /> {t.example}
          </h2>
          <blockquote className="rounded-xl border-l-4 border-amber-400/70 bg-[var(--color-bg-app)] px-3 py-2.5 text-[13px] leading-relaxed text-[var(--color-text-main)] whitespace-pre-line">
            {example}
          </blockquote>
          {!everPassed && <p className="text-xs text-[var(--color-text-muted)]">{t.exampleTip}</p>}
        </section>
      )}

      {everPassed && (
        <div className="rb-result3d rounded-2xl border border-emerald-400/50 bg-gradient-to-br from-emerald-500/15 to-emerald-500/0 p-5 space-y-3 overflow-hidden">
          <Sparkle className="rb-spark w-5 h-5 text-amber-400" style={{ left: '8%', top: '10%' }} />
          <Sparkle className="rb-spark w-4 h-4 text-emerald-400" style={{ right: '10%', top: '18%', animationDelay: '-1.4s' }} />
          <p className="text-sm font-bold text-[var(--color-text-main)]">{t.passed}</p>
          {onNextLesson && (
            <button
              type="button"
              onClick={onNextLesson}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 active:scale-95 transition"
            >
              {t.next} <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
