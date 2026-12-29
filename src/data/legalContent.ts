import { CONTACT, LEGAL_UPDATED, PRICING, gnf } from './pricing';

export interface LegalSection {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}
export interface LegalDoc {
  title: string;
  intro: string;
  sections: LegalSection[];
}
type Lang = 'fr' | 'en';
type Kind = 'terms' | 'privacy' | 'legal' | 'refund';

const contactFr = `Écris-nous à ${CONTACT.email} ou par WhatsApp au ${CONTACT.phone}.`;
const contactEn = `Write to us at ${CONTACT.email} or on WhatsApp at ${CONTACT.phone}.`;

const DOCS: Record<Kind, Record<Lang, LegalDoc>> = {
  terms: {
    fr: {
      title: "Conditions d'utilisation",
      intro: `RythmeBinaireGn est une plateforme pour apprendre la technologie à son rythme. En créant un compte ou en utilisant le site, tu acceptes ces conditions. Dernière mise à jour : ${LEGAL_UPDATED.fr}.`,
      sections: [
        {
          title: 'Qui peut créer un compte',
          bullets: [
            "Toute personne de 12 ans ou plus peut créer son propre compte.",
            "Un enfant de moins de 12 ans ne crée pas de compte seul : un adulte responsable crée d'abord son propre compte, puis ajoute l'enfant depuis l'espace « Famille ». L'adulte reste responsable du compte de l'enfant.",
            "À l'inscription, tu déclares avoir 12 ans ou plus. Si nous constatons ou soupçonnons qu'un compte ordinaire appartient à un enfant de moins de 12 ans, nous pouvons le bloquer et demander à un adulte responsable de créer un compte supervisé.",
            "Tu donnes des informations exactes et tu gardes ton mot de passe pour toi. Un compte est personnel : ne le partage pas.",
          ],
        },
        {
          title: 'Accès gratuit et accès payant',
          paragraphs: [
            "Certaines leçons sont en accès libre (« Découverte »). L'accès complet à tous les cours peut être payant ou offert par RythmeBinaireGn.",
            `Tarifs indicatifs : ${gnf(PRICING.individualPerMonth)} par mois pour un apprenant individuel ; ${gnf(PRICING.schoolPerStudentPerMonth)} par élève et par mois pour une école, à partir de ${PRICING.schoolMinStudents} élèves, facturé à l'école. Les tarifs en vigueur sont ceux affichés sur la page Tarifs, où chaque pays a son prix fixe dans sa monnaie.`,
            "Le paiement se fait pour l'instant par Mobile Money (Orange Money). Ton accès est activé par notre équipe après confirmation du paiement, pour la période payée. Il n'y a pas de renouvellement automatique : à la fin de la période, l'accès complet s'arrête tant qu'un nouveau paiement n'est pas fait.",
            "Si ton accès n'est pas activé après un paiement confirmé, contacte-nous : nous corrigeons la situation ou nous te remboursons. Les détails sont dans la politique de remboursement.",
          ],
        },
        {
          title: 'Utiliser la plateforme correctement',
          bullets: [
            "Utilise les cours pour apprendre. Ne copie pas, ne revends pas et ne republie pas nos contenus sans notre accord écrit.",
            "N'essaie pas de contourner l'accès payant, de perturber le site, d'accéder aux données d'autres personnes ou d'exécuter du code destiné à nuire.",
            "Sois respectueux. Nous pouvons suspendre ou supprimer un compte qui ne respecte pas ces règles.",
            "L'entraide est ouverte aux personnes de 12 ans ou plus (pas aux comptes enfants supervisés). Écris du texte seulement : pas de liens, d'e-mails ni de numéros de téléphone. Les autres membres peuvent signaler un message ; nous pouvons le masquer ou le supprimer et empêcher son auteur d'écrire.",
            "« Projets des élèves » : tu peux publier ton travail (titre, description, image, lien). La page est visible par tout le monde. Publie seulement ce que tu as créé ou ce que tu as le droit d'utiliser, et demande l'accord des personnes reconnaissables sur une image. Ton projet est publié tout de suite, sans contrôle préalable. Les autres membres peuvent le signaler ; nous pouvons le retirer et empêcher son auteur d'écrire. Les comptes enfants supervisés ne publient pas.",
          ],
        },
        {
          title: 'Ton code et nos contenus',
          paragraphs: [
            "Les cours, exercices et textes appartiennent à RythmeBinaireGn. Le code que tu écris dans les exercices est à toi.",
          ],
        },
        {
          title: 'Le tuteur IA',
          paragraphs: [
            "Le tuteur IA te guide avec des indices progressifs. Il peut se tromper : relis toujours ses indices avec ton esprit critique et vérifie avec les consignes de l'exercice. Il est limité dans le nombre d'indices par exercice et par jour. Pour un enfant, il n'est disponible que si l'adulte responsable l'a activé.",
          ],
        },
        {
          title: 'Disponibilité et responsabilité',
          paragraphs: [
            "Nous faisons de notre mieux pour que le site soit disponible, mais nous ne garantissons pas un service sans interruption, surtout en cas de connexion instable. Nous ne sommes pas responsables des pertes indirectes liées à l'utilisation du site.",
            "Nous pouvons modifier ces conditions, les tarifs ou les cours. Les changements importants sont annoncés sur le site.",
          ],
        },
        { title: 'Contact', paragraphs: [contactFr] },
      ],
    },
    en: {
      title: 'Terms of use',
      intro: `RythmeBinaireGn is a platform for learning technology at your own pace. By creating an account or using the site you accept these terms. Last updated: ${LEGAL_UPDATED.en}.`,
      sections: [
        {
          title: 'Who can create an account',
          bullets: [
            'Anyone aged 12 or older can create their own account.',
            'A child under 12 does not create an account alone: a responsible adult first creates their own account, then adds the child from the "Family" space. The adult remains responsible for the child\'s account.',
            'At sign-up you declare that you are 12 or older. If we find or suspect that a regular account belongs to a child under 12, we may block it and ask a responsible adult to create a supervised account.',
            'You provide accurate information and keep your password private. An account is personal: do not share it.',
          ],
        },
        {
          title: 'Free and paid access',
          paragraphs: [
            'Some lessons are freely accessible ("Discovery"). Full access to all courses may be paid, or granted free of charge by RythmeBinaireGn.',
            `Indicative prices: ${gnf(PRICING.individualPerMonth)} per month for an individual learner; ${gnf(PRICING.schoolPerStudentPerMonth)} per student per month for a school, from ${PRICING.schoolMinStudents} students, invoiced to the school. The prices in force are those shown on the Pricing page, where each country has a fixed price in its own currency.`,
            'Payment is currently made by Mobile Money (Orange Money). Our team activates your access after confirming the payment, for the paid period. There is no automatic renewal: at the end of the period, full access stops until a new payment is made.',
            'If your access is not activated after a confirmed payment, contact us: we will fix it or refund you. Details are in the refund policy.',
          ],
        },
        {
          title: 'Using the platform properly',
          bullets: [
            'Use the courses to learn. Do not copy, resell or republish our content without our written permission.',
            'Do not try to bypass paid access, disrupt the site, access other people\'s data or run code meant to cause harm.',
            'Be respectful. We may suspend or delete an account that breaks these rules.',
            'Community help is open to accounts of people aged 12 or older (not to supervised child accounts). Write text only: no links, e-mails or phone numbers. Other members can report a message, and we may hide or delete it and stop an author from writing.',
            '“Student projects”: you can publish your work (title, description, image, link). The page is visible to everyone. Only publish what you created or have the right to use, and ask anyone recognisable in an image for permission. Your project is published immediately, without prior review. Other members can report it; we may remove it and stop its author from writing. Supervised child accounts cannot publish.',
          ],
        },
        {
          title: 'Your code and our content',
          paragraphs: ['Courses, exercises and texts belong to RythmeBinaireGn. The code you write in exercises is yours.'],
        },
        {
          title: 'The AI tutor',
          paragraphs: [
            'The AI tutor guides you with progressive hints. It can be wrong: always read its hints critically and check them against the exercise instructions. The number of hints is limited per exercise and per day. For a child, it is only available if the responsible adult has turned it on.',
          ],
        },
        {
          title: 'Availability and liability',
          paragraphs: [
            'We do our best to keep the site available but do not guarantee uninterrupted service, especially with an unstable connection. We are not liable for indirect losses related to using the site.',
            'We may change these terms, the prices or the courses. Important changes are announced on the site.',
          ],
        },
        { title: 'Contact', paragraphs: [contactEn] },
      ],
    },
  },
  privacy: {
    fr: {
      title: 'Politique de confidentialité',
      intro: `Nous collectons le minimum de données nécessaires pour te faire apprendre. Nous ne vendons pas tes données et il n'y a pas de publicité. Dernière mise à jour : ${LEGAL_UPDATED.fr}.`,
      sections: [
        {
          title: 'Qui est responsable',
          paragraphs: [`RythmeBinaireGn est édité par Amadou Oury Baldé, à Conakry (Guinée), responsable du traitement de tes données. ${contactFr}`],
        },
        {
          title: 'Les données que nous gardons',
          bullets: [
            'Ton compte : adresse e-mail, nom (ou prénom), langue préférée, mot de passe (protégé par notre service d\'authentification, nous ne le voyons pas).',
            'Ton apprentissage : cours suivis, leçons terminées, code que tu soumets dans les exercices, résultats des tests et indices demandés.',
            "Si tu publies un projet : le titre, la description, l'image et le lien sont publics, avec ton prénom et l'initiale de ton nom. Tes commentaires aussi. Tu peux supprimer ton projet et tes commentaires à tout moment.",
            'Pour un enfant de moins de 12 ans : seulement un prénom, un identifiant de connexion et un mot de passe choisis par l\'adulte. Nous ne demandons ni âge, ni e-mail, ni téléphone pour l\'enfant.',
            'Pour les paiements : nous notons qu\'un paiement a été reçu (montant, période, référence). Nous ne conservons aucun numéro de carte ; le paiement se fait via Mobile Money.',
            "Statistiques de visite anonymes : nous comptons les pages vues et quelques actions (inscription, connexion, début et fin d'un cours) avec un numéro aléatoire stocké dans ton navigateur. Ce numéro n'est lié ni à ton nom, ni à ton e-mail, ni à ton compte, et nous n'utilisons pas ton adresse IP. Tu peux les refuser avec le bouton « Refuser les statistiques » en bas de cette page, ou avec le réglage « Ne pas me suivre » (Do Not Track) de ton navigateur.",
          ],
        },
        {
          title: 'Pourquoi',
          paragraphs: ['Pour faire fonctionner ton compte, enregistrer ta progression, corriger tes exercices, activer ton accès payant et améliorer les cours.'],
        },
        {
          title: 'Avec qui nous les partageons',
          bullets: [
            'Nos prestataires techniques : Supabase (base de données et connexion) et Vercel (hébergement du site). Ils traitent les données uniquement pour faire fonctionner le service. Ces prestataires peuvent stocker les données hors de Guinée (Europe, États-Unis).',
            "Les bibliothèques de l'éditeur de code : pour exécuter ton code dans le navigateur (Python, SQL), ton navigateur télécharge des outils publics depuis le réseau jsDelivr. Comme pour tout téléchargement sur internet, jsDelivr voit alors ton adresse IP. Nous n'y envoyons ni ton code ni tes données.",
            "Le tuteur IA : quand tu demandes un indice, ton code, la consigne de l'exercice et la dernière sortie de ton programme sont envoyés à un service d'intelligence artificielle tiers (Google Gemini ou Groq, selon la disponibilité) pour produire l'indice. Ton nom et ton e-mail ne sont pas envoyés.",
            "Mansara AI (l'assistant de discussion) : les questions que tu lui poses, ses réponses et le contexte de la page où tu te trouves sont envoyés au même type de service d'IA tiers, et enregistrés avec ton compte pour que l'assistant garde le fil de la conversation. Seule l'administration peut les lire. Ne lui donne jamais de mot de passe ni d'information personnelle sensible.",
            'Pour un enfant, l\'adulte responsable peut voir sa progression, le suspendre ou supprimer son compte.',
            "Nous ne communiquons tes données à personne d'autre, sauf si la loi l'exige.",
          ],
        },
        {
          title: 'Stockage dans ton navigateur',
          paragraphs: ['Nous utilisons le stockage de ton navigateur uniquement pour ce qui est nécessaire : garder ta session ouverte, ta langue et ton thème (clair/sombre), ton brouillon de code et ta progression hors connexion. Pas de cookie publicitaire, pas de pistage publicitaire. Les polices de caractères sont hébergées sur notre propre site : aucune police n\'est téléchargée chez Google.'],
        },
        {
          title: 'Combien de temps',
          paragraphs: [
            'Tant que ton compte existe. Si ton compte est supprimé (sur ta demande, ou par l\'adulte pour un enfant), ta progression et tes données associées sont supprimées.',
            'Les statistiques de visite anonymes sont gardées au maximum 13 mois. Les conversations avec Mansara AI sont gardées au maximum 12 mois, sauf si tu les supprimes avant en nous le demandant.',
          ],
        },
        {
          title: 'Tes droits',
          paragraphs: ["Tu peux demander à voir, corriger ou supprimer tes données à tout moment. Pour un enfant, c'est l'adulte responsable qui fait la demande. Nous répondons dans un délai raisonnable (en général sous 30 jours). " + contactFr],
        },
        {
          title: 'Sécurité',
          paragraphs: ['Les connexions sont chiffrées, les accès aux données sont limités par des règles strictes (chaque élève ne voit que ses propres données) et seul l\'administrateur peut gérer les accès. Aucun système n\'est parfait : si tu penses qu\'un compte est compromis, préviens-nous tout de suite.'],
        },
      ],
    },
    en: {
      title: 'Privacy policy',
      intro: `We collect the minimum data needed for you to learn. We do not sell your data and there is no advertising. Last updated: ${LEGAL_UPDATED.en}.`,
      sections: [
        {
          title: 'Who is responsible',
          paragraphs: [`RythmeBinaireGn is published by Amadou Oury Baldé, in Conakry (Guinea), who is responsible for processing your data. ${contactEn}`],
        },
        {
          title: 'The data we keep',
          bullets: [
            'Your account: email address, name (or first name), preferred language, password (protected by our authentication service; we cannot see it).',
            'Your learning: courses followed, completed lessons, code you submit in exercises, test results and hints requested.',
            'If you publish a project: the title, description, image and link are public, with your first name and last initial. So are your comments. You can delete your project and comments at any time.',
            'For a child under 12: only a first name, a login username and a password chosen by the adult. We do not ask for age, email or phone number for the child.',
            'For payments: we record that a payment was received (amount, period, reference). We keep no card numbers; payment is made through Mobile Money.',
            'Anonymous visit statistics: we count page views and a few actions (sign-up, login, starting and finishing a course) using a random number stored in your browser. This number is not linked to your name, e-mail or account, and we do not use your IP address. You can decline them with the "Decline statistics" button at the bottom of this page, or with your browser\'s "Do Not Track" setting.',
          ],
        },
        {
          title: 'Why',
          paragraphs: ['To run your account, save your progress, check your exercises, activate your paid access and improve the courses.'],
        },
        {
          title: 'Who we share it with',
          bullets: [
            'Our technical providers: Supabase (database and sign-in) and Vercel (site hosting). They process data only to run the service. They may store data outside Guinea (Europe, United States).',
            'Code editor libraries: to run your code in the browser (Python, SQL), your browser downloads public tools from the jsDelivr network. As with any download on the internet, jsDelivr then sees your IP address. We send it neither your code nor your data.',
            'The AI tutor: when you ask for a hint, your code, the exercise instructions and the last output of your program are sent to a third-party artificial intelligence service (Google Gemini or Groq, depending on availability) to produce the hint. Your name and email are not sent.',
            'Mansara AI (the chat assistant): the questions you ask, its answers and the context of the page you are on are sent to the same kind of third-party AI service, and saved with your account so the assistant can follow the conversation. Only the administration can read them. Never give it a password or sensitive personal information.',
            'For a child, the responsible adult can see their progress, suspend them or delete their account.',
            'We share your data with no one else, unless the law requires it.',
          ],
        },
        {
          title: 'Storage in your browser',
          paragraphs: ['We use your browser storage only for what is necessary: keeping you signed in, your language, your theme (light/dark), your code draft and your offline progress. No advertising cookies, no advertising tracking. Fonts are hosted on our own site: no font is downloaded from Google.'],
        },
        {
          title: 'How long',
          paragraphs: [
            'As long as your account exists. If your account is deleted (at your request, or by the adult for a child), your progress and related data are deleted.',
            'Anonymous visit statistics are kept for 13 months at most. Conversations with Mansara AI are kept for 12 months at most, unless you ask us to delete them sooner.',
          ],
        },
        {
          title: 'Your rights',
          paragraphs: ['You may ask to see, correct or delete your data at any time. For a child, the responsible adult makes the request. We reply within a reasonable time (usually within 30 days). ' + contactEn],
        },
        {
          title: 'Security',
          paragraphs: ['Connections are encrypted, access to data is limited by strict rules (each student only sees their own data) and only the administrator can manage access. No system is perfect: if you think an account is compromised, tell us right away.'],
        },
      ],
    },
  },
  legal: {
    fr: {
      title: 'Mentions légales',
      intro: `Informations sur l'éditeur et l'hébergement du site RythmeBinaireGn. Dernière mise à jour : ${LEGAL_UPDATED.fr}.`,
      sections: [
        {
          title: 'Éditeur du site',
          paragraphs: [
            `RythmeBinaireGn est édité à titre personnel par Amadou Oury Baldé, fondateur du projet, domicilié à Conakry (Guinée). Directeur de la publication : Amadou Oury Baldé.`,
            contactFr,
          ],
        },
        {
          title: 'Hébergement',
          bullets: [
            'Site web : Vercel Inc. (États-Unis) — vercel.com.',
            'Base de données et connexion : Supabase (États-Unis / Singapour) — supabase.com.',
            "Les adresses complètes de ces sociétés figurent sur leurs sites officiels.",
          ],
        },
        {
          title: 'Propriété intellectuelle',
          paragraphs: [
            "Les cours, exercices, textes, logos et le code du site appartiennent à RythmeBinaireGn, sauf mention contraire. Toute reproduction ou revente sans accord écrit est interdite. Le code que tu écris toi-même dans les exercices reste le tien.",
          ],
        },
        {
          title: 'Données personnelles',
          paragraphs: ["Tout est expliqué dans la politique de confidentialité. Pour exercer tes droits, utilise le contact ci-dessus."],
        },
        {
          title: 'Signaler un contenu',
          paragraphs: ["Si tu penses qu'un contenu du site est illicite ou porte atteinte à tes droits, écris-nous en précisant la page concernée : nous l'examinons rapidement."],
        },
      ],
    },
    en: {
      title: 'Legal notice',
      intro: `Information about the publisher and hosting of the RythmeBinaireGn site. Last updated: ${LEGAL_UPDATED.en}.`,
      sections: [
        {
          title: 'Site publisher',
          paragraphs: [
            'RythmeBinaireGn is published in a personal capacity by Amadou Oury Baldé, founder of the project, based in Conakry (Guinea). Publication director: Amadou Oury Baldé.',
            contactEn,
          ],
        },
        {
          title: 'Hosting',
          bullets: [
            'Website: Vercel Inc. (United States) — vercel.com.',
            'Database and sign-in: Supabase (United States / Singapore) — supabase.com.',
            'Full addresses of these companies are on their official websites.',
          ],
        },
        {
          title: 'Intellectual property',
          paragraphs: [
            'Courses, exercises, texts, logos and the site code belong to RythmeBinaireGn unless stated otherwise. Any reproduction or resale without written permission is forbidden. The code you write yourself in exercises remains yours.',
          ],
        },
        {
          title: 'Personal data',
          paragraphs: ['Everything is explained in the privacy policy. To exercise your rights, use the contact above.'],
        },
        {
          title: 'Report content',
          paragraphs: ['If you believe content on the site is unlawful or infringes your rights, write to us stating the page concerned: we will review it quickly.'],
        },
      ],
    },
  },
  refund: {
    fr: {
      title: 'Politique de remboursement',
      intro: `Nous voulons que tu paies uniquement pour un accès qui fonctionne. Voici dans quels cas nous remboursons et comment faire la demande. Dernière mise à jour : ${LEGAL_UPDATED.fr}.`,
      sections: [
        {
          title: 'Quand nous remboursons',
          bullets: [
            "Ton accès n'est pas activé dans les 48 heures après un paiement confirmé et nous ne parvenons pas à le corriger : remboursement complet.",
            'Tu as payé deux fois la même période : nous remboursons le paiement en double.',
            "Tu changes d'avis : tu peux demander un remboursement complet dans les 7 jours qui suivent ton paiement, sans avoir à te justifier, tant qu'aucun certificat ne t'a été délivré.",
            "Un problème technique de notre côté t'empêche d'utiliser la plateforme pendant une longue période : remboursement au prorata de la période perdue.",
          ],
        },
        {
          title: 'Quand nous ne remboursons pas',
          paragraphs: ["Passé 7 jours, la période déjà commencée n'est pas remboursée, sauf en cas de problème technique de notre part (voir ci-dessus). Il n'y a pas de renouvellement automatique : tu ne seras jamais débité sans l'avoir demandé."],
        },
        {
          title: 'Comment faire la demande',
          paragraphs: [
            `Écris-nous avec ton nom, ton adresse e-mail de compte, la date du paiement et sa référence Mobile Money. ${contactFr}`,
          ],
        },
        {
          title: 'Comment et quand tu es remboursé',
          paragraphs: [
            "Nous remboursons par Mobile Money (Orange Money), sur le numéro qui a servi au paiement, dans un délai de 7 jours ouvrés après l'acceptation de ta demande. Les frais éventuels de l'opérateur ne sont pas à ta charge pour un remboursement dû à une erreur de notre part.",
            "Après un remboursement, l'accès payant correspondant est arrêté.",
          ],
        },
        {
          title: 'Écoles et institutions',
          paragraphs: ["Pour une école, les conditions de remboursement sont celles convenues avec elle à la facturation."],
        },
        {
          title: 'Tes droits légaux',
          paragraphs: ["Si la loi de ton pays te donne des droits plus étendus (par exemple un droit de rétractation plus long), ils s'appliquent et cette politique ne les limite pas."],
        },
      ],
    },
    en: {
      title: 'Refund policy',
      intro: `We want you to pay only for access that works. Here is when we refund and how to ask. Last updated: ${LEGAL_UPDATED.en}.`,
      sections: [
        {
          title: 'When we refund',
          bullets: [
            'Your access is not activated within 48 hours of a confirmed payment and we cannot fix it: full refund.',
            'You paid twice for the same period: we refund the duplicate payment.',
            'You change your mind: you can ask for a full refund within 7 days of your payment, without giving a reason, as long as no certificate has been issued to you.',
            'A technical problem on our side prevents you from using the platform for a long period: refund pro rata for the lost period.',
          ],
        },
        {
          title: 'When we do not refund',
          paragraphs: ['After 7 days, the period already started is not refunded, except for a technical problem on our side (see above). There is no automatic renewal: you will never be charged without asking for it.'],
        },
        {
          title: 'How to ask',
          paragraphs: [`Write to us with your name, your account e-mail, the payment date and its Mobile Money reference. ${contactEn}`],
        },
        {
          title: 'How and when you are refunded',
          paragraphs: [
            'We refund through Mobile Money (Orange Money), to the number used for the payment, within 7 working days after your request is accepted. Any operator fees are not charged to you for a refund due to our error.',
            'After a refund, the matching paid access is stopped.',
          ],
        },
        {
          title: 'Schools and institutions',
          paragraphs: ['For a school, the refund terms are those agreed with it at invoicing.'],
        },
        {
          title: 'Your legal rights',
          paragraphs: ['If the law of your country gives you wider rights (for example a longer withdrawal period), they apply and this policy does not limit them.'],
        },
      ],
    },
  },
};

export function getLegalDoc(kind: Kind, lang: Lang): LegalDoc {
  return DOCS[kind][lang];
}
