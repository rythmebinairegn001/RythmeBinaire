import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { PreferredLanguage } from '../../types/database';
import { getCourseLessonsList } from '../../data/lessonsData';
import './start-here.css';

/**
 * « Commence ici » : guide un nouvel élève vers une première réussite avec l'IA.
 *  1. une leçon courte (la recette d'une bonne demande)
 *  2. son atelier, corrigé par Mansara
 * La carte disparaît quand les deux sont faits, ou si l'élève suit déjà d'autres cours.
 * Pour changer de point de départ : modifier START ci-dessous, rien d'autre.
 */
const START = {
  courseId: 'f317ede2-29ce-5b3b-8979-559cee8643e6', // L'IA au travail
  lessonId: '086ec8f7-f18c-5a25-b1b1-1629979fd757', // La recette d'une bonne demande
  workshopId: '094a2994-b1e2-50e8-81ba-df9782f0ebba', // Atelier : ta première demande complète
};

/** Faut-il montrer la carte ? Exporté pour adapter aussi le texte de bienvenue. */
export function shouldShowStart(completedLessonIds: string[]): boolean {
  const lessons = getCourseLessonsList(START.courseId);
  // Cours absent (dépublié, hors connexion sans copie) : pas de carte
  if (![START.lessonId, START.workshopId].every((id) => lessons.some((l) => l.id === id))) return false;
  if (completedLessonIds.includes(START.workshopId)) return false;
  return completedLessonIds.every((id) => id === START.lessonId);
}

export const StartHere: React.FC<{
  lang: PreferredLanguage;
  completedLessonIds: string[];
  onOpenLesson: (courseId: string, lessonId: string) => void;
}> = ({ lang, completedLessonIds, onOpenLesson }) => {
  if (!shouldShowStart(completedLessonIds)) return null;
  const fr = lang === 'fr';
  const read = completedLessonIds.includes(START.lessonId);
  const steps = [
    {
      id: START.lessonId,
      done: read,
      title: fr ? 'Apprends la recette d’une bonne demande' : 'Learn the recipe of a good request',
      text: fr ? 'Une leçon courte et cinq questions.' : 'A short lesson and five questions.',
    },
    {
      id: START.workshopId,
      done: false,
      title: fr ? 'Écris ta première demande à une IA' : 'Write your first request to an AI',
      text: fr ? 'Mansara la corrige et t’aide à l’améliorer.' : 'Mansara checks it and helps you improve it.',
    },
  ];
  const next = steps.find((s) => !s.done)!;
  return (
    <section className="rb-start" aria-labelledby="start-here-title" data-testid="start-here">
      <div className="rb-start-head">
        <h2 id="start-here-title">{read ? (fr ? 'Il te reste ton premier atelier' : 'Your first workshop is waiting') : fr ? 'Commence ici' : 'Start here'}</h2>
        <p>
          {fr
            ? 'Deux étapes pour savoir parler à une IA. Pas besoin de coder.'
            : 'Two steps to learn how to talk to an AI. No coding needed.'}
        </p>
        <button type="button" id="btn-start-here" onClick={() => onOpenLesson(START.courseId, next.id)}>
          <span>{read ? (fr ? 'Ouvrir mon atelier' : 'Open my workshop') : fr ? 'Commencer la leçon' : 'Start the lesson'}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
      <ol>
        {steps.map((s, i) => (
          <li key={s.id} className={s.done ? 'done' : s === next ? 'next' : ''}>
            <span className="rb-start-num">{s.done ? <Check className="w-4 h-4" aria-label={fr ? 'Fait' : 'Done'} /> : i + 1}</span>
            <button type="button" onClick={() => onOpenLesson(START.courseId, s.id)}>
              <b>{s.title}</b>
              <span>{s.text}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
};
