import { PreferredLanguage } from '../types/database';

/**
 * Mini-atelier de l'accueil (sans compte) : le visiteur écrit une demande pour une IA,
 * et la page vérifie 4 points. Tout se passe dans le navigateur : aucun appel à une IA,
 * aucun envoi de texte, aucun coût. La vraie correction (Mansara) est dans les cours.
 */
export type TryPoint = 'who' | 'what' | 'tone' | 'length';
export const TRY_POINTS: TryPoint[] = ['who', 'what', 'tone', 'length'];
export const TRY_MIN_CHARS = 15;
export const TRY_MAX_CHARS = 600;

/** Minuscules, sans accents, apostrophes simples : « Prête » et « prete » se valent. */
const clean = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").replace(/\s+/g, ' ');

const RULES: Record<PreferredLanguage, Record<TryPoint, RegExp[]>> = {
  fr: {
    who: [/\b(client|cliente|clients|clientes|mariama|dame|madame|mme)\b/],
    // Il faut parler de l'article ET de ce qui se passe
    what: [
      /\b(robes?|commandes?|tenues?|vetements?|habits?|couture)\b/,
      /\b(pret|prete|pretes|finie?|terminee?|disponible|recuper\w*|passer|passe|chercher|venir|livr\w*)\b/,
    ],
    tone: [/\b(poli|polie|poliment|politesse|gentil\w*|chaleureu\w*|respectueu\w*|respect|amica\w*|professionnel\w*|courtois\w*|sympa\w*|joyeu\w*|formel\w*|doux|douce|un ton|le ton)\b/],
    length: [/\b(courts?|courte|courtes|brefs?|breve|lignes?|phrases?|mots?|caracteres?|pas (trop )?long|maximum|max)\b/],
  },
  en: {
    who: [/\b(customers?|clients?|mariama|lady|madam|mrs|ms)\b/],
    what: [
      /\b(dress|dresses|order|outfit|clothes|garment)\b/,
      /\b(ready|finished|done|complete|completed|available|pick\w*|collect\w*|come|deliver\w*)\b/,
    ],
    tone: [/\b(polite\w*|kind\w*|warm\w*|respectful\w*|friendly|professional\w*|courteous\w*|nice|cheerful|formal|tone)\b/],
    length: [/\b(short|brief|lines?|sentences?|words?|characters?|not (too )?long|maximum|max)\b/],
  },
};

export function checkTryPrompt(lang: PreferredLanguage, text: string): Record<TryPoint, boolean> {
  const t = clean(text);
  const r = RULES[lang];
  return {
    who: r.who.every((x) => x.test(t)),
    what: r.what.every((x) => x.test(t)),
    tone: r.tone.every((x) => x.test(t)),
    length: r.length.every((x) => x.test(t)),
  };
}

interface TryTexts {
  title: string;
  subtitle: string;
  situationLabel: string;
  situation: string;
  inputLabel: string;
  placeholder: string;
  starter: string;
  starterCta: string;
  check: string;
  tooShort: string;
  points: Record<TryPoint, string>;
  hints: Record<TryPoint, string>;
  hintTitle: string;
  waiting: string;
  waitingText: string;
  showExample: string;
  exampleLabel: string;
  example: string;
  useExample: string;
  doneTitle: string;
  doneText: string;
  answerLabel: string;
  answer: string;
  signup: string;
  retry: string;
  note: string;
}

export const TRY_TEXTS: Record<PreferredLanguage, TryTexts> = {
  fr: {
    title: 'Essaie maintenant, sans compte',
    subtitle: 'Une bonne réponse de l’IA commence par une bonne demande. Écris la tienne.',
    situationLabel: 'La situation',
    situation: 'Tu fais de la couture. La robe de ta cliente Mariama est prête. Tu veux que l’IA écrive le message WhatsApp pour la prévenir.',
    inputLabel: 'Ta demande à l’IA',
    placeholder: 'Écris ici ce que tu dirais à l’IA…',
    starter: 'Écris un message WhatsApp pour ',
    starterCta: 'Aide-moi à commencer',
    check: 'Vérifier ma demande',
    tooShort: 'Écris au moins une phrase complète.',
    points: {
      who: 'À qui est le message',
      what: 'Ce qu’il faut annoncer',
      tone: 'Le ton',
      length: 'La longueur',
    },
    hints: {
      who: 'L’IA ne sait pas à qui elle écrit. Dis-lui qui va lire le message.',
      what: 'Dis à l’IA de quoi il s’agit, et ce que la personne doit savoir ou faire.',
      tone: 'Comment veux-tu parler à cette personne ? Précise le ton.',
      length: 'Sans limite, l’IA écrit souvent trop. Dis-lui la taille que tu veux.',
    },
    hintTitle: 'Il manque un point',
    waiting: 'Quatre points à trouver',
    waitingText: 'Une demande claire répond à quatre questions. Écris la tienne, puis vérifie-la.',
    showExample: 'Voir un exemple',
    exampleLabel: 'Exemple de bonne demande',
    example: 'Écris un message WhatsApp poli à ma cliente Mariama. Sa robe est prête, elle peut passer la chercher avant 18 h. Trois lignes maximum.',
    useExample: 'Utiliser cet exemple',
    doneTitle: 'Ta demande est complète !',
    doneText: 'Avec une demande comme celle-là, une IA peut répondre :',
    answerLabel: 'Exemple de réponse',
    answer: 'Bonjour Mariama, j’espère que tu vas bien. Ta robe est prête ! Tu peux passer la chercher à la boutique. Merci pour ta confiance.',
    signup: 'Continuer gratuitement',
    retry: 'Recommencer',
    note: 'Ici, la vérification est simple et automatique. Ton texte n’est pas envoyé. Dans les ateliers des cours, Mansara lit ta demande et te guide.',
  },
  en: {
    title: 'Try it now, no account needed',
    subtitle: 'A good AI answer starts with a good request. Write yours.',
    situationLabel: 'The situation',
    situation: 'You make clothes. Your customer Mariama’s dress is ready. You want AI to write the WhatsApp message to let her know.',
    inputLabel: 'Your request to the AI',
    placeholder: 'Write here what you would tell the AI…',
    starter: 'Write a WhatsApp message to ',
    starterCta: 'Help me start',
    check: 'Check my request',
    tooShort: 'Write at least one full sentence.',
    points: {
      who: 'Who the message is for',
      what: 'What to announce',
      tone: 'The tone',
      length: 'The length',
    },
    hints: {
      who: 'The AI does not know who it is writing to. Say who will read the message.',
      what: 'Tell the AI what this is about, and what the person should know or do.',
      tone: 'How do you want to speak to this person? Say which tone.',
      length: 'With no limit, AI often writes too much. Say how long it should be.',
    },
    hintTitle: 'One point is missing',
    waiting: 'Four points to find',
    waitingText: 'A clear request answers four questions. Write yours, then check it.',
    showExample: 'See an example',
    exampleLabel: 'Example of a good request',
    example: 'Write a polite WhatsApp message to my customer Mariama. Her dress is ready, she can pick it up before 6 pm. Three lines maximum.',
    useExample: 'Use this example',
    doneTitle: 'Your request is complete!',
    doneText: 'With a request like this one, an AI could answer:',
    answerLabel: 'Example answer',
    answer: 'Hello Mariama, I hope you are well. Your dress is ready! You can pick it up at the shop. Thank you for your trust.',
    signup: 'Continue for free',
    retry: 'Start again',
    note: 'Here, the check is simple and automatic. Your text is not sent anywhere. In the course workshops, Mansara reads your request and guides you.',
  },
};
