import { CourseTrack, PreferredLanguage } from '../types/database';

/**
 * Réponses de Mansara aux visiteurs sans compte.
 * Elles sont écrites à l'avance et trouvées par mots-clés, dans le navigateur : aucun appel à une IA,
 * donc aucun coût et aucun abus possible. La vraie discussion avec l'IA demande un compte (quotas, règles enfants).
 * À tenir à jour quand une règle change (gratuité, âge, certificats…).
 */
export interface FaqAction {
  label: string;
  view: string;
  filter?: CourseTrack;
}
export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  /** Débuts de mots, sans accents. Une expression avec espace compte double. */
  keys: string[];
  action?: FaqAction;
}

const FR: FaqItem[] = [
  { id: 'start', question: 'Par où commencer ?', keys: ['commencer', 'debuter', 'debutant', 'par ou', 'quel cours', 'premier cours', 'conseil'],
    answer: 'Commence par « Comprendre et Utiliser l’Intelligence Artificielle », puis « L’IA au travail ». Pas besoin de savoir coder.',
    action: { label: 'Voir les cours d’IA', view: 'catalog', filter: 'ia' } },
  { id: 'price', question: 'C’est gratuit ?', keys: ['gratuit', 'prix', 'payer', 'payant', 'tarif', 'cout', 'combien', 'argent', 'abonnement', 'orange money'],
    answer: 'Oui. Pendant la phase pilote, tous les cours publiés sont gratuits. Les prix prévus pour la suite sont sur la page Tarifs.',
    action: { label: 'Voir les tarifs', view: 'pricing' } },
  { id: 'signup', question: 'Comment m’inscrire ?', keys: ['inscri', 'compte', 'sans e-mail', 'sans email', 'numero', 'telephone'],
    answer: 'Tu peux t’inscrire avec ton e-mail ou avec ton numéro de téléphone. Aucun paiement n’est demandé.',
    action: { label: 'Créer mon compte', view: 'register' } },
  { id: 'network', question: 'Ça marche avec une petite connexion ?', keys: ['connexion', 'internet', 'hors ligne', 'hors connexion', 'reseau', 'megas', 'data', 'forfait'],
    answer: 'Oui. Les leçons sont surtout du texte, donc légères. Avec un compte, tu peux aussi garder des cours pour les lire hors connexion.',
    action: { label: 'Voir les cours', view: 'catalog' } },
  { id: 'child', question: 'Et pour mon enfant ?', keys: ['enfant', 'fils', 'fille', 'parent', 'age', 'ans', 'bebe'],
    answer: 'Il y a des cours pour enfants : premiers sites web et jeux en Python. Pour un enfant de moins de 12 ans, c’est l’adulte qui crée son compte et qui suit ses progrès.',
    action: { label: 'Créer mon compte parent', view: 'register' } },
  { id: 'certificate', question: 'Y a-t-il un certificat ?', keys: ['certificat', 'diplome', 'attestation'],
    answer: 'Oui. Tu l’obtiens quand tu as terminé le cours et réussi ses quiz en ligne. Chaque certificat a un code que l’on peut vérifier sur le site.',
    action: { label: 'Voir les cours', view: 'catalog' } },
  { id: 'school', question: 'Je suis une école ou un professeur', keys: ['ecole', 'professeur', 'enseignant', 'etablissement', 'universite', 'classe'],
    answer: 'Il existe une offre pour les établissements, avec le suivi des élèves par classe. Les détails sont sur la page Tarifs.',
    action: { label: 'Voir l’offre écoles', view: 'pricing' } },
  { id: 'who', question: 'Qui es-tu ?', keys: ['qui es tu', 'qui es-tu', 'mansara', 'robot', 'ton nom'],
    answer: 'Je suis Mansara, l’assistante IA de RythmeBinaireGn. Avec un compte, je t’explique tes cours et je te donne des indices quand tu bloques.' },
];

const EN: FaqItem[] = [
  { id: 'start', question: 'Where do I start?', keys: ['start', 'begin', 'which course', 'first course', 'advice'],
    answer: 'Start with “Understanding & Leveraging Artificial Intelligence”, then “AI at work”. No coding needed.',
    action: { label: 'See the AI courses', view: 'catalog', filter: 'ia' } },
  { id: 'price', question: 'Is it free?', keys: ['free', 'price', 'pay', 'cost', 'how much', 'money', 'subscription'],
    answer: 'Yes. During the pilot phase, every published course is free. The prices planned for later are on the Pricing page.',
    action: { label: 'See pricing', view: 'pricing' } },
  { id: 'signup', question: 'How do I sign up?', keys: ['sign up', 'signup', 'register', 'account', 'without email', 'phone', 'number'],
    answer: 'You can sign up with your email or with your phone number. No payment is asked.',
    action: { label: 'Create my account', view: 'register' } },
  { id: 'network', question: 'Does it work on a slow connection?', keys: ['connection', 'internet', 'offline', 'network', 'data', 'slow'],
    answer: 'Yes. Lessons are mostly text, so they are light. With an account, you can also keep courses to read offline.',
    action: { label: 'See the courses', view: 'catalog' } },
  { id: 'child', question: 'What about my child?', keys: ['child', 'kid', 'son', 'daughter', 'parent', 'age', 'years old'],
    answer: 'There are courses for kids: first websites and games in Python. For a child under 12, the adult creates the account and follows the progress.',
    action: { label: 'Create my parent account', view: 'register' } },
  { id: 'certificate', question: 'Is there a certificate?', keys: ['certificate', 'diploma', 'certification'],
    answer: 'Yes. You get it when you have finished the course and passed its quizzes online. Each certificate has a code that anyone can check on the site.',
    action: { label: 'See the courses', view: 'catalog' } },
  { id: 'school', question: 'I am a school or a teacher', keys: ['school', 'teacher', 'university', 'classroom', 'institution'],
    answer: 'There is an offer for schools, with student tracking by class. The details are on the Pricing page.',
    action: { label: 'See the school offer', view: 'pricing' } },
  { id: 'who', question: 'Who are you?', keys: ['who are you', 'mansara', 'robot', 'your name'],
    answer: 'I am Mansara, the AI assistant of RythmeBinaireGn. With an account, I explain your courses and give you hints when you are stuck.' },
];

export const FAQ: Record<PreferredLanguage, FaqItem[]> = { fr: FR, en: EN };

const clean = (s: string) =>
  ' ' + s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").replace(/[^a-z0-9'-]+/g, ' ').replace(/\b[a-z]'/g, ' ').replace(/\s+/g, ' ').trim() + ' ';

const SHORT = 4; // un mot-clé court doit correspondre au mot entier (« age » ne doit pas trouver « agence »)

/** Trouve la meilleure réponse, ou null si la question ne parle pas du site. */
export function findFaq(lang: PreferredLanguage, question: string): FaqItem | null {
  const q = clean(question);
  let best: FaqItem | null = null;
  let score = 0;
  for (const item of FAQ[lang]) {
    let s = 0;
    for (const k of item.keys) {
      if (k.includes(' ')) { if (q.includes(' ' + k)) s += 2; }
      else if (k.length <= SHORT ? q.includes(` ${k} `) || q.includes(` ${k}s `) : q.includes(' ' + k)) s += 1;
    }
    if (s > score) { score = s; best = item; }
  }
  return best;
}
