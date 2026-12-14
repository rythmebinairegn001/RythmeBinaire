import React, { useState } from 'react';
import { PreferredLanguage } from '../../types/database';
import './lamp.css';

/**
 * Scène de connexion avec une lampe à corde.
 * Tirer la corde allume la lampe, puis change sa teinte (5 couleurs), puis l'éteint.
 * La teinte est publiée en variable CSS (--lamp-h) : la carte, le bouton et les
 * champs de la page s'y adaptent (règles dans index.css, section « Lampe »).
 *
 * Choix pour la faible connexion : 100 % SVG + CSS, aucune image, aucune bibliothèque.
 * Accessibilité : la corde se commande à la souris ET au clavier (Tab, puis Entrée ou Espace).
 */

const HUES = [45, 182, 345, 150, 220]; // jaune, turquoise, rose, vert, bleu
const STORAGE_KEY = 'rb-lamp-step';

// Étape -1 = lampe éteinte ; 0..4 = allumée avec HUES[étape]
function readStep(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return -1; // rien d'enregistré : lampe éteinte (Number(null) vaudrait 0 !)
    const v = Number(raw);
    return Number.isInteger(v) && v >= -1 && v < HUES.length ? v : -1;
  } catch {
    return -1; // stockage indisponible (navigation privée, etc.) : on démarre éteint
  }
}

function writeStep(step: number) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(step));
  } catch {
    /* sans importance : c'est juste une préférence d'affichage */
  }
}

interface Props {
  lang: PreferredLanguage;
  /** Change à chaque bascule connexion / inscription : relance l'animation d'entrée */
  viewKey?: string;
  children: React.ReactNode;
}

export const AuthLampScene: React.FC<Props> = ({ lang, viewKey, children }) => {
  const [step, setStep] = useState<number>(readStep);
  const [pulled, setPulled] = useState(false);
  const on = step >= 0;
  const hue = on ? HUES[step] : HUES[0];

  const pull = () => {
    const next = step >= HUES.length - 1 ? -1 : step + 1;
    setStep(next);
    writeStep(next);
    setPulled(true);
    window.setTimeout(() => setPulled(false), 200);
  };

  const label =
    lang === 'fr'
      ? on
        ? 'Tirer la corde pour changer la couleur'
        : 'Tirer la corde pour allumer la lampe'
      : on
        ? 'Pull the cord to change the colour'
        : 'Pull the cord to turn the lamp on';

  const hint = lang === 'fr' ? 'Tire la corde' : 'Pull the cord';

  return (
    <div
      className={`lamp-scope ${on ? 'lamp-on' : ''} relative flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8`}
      style={{ ['--lamp-h' as string]: hue } as React.CSSProperties}
    >
      <div className="rb-diag" aria-hidden="true" />
      <div className="relative z-10 w-full max-w-4xl flex flex-col md:flex-row items-center justify-center gap-4 md:gap-12">
        {/* La lampe */}
        <div className="shrink-0 flex flex-col items-center select-none md:sticky md:top-28 md:self-start">
          <svg
            viewBox="0 0 200 260"
            className="w-28 sm:w-36 md:w-52 h-auto overflow-visible"
            role="group"
            aria-label={lang === 'fr' ? 'Lampe décorative' : 'Decorative lamp'}
          >
            <defs>
              <linearGradient id="lamp-cone-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--lamp-accent)" stopOpacity="0.55" />
                <stop offset="100%" stopColor="var(--lamp-accent)" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Faisceau de lumière */}
            <polygon className="lamp-cone" points="62,76 138,76 196,252 4,252" fill="url(#lamp-cone-grad)" />

            {/* Pied, bras et articulations */}
            <ellipse cx="100" cy="246" rx="46" ry="7" fill="#0f172a" className="lamp-stroke" strokeWidth="1.5" />
            <polyline points="100,242 78,162 104,84" fill="none" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="78" cy="162" r="6" fill="#0f172a" className="lamp-stroke" strokeWidth="2" />

            {/* Abat-jour */}
            <path d="M50 78 Q100 6 150 78 Z" fill="#0f172a" className="lamp-stroke" strokeWidth="1.5" />
            <ellipse cx="100" cy="78" rx="50" ry="8" className="lamp-stroke lamp-rim" strokeWidth="3" />

            {/* Corde à tirer (souris + clavier) */}
            <g
              role="button"
              tabIndex={0}
              aria-label={label}
              onClick={pull}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  pull();
                }
              }}
              className="lamp-cord cursor-pointer"
            >
              {/* Zone de clic agrandie, invisible */}
              <rect x="116" y="82" width="32" height="96" fill="transparent" />
              <line
                x1="132"
                y1="82"
                x2="132"
                y2="150"
                stroke="#94a3b8"
                strokeWidth="2"
                style={{
                  transformOrigin: '132px 82px',
                  transform: pulled ? 'scaleY(1.2)' : 'none',
                  transition: 'transform 0.18s ease',
                }}
              />
              <circle
                cx="132"
                cy="152"
                r="7"
                fill="#0f172a"
                className="lamp-stroke"
                strokeWidth="2.5"
                style={{
                  transform: pulled ? 'translateY(14px)' : 'none',
                  transition: 'transform 0.18s ease',
                }}
              />
            </g>
          </svg>
          <p className="mt-1 text-[11px] tracking-widest uppercase text-[var(--color-text-subtle)]">{hint}</p>
          {/* Petits points : étape actuelle (purement visuel) */}
          <div className="mt-2 flex gap-1.5" aria-hidden="true">
            {HUES.map((h, i) => (
              <span
                key={h}
                className="w-1.5 h-1.5 rounded-full"
                style={{ background: i === step ? `hsl(${h} 88% 56%)` : 'rgba(148,163,184,0.35)' }}
              />
            ))}
          </div>

          {/* Message d'accueil : change avec la page (connexion / inscription) */}
          <div key={viewKey} className="rb-enter-left hidden md:block mt-6 max-w-[15rem] text-center space-y-3">
            <h2 className="font-display text-xl font-bold text-[var(--color-text-main)] leading-snug">
              {viewKey === 'register'
                ? lang === 'fr' ? 'Bienvenue !' : 'Welcome!'
                : lang === 'fr' ? 'Content de te revoir' : 'Good to see you again'}
            </h2>
            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              {viewKey === 'register'
                ? lang === 'fr'
                  ? 'Crée ton compte en une minute et commence à apprendre à ton rythme.'
                  : 'Create your account in a minute and start learning at your own pace.'
                : lang === 'fr'
                  ? 'Reprends là où tu t’étais arrêté.'
                  : 'Pick up where you left off.'}
            </p>
            {viewKey === 'register' && (
              <ul className="text-[11px] text-[var(--color-text-muted)] space-y-1.5 text-left inline-block">
                <li>✓ {lang === 'fr' ? 'Un tuteur IA qui guide pas à pas' : 'An AI tutor that guides you step by step'}</li>
                <li>✓ {lang === 'fr' ? 'Cours en français et en anglais' : 'Courses in French and English'}</li>
                <li>✓ {lang === 'fr' ? 'Pensé pour les connexions lentes' : 'Built for slow connections'}</li>
              </ul>
            )}
          </div>
        </div>

        {/* Le formulaire (connexion ou inscription) */}
        <div key={viewKey} className="rb-enter w-full max-w-md my-auto py-6">{children}</div>
      </div>
    </div>
  );
};
