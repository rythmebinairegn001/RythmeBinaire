/**
 * Traduit les messages d'erreur techniques (Python, JavaScript, SQL) en explications
 * simples pour débutant, en français ou en anglais, et retrouve la ligne fautive.
 *
 * Le message original reste affiché dans la console : cette explication s'ajoute au-dessus.
 * Si l'erreur n'est pas reconnue, on renvoie null et rien de plus n'est affiché.
 */

export type ErrLang = 'fr' | 'en';

export interface ErrorExplanation {
  /** Titre court : « Faute de frappe dans un nom », « Il manque les deux-points »… */
  title: string;
  /** Explication en une ou deux phrases, sans jargon. */
  detail: string;
  /** Piste concrète pour corriger, sans donner la solution complète. */
  tip?: string;
  /** Ligne fautive dans le code de l'élève (1 = première ligne), si on la connaît. */
  line?: number;
}

interface Rule {
  test: RegExp;
  build: (m: RegExpMatchArray, l: ErrLang) => Omit<ErrorExplanation, 'line'>;
}

const T = (l: ErrLang, fr: string, en: string) => (l === 'fr' ? fr : en);

/** Ligne fautive : dernière mention « line N » d'un fichier de l'élève (main.py), sinon la dernière tout court. */
export function findErrorLine(raw: string, code?: string): number | undefined {
  const own = [...raw.matchAll(/File "main\.py", line (\d+)/g)];
  const any = own.length ? own : [...raw.matchAll(/\bline (\d+)\b/gi)];
  if (!any.length) return undefined;
  const n = Number(any[any.length - 1][1]);
  if (!Number.isFinite(n) || n < 1) return undefined;
  if (code) {
    const total = code.split('\n').length;
    if (n > total) return total;
  }
  return n;
}

const PY_RULES: Rule[] = [
  {
    test: /Temps d'exécution dépassé|boucle infinie/i,
    build: (_m, l) => ({
      title: T(l, 'Ton programme ne s’arrête jamais', 'Your program never stops'),
      detail: T(
        l,
        'Le code a tourné plus de 10 secondes. C’est presque toujours une boucle while dont la condition reste vraie pour toujours.',
        'The code ran for more than 10 seconds. It is almost always a while loop whose condition stays true forever.'
      ),
      tip: T(
        l,
        'Vérifie que la variable testée dans ta boucle change bien à chaque tour.',
        'Check that the variable tested in your loop changes on every pass.'
      ),
    }),
  },
  {
    test: /IndentationError: expected an indented block/,
    build: (_m, l) => ({
      title: T(l, 'Il manque un décalage (indentation)', 'Missing indentation'),
      detail: T(
        l,
        'Après une ligne qui finit par « : » (if, for, while, def…), les lignes suivantes doivent être décalées vers la droite.',
        'After a line ending with “:” (if, for, while, def…), the next lines must be shifted to the right.'
      ),
      tip: T(l, 'Ajoute 4 espaces (ou la touche Tab) au début de la ligne indiquée.', 'Add 4 spaces (or the Tab key) at the start of the line shown.'),
    }),
  },
  {
    test: /IndentationError: unexpected indent/,
    build: (_m, l) => ({
      title: T(l, 'Décalage en trop', 'Unexpected indentation'),
      detail: T(
        l,
        'Cette ligne est décalée vers la droite alors que rien ne le demande (pas de « : » juste au-dessus).',
        'This line is shifted to the right although nothing asks for it (no “:” just above).'
      ),
      tip: T(l, 'Retire les espaces au début de la ligne indiquée.', 'Remove the spaces at the start of the line shown.'),
    }),
  },
  {
    test: /(IndentationError|TabError): (unindent does not match|inconsistent use of tabs)/,
    build: (_m, l) => ({
      title: T(l, 'Décalages qui ne s’alignent pas', 'Misaligned indentation'),
      detail: T(
        l,
        'Les lignes d’un même bloc doivent toutes commencer exactement au même niveau.',
        'All lines of the same block must start at exactly the same level.'
      ),
      tip: T(l, 'Aligne cette ligne avec celles du même bloc (4 espaces par niveau).', 'Align this line with the others in its block (4 spaces per level).'),
    }),
  },
  {
    test: /SyntaxError: expected ':'/,
    build: (_m, l) => ({
      title: T(l, 'Il manque les deux-points « : »', 'Missing colon “:”'),
      detail: T(
        l,
        'Les lignes qui commencent par if, elif, else, for, while ou def doivent se terminer par « : ».',
        'Lines starting with if, elif, else, for, while or def must end with “:”.'
      ),
    }),
  },
  {
    test: /SyntaxError: (unterminated string literal|EOL while scanning string literal|unterminated triple-quoted)/,
    build: (_m, l) => ({
      title: T(l, 'Guillemet non fermé', 'Unclosed quote'),
      detail: T(l, 'Un texte a été ouvert avec un guillemet mais jamais refermé.', 'A text was opened with a quote but never closed.'),
      tip: T(l, 'Chaque " ou \' doit avoir son partenaire à la fin du texte.', 'Every " or \' needs a matching one at the end of the text.'),
    }),
  },
  {
    test: /SyntaxError: '(\(|\[|\{)' was never closed/,
    build: (m, l) => ({
      title: T(l, `« ${m[1]} » jamais refermé`, `“${m[1]}” never closed`),
      detail: T(
        l,
        'Une parenthèse, un crochet ou une accolade a été ouvert mais il manque celui qui ferme.',
        'A bracket was opened but its closing partner is missing.'
      ),
    }),
  },
  {
    test: /SyntaxError: unmatched '(\)|\]|\})'/,
    build: (m, l) => ({
      title: T(l, `« ${m[1]} » en trop`, `Extra “${m[1]}”`),
      detail: T(l, 'Il y a un symbole de fermeture sans ouverture correspondante.', 'There is a closing symbol with no matching opening one.'),
    }),
  },
  {
    test: /SyntaxError: invalid syntax\. Maybe you meant '==' or ':=' instead of '='\?|SyntaxError: cannot assign to/,
    build: (_m, l) => ({
      title: T(l, '« = » au lieu de « == » ?', '“=” instead of “==”?'),
      detail: T(
        l,
        '« = » range une valeur dans une variable ; pour comparer deux valeurs (dans un if), on écrit « == ».',
        '“=” stores a value in a variable; to compare two values (in an if), write “==”.'
      ),
    }),
  },
  {
    test: /SyntaxError: Missing parentheses in call to 'print'/,
    build: (_m, l) => ({
      title: T(l, 'print a besoin de parenthèses', 'print needs parentheses'),
      detail: T(l, 'En Python 3, on écrit print("bonjour") avec des parenthèses.', 'In Python 3 you write print("hello") with parentheses.'),
    }),
  },
  {
    test: /SyntaxError: (invalid syntax|invalid character|invalid decimal literal)/,
    build: (_m, l) => ({
      title: T(l, 'Python ne comprend pas cette ligne', 'Python cannot read this line'),
      detail: T(
        l,
        'Il y a une faute d’écriture : symbole oublié, mot mal placé, virgule ou guillemet manquant.',
        'There is a typing mistake: a forgotten symbol, a misplaced word, a missing comma or quote.'
      ),
      tip: T(l, 'Relis la ligne indiquée caractère par caractère (et parfois la ligne juste au-dessus).', 'Read the line shown character by character (and sometimes the line just above).'),
    }),
  },
  {
    test: /NameError: name '([^']+)' is not defined(?:\. Did you mean: '([^']+)'\?)?/,
    build: (m, l) => {
      const name = m[1];
      const builtinTypo: Record<string, string> = { Print: 'print', Input: 'input', Len: 'len', Range: 'range', Int: 'int', Str: 'str', true: 'True', false: 'False', none: 'None', null: 'None', prnt: 'print', pritn: 'print' };
      const fix = builtinTypo[name] || m[2];
      return {
        title: T(l, `« ${name} » n’existe pas`, `“${name}” does not exist`),
        detail: fix
          ? fix.toLowerCase() === name.toLowerCase()
            ? T(l, `Python ne connaît pas « ${name} ». Tu voulais sûrement écrire « ${fix} » (attention aux majuscules).`, `Python does not know “${name}”. You probably meant “${fix}” (mind the capital letters).`)
            : T(l, `Python ne connaît pas « ${name} ». Tu voulais peut-être écrire « ${fix} » ?`, `Python does not know “${name}”. Did you mean “${fix}”?`)
          : T(
              l,
              `Tu utilises « ${name} », mais Python ne le connaît pas encore : faute de frappe, variable créée plus bas, ou texte sans guillemets ?`,
              `You use “${name}” but Python does not know it yet: a typo, a variable created further down, or text without quotes?`
            ),
      };
    },
  },
  {
    test: /TypeError: can only concatenate str \(not "(\w+)"\) to str|TypeError: unsupported operand type\(s\) for \+: '(int|float)' and 'str'|TypeError: unsupported operand type\(s\) for \+: 'str' and '(int|float)'/,
    build: (_m, l) => ({
      title: T(l, 'Mélange de texte et de nombre', 'Mixing text and numbers'),
      detail: T(
        l,
        'On ne peut pas coller directement un nombre à un texte avec « + ».',
        'You cannot glue a number to a text directly with “+”.'
      ),
      tip: T(
        l,
        'Transforme le nombre en texte avec str(…), ou le texte en nombre avec int(…) si tu veux calculer.',
        'Turn the number into text with str(…), or the text into a number with int(…) if you want to calculate.'
      ),
    }),
  },
  {
    test: /TypeError: '(\w+)' object is not callable/,
    build: (m, l) => ({
      title: T(l, 'Parenthèses au mauvais endroit', 'Parentheses in the wrong place'),
      detail: T(
        l,
        `Tu as mis des parenthèses ( ) après une valeur de type ${m[1]}, comme si c’était une fonction. Peut-être une variable qui porte le même nom qu’une fonction (print, input, list…) ?`,
        `You put ( ) after a ${m[1]} value as if it were a function. Maybe a variable has the same name as a function (print, input, list…)?`
      ),
    }),
  },
  {
    test: /TypeError: (\w+)\(\) (takes|missing) .*argument/,
    build: (m, l) => ({
      title: T(l, `Mauvais nombre de valeurs pour ${m[1]}()`, `Wrong number of values for ${m[1]}()`),
      detail: T(
        l,
        `La fonction ${m[1]} n’a pas reçu le nombre de valeurs qu’elle attend entre ses parenthèses.`,
        `The function ${m[1]} did not get the number of values it expects between its parentheses.`
      ),
    }),
  },
  {
    test: /TypeError: unsupported operand type\(s\) for ([^:]+): '(\w+)' and '(\w+)'/,
    build: (m, l) => ({
      title: T(l, 'Calcul impossible entre ces deux valeurs', 'These two values cannot be combined'),
      detail: T(l, `On ne peut pas faire « ${m[1].trim()} » entre un ${m[2]} et un ${m[3]}.`, `You cannot do “${m[1].trim()}” between a ${m[2]} and a ${m[3]}.`),
      tip: T(l, 'Vérifie le type de chaque valeur : un nombre lu avec input() reste du texte tant qu’on ne fait pas int(…).', 'Check each value’s type: a number read with input() stays text until you use int(…).'),
    }),
  },
  {
    test: /ValueError: invalid literal for int\(\) with base 10: '([^']*)'/,
    build: (m, l) => ({
      title: T(l, 'Ce texte n’est pas un nombre entier', 'This text is not a whole number'),
      detail: T(l, `int() ne peut pas transformer « ${m[1]} » en nombre entier.`, `int() cannot turn “${m[1]}” into a whole number.`),
      tip: T(l, 'Pour un nombre à virgule, utilise float(…). Vérifie aussi qu’il n’y a pas d’espace ou de lettre.', 'For a decimal number use float(…). Also check there is no space or letter.'),
    }),
  },
  {
    test: /ZeroDivisionError/,
    build: (_m, l) => ({
      title: T(l, 'Division par zéro', 'Division by zero'),
      detail: T(l, 'On ne peut pas diviser par 0. Une de tes variables vaut 0 au moment de la division.', 'You cannot divide by 0. One of your variables is 0 at the time of the division.'),
      tip: T(l, 'Tu peux tester avec un if avant de diviser.', 'You can check with an if before dividing.'),
    }),
  },
  {
    test: /IndexError: (list|string|tuple) index out of range/,
    build: (_m, l) => ({
      title: T(l, 'Case qui n’existe pas', 'Position out of range'),
      detail: T(
        l,
        'Tu demandes un élément à une position trop grande. Rappel : la première case est la position 0, la dernière est len(liste) - 1.',
        'You ask for an item at a position that is too large. Reminder: the first item is position 0, the last is len(list) - 1.'
      ),
    }),
  },
  {
    test: /KeyError: (.+)/,
    build: (m, l) => ({
      title: T(l, 'Clé absente du dictionnaire', 'Key missing from the dictionary'),
      detail: T(l, `La clé ${m[1].trim()} n’existe pas dans ce dictionnaire (attention aux majuscules et aux guillemets).`, `The key ${m[1].trim()} does not exist in this dictionary (mind capitals and quotes).`),
    }),
  },
  {
    test: /AttributeError: '(\w+)' object has no attribute '(\w+)'(?:\. Did you mean: '([^']+)'\?)?/,
    build: (m, l) => ({
      title: T(l, `« .${m[2]} » n’existe pas pour un ${m[1]}`, `“.${m[2]}” does not exist on a ${m[1]}`),
      detail: m[3]
        ? T(l, `Une valeur de type ${m[1]} ne possède pas « ${m[2]} ». Tu voulais peut-être écrire « ${m[3]} ».`, `A ${m[1]} value has no “${m[2]}”. You may have meant “${m[3]}”.`)
        : T(l, `Une valeur de type ${m[1]} ne possède pas « ${m[2]} ». Faute de frappe, ou mauvais type de valeur ?`, `A ${m[1]} value has no “${m[2]}”. A typo, or the wrong type of value?`),
    }),
  },
  {
    test: /ModuleNotFoundError: No module named '([^']+)'/,
    build: (m, l) => ({
      title: T(l, `Module « ${m[1]} » introuvable`, `Module “${m[1]}” not found`),
      detail: T(l, 'Ce module n’existe pas ou n’est pas disponible ici. Vérifie l’orthographe après import.', 'This module does not exist or is not available here. Check the spelling after import.'),
    }),
  },
  {
    test: /EOFError/,
    build: (_m, l) => ({
      title: T(l, 'input() n’a rien reçu', 'input() received nothing'),
      detail: T(
        l,
        'Ton programme demande plus de saisies avec input() que l’exercice n’en fournit.',
        'Your program asks for more input() than the exercise provides.'
      ),
      tip: T(l, 'Compte tes input() : il en faut autant que demandé dans la consigne.', 'Count your input() calls: you need exactly as many as the instructions say.'),
    }),
  },
  {
    test: /RecursionError/,
    build: (_m, l) => ({
      title: T(l, 'Fonction qui s’appelle sans fin', 'Function calling itself forever'),
      detail: T(l, 'Ta fonction s’appelle elle-même sans jamais s’arrêter.', 'Your function calls itself without ever stopping.'),
      tip: T(l, 'Il faut un cas d’arrêt (un if qui renvoie un résultat sans rappeler la fonction).', 'You need a stop case (an if that returns without calling the function again).'),
    }),
  },
];

const JS_RULES: Rule[] = [
  {
    test: /ReferenceError: (\S+) is not defined/,
    build: (m, l) => ({
      title: T(l, `« ${m[1]} » n’existe pas`, `“${m[1]}” does not exist`),
      detail: T(
        l,
        `Tu utilises « ${m[1]} » sans l’avoir créé avec let ou const, ou il y a une faute de frappe (attention aux majuscules).`,
        `You use “${m[1]}” without creating it with let or const, or there is a typo (mind capitals).`
      ),
    }),
  },
  {
    test: /TypeError: (\S+) is not a function/,
    build: (m, l) => ({
      title: T(l, `« ${m[1]} » n’est pas une fonction`, `“${m[1]}” is not a function`),
      detail: T(l, 'Tu as mis des parenthèses ( ) après quelque chose qui n’est pas une fonction. Faute de frappe dans le nom ?', 'You put ( ) after something that is not a function. A typo in the name?'),
    }),
  },
  {
    test: /TypeError: Cannot read propert(y|ies) of (undefined|null)/,
    build: (m, l) => ({
      title: T(l, `Valeur vide (${m[2]})`, `Empty value (${m[2]})`),
      detail: T(
        l,
        `Tu essaies de lire quelque chose dans une valeur qui est ${m[2]} (vide). La variable n’a sans doute pas encore reçu de valeur.`,
        `You try to read something from a value that is ${m[2]} (empty). The variable probably has no value yet.`
      ),
    }),
  },
  {
    test: /TypeError: Assignment to constant variable/,
    build: (_m, l) => ({
      title: T(l, 'On ne peut pas changer une const', 'A const cannot change'),
      detail: T(l, 'Une variable créée avec const ne peut pas recevoir une nouvelle valeur. Utilise let si elle doit changer.', 'A variable created with const cannot get a new value. Use let if it must change.'),
    }),
  },
  {
    test: /SyntaxError: (missing \) after argument list|Unexpected token|Unexpected end of input|Invalid or unexpected token|Unexpected identifier)/,
    build: (_m, l) => ({
      title: T(l, 'Faute d’écriture dans le code', 'Typing mistake in the code'),
      detail: T(
        l,
        'Le code ne peut pas être lu : il manque sans doute une parenthèse, une accolade, un guillemet ou une virgule.',
        'The code cannot be read: probably a missing bracket, brace, quote or comma.'
      ),
      tip: T(l, 'Vérifie que chaque ( { [ " a bien son partenaire.', 'Check that every ( { [ " has its partner.'),
    }),
  },
];

const SQL_RULES: Rule[] = [
  {
    test: /no such table: (\S+)/,
    build: (m, l) => ({
      title: T(l, `La table « ${m[1]} » n’existe pas`, `Table “${m[1]}” does not exist`),
      detail: T(l, 'Vérifie le nom de la table dans la consigne (orthographe, singulier/pluriel).', 'Check the table name in the instructions (spelling, singular/plural).'),
    }),
  },
  {
    test: /no such column: (\S+)/,
    build: (m, l) => ({
      title: T(l, `La colonne « ${m[1]} » n’existe pas`, `Column “${m[1]}” does not exist`),
      detail: T(
        l,
        'Faute de frappe dans le nom de la colonne, ou texte écrit sans guillemets simples (un texte s’écrit \'Conakry\').',
        'A typo in the column name, or text written without single quotes (text is written \'Conakry\').'
      ),
    }),
  },
  {
    test: /near "([^"]*)": syntax error/,
    build: (m, l) => ({
      title: T(l, 'Requête mal écrite', 'Badly written query'),
      detail: T(l, `SQL ne comprend pas la requête juste avant ou autour de « ${m[1]} ».`, `SQL cannot read the query just before or around “${m[1]}”.`),
      tip: T(l, 'Ordre habituel : SELECT … FROM … WHERE … ORDER BY … ; vérifie les virgules entre les colonnes.', 'Usual order: SELECT … FROM … WHERE … ORDER BY …; check the commas between columns.'),
    }),
  },
  {
    test: /incomplete input/,
    build: (_m, l) => ({
      title: T(l, 'Requête incomplète', 'Incomplete query'),
      detail: T(l, 'La requête s’arrête trop tôt : un guillemet ou une parenthèse n’est pas fermé.', 'The query stops too early: a quote or bracket is not closed.'),
    }),
  },
];

/**
 * Renvoie une explication pour débutant, ou null si l'erreur n'est pas reconnue.
 * `language` : 'python' | 'javascript' | 'sql' | 'html'.
 */
export function explainError(raw: string | undefined | null, language: string, l: ErrLang, code?: string): ErrorExplanation | null {
  if (!raw) return null;
  const lang = language.toLowerCase();
  const rules = lang.includes('python') || lang === 'py' ? PY_RULES : lang === 'sql' ? SQL_RULES : lang.includes('js') || lang.includes('javascript') ? JS_RULES : PY_RULES;
  // Le temps dépassé vaut pour tous les langages.
  const all = rules === PY_RULES ? rules : [PY_RULES[0], ...rules];
  for (const r of all) {
    const m = raw.match(r.test);
    if (m) {
      const base = r.build(m, l);
      const line = lang === 'sql' ? undefined : findErrorLine(raw, code);
      return line ? { ...base, line } : base;
    }
  }
  return null;
}
