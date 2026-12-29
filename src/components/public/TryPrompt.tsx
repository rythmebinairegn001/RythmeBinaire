import React, { useRef, useState } from 'react';
import { ArrowRight, Check, CheckCircle2, Circle, Lightbulb, RotateCcw } from 'lucide-react';
import { PreferredLanguage } from '../../types/database';
import { checkTryPrompt, TRY_MAX_CHARS, TRY_MIN_CHARS, TRY_POINTS, TRY_TEXTS, TryPoint } from '../../data/tryPrompt';

/** Mini-atelier « Essaie maintenant » de l'accueil : aucune connexion, aucun compte, aucun appel à une IA. */
export const TryPrompt: React.FC<{ lang: PreferredLanguage; onRegister: () => void }> = ({ lang, onRegister }) => {
  const x = TRY_TEXTS[lang];
  const [text, setText] = useState('');
  const [result, setResult] = useState<Record<TryPoint, boolean> | null>(null);
  const [tries, setTries] = useState(0);
  const [tooShort, setTooShort] = useState(false);
  const [showExample, setShowExample] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const missing = result ? TRY_POINTS.filter((p) => !result[p]) : [];
  const done = !!result && missing.length === 0;

  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    const short = text.trim().length < TRY_MIN_CHARS;
    setTooShort(short);
    if (short) {
      setResult(null);
      inputRef.current?.focus();
      return;
    }
    setResult(checkTryPrompt(lang, text));
    setTries((n) => n + 1);
  };

  const write = (value: string) => {
    setText(value);
    setResult(null);
    setTooShort(false);
    const el = inputRef.current;
    if (el) {
      el.focus();
      requestAnimationFrame(() => el.setSelectionRange(value.length, value.length));
    }
  };

  const restart = () => {
    setTries(0);
    setShowExample(false);
    write('');
  };

  return (
    <section id="try-prompt" className="rb-try-section max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">{x.title}</h2>
        <p className="text-sm sm:text-base text-slate-600">{x.subtitle}</p>
      </div>

      <div className="rb-try">
        <form onSubmit={verify} className="rb-try-main">
          <p className="rb-try-situation">
            <b>{x.situationLabel}</b>
            {x.situation}
          </p>
          <label htmlFor="try-prompt-input" className="rb-try-label">{x.inputLabel}</label>
          <textarea
            id="try-prompt-input"
            ref={inputRef}
            value={text}
            maxLength={TRY_MAX_CHARS}
            rows={4}
            placeholder={x.placeholder}
            aria-invalid={tooShort}
            aria-describedby={tooShort ? 'try-prompt-short' : undefined}
            onChange={(e) => {
              setText(e.target.value);
              setTooShort(false);
            }}
          />
          {tooShort && <p id="try-prompt-short" role="alert" className="rb-try-short">{x.tooShort}</p>}
          <div className="rb-try-actions">
            <button type="submit" className="rb-try-check">{x.check}</button>
            {!text && (
              <button type="button" className="rb-sublink" onClick={() => write(x.starter)}>{x.starterCta}</button>
            )}
            {!done && tries >= 2 && !showExample && (
              <button type="button" className="rb-sublink" onClick={() => setShowExample(true)}>{x.showExample}</button>
            )}
          </div>
          {showExample && !done && (
            <div className="rb-try-example">
              <b>{x.exampleLabel}</b>
              <p>{x.example}</p>
              <button type="button" className="rb-sublink" onClick={() => write(x.example)}>{x.useExample}</button>
            </div>
          )}
        </form>

        <div className="rb-try-side" aria-live="polite">
          <ul>
            {TRY_POINTS.map((p) => (
              <li key={p} className={result?.[p] ? 'ok' : result ? 'ko' : ''}>
                {result?.[p] ? <CheckCircle2 className="w-5 h-5" aria-hidden="true" /> : <Circle className="w-5 h-5" aria-hidden="true" />}
                <span>{x.points[p]}</span>
                {result && <span className="sr-only">{result[p] ? '✓' : '✗'}</span>}
              </li>
            ))}
          </ul>

          {!done && (
            <div className="rb-try-tip">
              <Lightbulb className="w-4 h-4" aria-hidden="true" />
              <div>
                <b>{missing.length ? (missing.length === 1 ? x.hintTitle : `${4 - missing.length} / 4`) : x.waiting}</b>
                <p>{missing.length ? x.hints[missing[0]] : x.waitingText}</p>
              </div>
            </div>
          )}

          {done && (
            <div className="rb-try-done">
              <p className="rb-try-win"><Check className="w-5 h-5" aria-hidden="true" />{x.doneTitle}</p>
              <p>{x.doneText}</p>
              <blockquote>
                <b>{x.answerLabel}</b>
                {x.answer}
              </blockquote>
              <div className="rb-try-actions">
                <button type="button" id="btn-try-register" onClick={onRegister} className="rb-lead-btn">
                  <span>{x.signup}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button type="button" onClick={restart} className="rb-try-retry">
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  {x.retry}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      <p className="rb-try-note">{x.note}</p>
    </section>
  );
};
