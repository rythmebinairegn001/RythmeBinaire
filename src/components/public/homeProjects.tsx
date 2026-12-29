import React from 'react';
import type { CourseTrack } from '../../types/database';

/**
 * Projets présentés sur la page d'accueil (« Ce que tu vas construire »).
 * Ce sont des projets PROPOSÉS par les cours, pas des travaux d'élèves :
 * chaque entrée correspond à un vrai cours / projet final du catalogue.
 * Les illustrations sont de petits SVG (quelques centaines d'octets) : zéro image à télécharger.
 */
export type ProjectKind = 'chat' | 'cv' | 'poster' | 'model';

export interface HomeProject {
  id: ProjectKind;
  courseId: string;
  track: CourseTrack;
  titleFr: string;
  titleEn: string;
  descFr: string;
  descEn: string;
}

export const PROJECTS: HomeProject[] = [
  {
    id: 'chat',
    courseId: 'f317ede2-29ce-5b3b-8979-559cee8643e6',
    track: 'ia',
    titleFr: 'Des messages clients prêts à envoyer',
    titleEn: 'Customer messages ready to send',
    descFr: 'Annonces, réponses et relances WhatsApp écrites avec l’IA, puis vérifiées par toi.',
    descEn: 'WhatsApp ads, replies and follow-ups written with AI, then checked by you.',
  },
  {
    id: 'cv',
    courseId: 'f317ede2-29ce-5b3b-8979-559cee8643e6',
    track: 'ia',
    titleFr: 'Un CV et une lettre qui te ressemblent',
    titleEn: 'A CV and letter that sound like you',
    descFr: 'L’IA t’aide à bien présenter ton parcours, sans rien inventer.',
    descEn: 'AI helps you present your experience well, without making anything up.',
  },
  {
    id: 'poster',
    courseId: '78c710eb-c9fb-57d9-853a-21a5c817f6a3',
    track: 'bureautique',
    titleFr: 'Une affiche pour ton activité',
    titleEn: 'A poster for your business',
    descFr: 'Couleurs, textes et mise en page avec Canva, pour tes statuts et ta boutique.',
    descEn: 'Colours, text and layout with Canva, for your statuses and your shop.',
  },
  {
    id: 'model',
    courseId: 'd1ff8b6d-93fe-5096-ab03-2b34b6074e71',
    track: 'ia',
    titleFr: 'Ta première IA en Python',
    titleEn: 'Your first AI in Python',
    descFr: 'Pour aller plus loin : un petit modèle qui apprend à prédire à partir de données.',
    descEn: 'To go further: a small model that learns to predict from data.',
  },
];

const f = (name: string): React.CSSProperties => ({ fill: `var(--${name})` });
const s = (name: string): React.CSSProperties => ({ stroke: `var(--${name})`, fill: 'none' });

/** Petite illustration abstraite du projet (couleurs du thème, donc claire et sombre). */
export const ProjectArt: React.FC<{ kind: ProjectKind }> = ({ kind }) => {
  return (
    <svg viewBox="0 0 240 140" role="presentation" focusable="false">
      {kind === 'chat' && (
        <g>
          <rect x="58" y="14" width="124" height="112" rx="12" style={{ ...f('color-bg-card'), stroke: 'var(--color-border)' }} strokeWidth="1.5" />
          <rect x="70" y="28" width="66" height="24" rx="8" style={f('color-bg-card-subtle')} />
          <rect x="78" y="35" width="48" height="4" rx="2" style={f('color-text-subtle')} />
          <rect x="78" y="42" width="32" height="4" rx="2" style={f('color-text-subtle')} />
          <rect x="96" y="60" width="74" height="32" rx="8" style={f('color-accent-vert')} />
          <rect x="104" y="68" width="56" height="4" rx="2" fill="#fff" opacity="0.9" />
          <rect x="104" y="75" width="46" height="4" rx="2" fill="#fff" opacity="0.9" />
          <rect x="104" y="82" width="28" height="4" rx="2" fill="#fff" opacity="0.9" />
          <rect x="70" y="102" width="100" height="13" rx="6.5" style={f('color-bg-card-subtle')} />
          <path d="M194 26l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" style={f('color-accent-yellow')} />
        </g>
      )}
      {kind === 'cv' && (
        <g>
          <rect x="72" y="12" width="96" height="116" rx="8" style={{ ...f('color-bg-card'), stroke: 'var(--color-border)' }} strokeWidth="1.5" />
          <circle cx="92" cy="34" r="10" style={f('color-accent-blue')} />
          <rect x="108" y="27" width="48" height="6" rx="3" style={f('color-text-subtle')} />
          <rect x="108" y="37" width="32" height="5" rx="2.5" style={f('color-border')} />
          <rect x="82" y="56" width="30" height="5" rx="2.5" style={f('color-accent-vert')} />
          <rect x="82" y="66" width="76" height="4" rx="2" style={f('color-border')} />
          <rect x="82" y="74" width="66" height="4" rx="2" style={f('color-border')} />
          <rect x="82" y="88" width="30" height="5" rx="2.5" style={f('color-accent-vert')} />
          <rect x="82" y="98" width="76" height="4" rx="2" style={f('color-border')} />
          <rect x="82" y="106" width="54" height="4" rx="2" style={f('color-border')} />
          <path d="M184 72l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" style={f('color-accent-yellow')} />
        </g>
      )}
      {kind === 'poster' && (
        <g>
          <rect x="74" y="12" width="92" height="116" rx="8" style={f('color-accent-blue')} />
          <circle cx="146" cy="38" r="26" style={f('color-accent-yellow')} />
          <rect x="84" y="66" width="60" height="11" rx="3" fill="#fff" />
          <rect x="84" y="82" width="40" height="11" rx="3" fill="#fff" />
          <rect x="84" y="104" width="46" height="14" rx="7" style={f('color-accent-vert')} />
          <rect x="66" y="4" width="8" height="8" rx="1.5" style={{ ...f('color-bg-card'), stroke: 'var(--color-text-subtle)' }} />
          <rect x="166" y="4" width="8" height="8" rx="1.5" style={{ ...f('color-bg-card'), stroke: 'var(--color-text-subtle)' }} />
          <rect x="66" y="128" width="8" height="8" rx="1.5" style={{ ...f('color-bg-card'), stroke: 'var(--color-text-subtle)' }} />
          <rect x="166" y="128" width="8" height="8" rx="1.5" style={{ ...f('color-bg-card'), stroke: 'var(--color-text-subtle)' }} />
        </g>
      )}
      {kind === 'model' && (
        <g>
          <rect x="30" y="16" width="180" height="108" rx="10" style={{ ...f('color-bg-card'), stroke: 'var(--color-border)' }} strokeWidth="1.5" />
          <path d="M50 28v80h142" style={s('color-border')} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M58 98L184 36" style={s('color-accent-vert')} strokeWidth="3" strokeLinecap="round" />
          <circle cx="70" cy="86" r="4.5" style={f('color-accent-blue')} />
          <circle cx="90" cy="90" r="4.5" style={f('color-accent-blue')} />
          <circle cx="104" cy="70" r="4.5" style={f('color-accent-blue')} />
          <circle cx="124" cy="72" r="4.5" style={f('color-accent-blue')} />
          <circle cx="140" cy="52" r="4.5" style={f('color-accent-blue')} />
          <circle cx="158" cy="56" r="4.5" style={f('color-accent-blue')} />
          <circle cx="176" cy="40" r="7" style={f('color-accent-yellow')} />
        </g>
      )}
    </svg>
  );
};
