import React from 'react';
import type { CourseTrack } from '../../types/database';

/**
 * Projets présentés sur la page d'accueil (« Ce que tu vas construire »).
 * Ce sont des projets PROPOSÉS par les cours, pas des travaux d'élèves :
 * chaque entrée correspond à un vrai cours / projet final du catalogue.
 * Les illustrations sont de petits SVG (quelques centaines d'octets) : zéro image à télécharger.
 */
export type ProjectKind = 'web' | 'python' | 'scratch' | 'sheet';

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
    id: 'web',
    courseId: 'course-web-03',
    track: 'coder',
    titleFr: 'Ta première page web',
    titleEn: 'Your first web page',
    descFr: 'Écris du HTML et du CSS, vois ta page prendre forme à chaque ligne.',
    descEn: 'Write HTML and CSS and watch your page take shape line by line.',
  },
  {
    id: 'python',
    courseId: 'course-python-02',
    track: 'coder',
    titleFr: 'Ton premier script Python',
    titleEn: 'Your first Python script',
    descFr: 'Des variables aux fonctions : un petit programme qui répond vraiment.',
    descEn: 'From variables to functions: a small program that actually answers.',
  },
  {
    id: 'scratch',
    courseId: 'course-scratch-01',
    track: 'coder',
    titleFr: 'Un mini-jeu d’arcade',
    titleEn: 'An arcade mini-game',
    descFr: 'Avec Scratch, on apprend à penser comme un programmeur en s’amusant.',
    descEn: 'With Scratch, learn to think like a programmer while having fun.',
  },
  {
    id: 'sheet',
    courseId: 'course-office-05',
    track: 'culture_numerique',
    titleFr: 'Un CV et un tableau de calcul',
    titleEn: 'A CV and a spreadsheet',
    descFr: 'Documents propres, formules automatiques et graphiques clairs.',
    descEn: 'Clean documents, automatic formulas and clear charts.',
  },
];

const f = (name: string): React.CSSProperties => ({ fill: `var(--${name})` });
const s = (name: string): React.CSSProperties => ({ stroke: `var(--${name})`, fill: 'none' });

/** Petite illustration abstraite du projet (couleurs du thème, donc claire et sombre). */
export const ProjectArt: React.FC<{ kind: ProjectKind }> = ({ kind }) => {
  return (
    <svg viewBox="0 0 240 140" role="presentation" focusable="false">
      {kind === 'web' && (
        <g>
          <rect x="30" y="18" width="180" height="104" rx="10" style={{ ...f('color-bg-card'), stroke: 'var(--color-border)' }} strokeWidth="1.5" />
          <path d="M30 40h180" style={s('color-border')} strokeWidth="1.5" />
          <circle cx="44" cy="29" r="3" style={f('color-text-subtle')} />
          <circle cx="55" cy="29" r="3" style={f('color-text-subtle')} />
          <circle cx="66" cy="29" r="3" style={f('color-text-subtle')} />
          <rect x="46" y="54" width="92" height="12" rx="4" style={f('color-accent-blue')} />
          <rect x="46" y="76" width="140" height="6" rx="3" style={f('color-border')} />
          <rect x="46" y="88" width="118" height="6" rx="3" style={f('color-border')} />
          <rect x="46" y="102" width="52" height="12" rx="6" style={f('color-accent-vert')} />
        </g>
      )}
      {kind === 'python' && (
        <g>
          <rect x="30" y="18" width="180" height="104" rx="10" style={{ ...f('color-bg-card'), stroke: 'var(--color-border)' }} strokeWidth="1.5" />
          <rect x="46" y="32" width="40" height="7" rx="3.5" style={f('color-accent-blue')} />
          <rect x="92" y="32" width="64" height="7" rx="3.5" style={f('color-border')} />
          <rect x="58" y="46" width="30" height="7" rx="3.5" style={f('color-accent-yellow')} />
          <rect x="94" y="46" width="84" height="7" rx="3.5" style={f('color-border')} />
          <rect x="58" y="60" width="58" height="7" rx="3.5" style={f('color-accent-vert')} />
          <rect x="122" y="60" width="40" height="7" rx="3.5" style={f('color-border')} />
          <rect x="46" y="74" width="46" height="7" rx="3.5" style={f('color-accent-blue')} />
          <rect x="46" y="94" width="148" height="20" rx="6" style={f('color-bg-card-subtle')} />
          <rect x="54" y="101" width="8" height="6" rx="2" style={f('color-accent-vert')} />
          <rect x="68" y="101" width="70" height="6" rx="3" style={f('color-text-subtle')} />
        </g>
      )}
      {kind === 'scratch' && (
        <g>
          <rect x="22" y="22" width="84" height="96" rx="10" style={{ ...f('color-bg-card'), stroke: 'var(--color-border)' }} strokeWidth="1.5" />
          <rect x="32" y="34" width="64" height="18" rx="6" style={f('color-accent-yellow')} />
          <rect x="40" y="58" width="64" height="18" rx="6" style={f('color-accent-blue')} />
          <rect x="40" y="82" width="52" height="18" rx="6" style={f('color-accent-vert')} />
          <rect x="116" y="22" width="102" height="96" rx="10" style={{ ...f('color-bg-card'), stroke: 'var(--color-border)' }} strokeWidth="1.5" />
          <circle cx="146" cy="88" r="12" style={f('color-accent-yellow')} />
          <rect x="178" y="48" width="22" height="22" rx="5" style={f('color-accent-blue')} />
          <path d="M126 108h82" style={s('color-border')} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {kind === 'sheet' && (
        <g>
          <rect x="28" y="18" width="184" height="104" rx="10" style={{ ...f('color-bg-card'), stroke: 'var(--color-border)' }} strokeWidth="1.5" />
          <rect x="28" y="18" width="184" height="22" rx="10" style={f('color-accent-vert-bg')} />
          <path d="M28 62h184M28 84h184M28 106h184M82 40v82M136 40v82" style={s('color-border')} strokeWidth="1" />
          <rect x="146" y="92" width="10" height="24" rx="2" style={f('color-accent-vert')} />
          <rect x="162" y="78" width="10" height="38" rx="2" style={f('color-accent-blue')} />
          <rect x="178" y="68" width="10" height="48" rx="2" style={f('color-accent-vert')} />
          <rect x="38" y="48" width="30" height="6" rx="3" style={f('color-text-subtle')} />
          <rect x="94" y="48" width="28" height="6" rx="3" style={f('color-text-subtle')} />
          <rect x="38" y="70" width="24" height="6" rx="3" style={f('color-border')} />
          <rect x="94" y="70" width="34" height="6" rx="3" style={f('color-border')} />
          <rect x="38" y="92" width="30" height="6" rx="3" style={f('color-border')} />
        </g>
      )}
    </svg>
  );
};
