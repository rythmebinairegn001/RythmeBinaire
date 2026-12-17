import React from 'react';
import CodeMirror, { type ReactCodeMirrorRef } from '@uiw/react-codemirror';
import { python, pythonLanguage } from '@codemirror/lang-python';
import { javascript, javascriptLanguage } from '@codemirror/lang-javascript';
import { Decoration, EditorView, keymap, type DecorationSet } from '@codemirror/view';
import { Prec, StateEffect, StateField, type Extension } from '@codemirror/state';
import type { Language } from '@codemirror/language';
import { HighlightStyle, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { indentWithTab } from '@codemirror/commands';
import { snippetCompletion, type Completion, type CompletionContext } from '@codemirror/autocomplete';
import { tags } from '@lezer/highlight';

/** Le fond vient du conteneur (clair/sombre) ; les commentaires sont éclaircis pour rester lisibles. */
const readableTheme = [
  EditorView.theme(
    {
      '&': { backgroundColor: 'transparent' },
      '.cm-gutters': { backgroundColor: 'transparent', color: '#a7b3c5', border: 'none' },
      '.cm-activeLine': { backgroundColor: 'rgba(255,255,255,0.05)' },
      '.cm-activeLineGutter': { backgroundColor: 'transparent', color: '#e2e8f0' },
      '.cm-rb-errline': { backgroundColor: 'rgba(248, 113, 113, 0.16)', boxShadow: 'inset 3px 0 #f87171' },
      '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: '#1d4ed8' },
      '.cm-completionDetail': { fontStyle: 'normal', color: '#94a3b8', marginLeft: '0.6em' },
    },
    { dark: true },
  ),
  Prec.high(syntaxHighlighting(HighlightStyle.define([{ tag: tags.comment, color: '#aab6c9', fontStyle: 'italic' }]))),
];

/* ---------- Ligne fautive surlignée en rouge ---------- */
const setErrorLine = StateEffect.define<number | null>();
const errorLineField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    for (const e of tr.effects) {
      if (e.is(setErrorLine)) {
        const n = e.value;
        if (!n || n < 1 || n > tr.state.doc.lines) return Decoration.none;
        const line = tr.state.doc.line(n);
        return Decoration.set([Decoration.line({ class: 'cm-rb-errline' }).range(line.from)]);
      }
    }
    // L'élève modifie son code : le surlignage disparaît, l'ancienne erreur n'a plus de sens.
    return tr.docChanged ? Decoration.none : deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

/* ---------- Suggestions pour débutants (le texte d'aide est en français ou en anglais) ---------- */
type Lang = 'fr' | 'en';
const S = (label: string, tpl: string, fr: string, en: string, l: Lang): Completion =>
  snippetCompletion(tpl, { label, detail: l === 'fr' ? fr : en, type: 'keyword', boost: 10 });

function beginnerSnippets(language: string, l: Lang): Completion[] {
  if (language === 'python') {
    return [
      S('print', 'print(${texte})', 'afficher', 'display', l),
      S('input', '${variable} = input("${question}")', 'demander une saisie', 'ask the user', l),
      S('if', 'if ${condition}:\n    ${}', 'si…', 'if…', l),
      S('ifelse', 'if ${condition}:\n    ${}\nelse:\n    ', 'si… sinon…', 'if… else…', l),
      S('elif', 'elif ${condition}:\n    ${}', 'sinon si…', 'else if…', l),
      S('for', 'for ${i} in range(${nombre}):\n    ${}', 'répéter N fois', 'repeat N times', l),
      S('forin', 'for ${element} in ${liste}:\n    ${}', 'parcourir une liste', 'loop over a list', l),
      S('while', 'while ${condition}:\n    ${}', 'tant que…', 'while…', l),
      S('def', 'def ${nom}(${parametres}):\n    ${}\n    return ${resultat}', 'créer une fonction', 'create a function', l),
      S('int(input', '${nombre} = int(input("${question}"))', 'demander un nombre', 'ask for a number', l),
      S('fstring', 'f"${texte} {${variable}}"', 'texte avec variable', 'text with a variable', l),
    ];
  }
  if (language === 'javascript') {
    return [
      S('log', 'console.log(${valeur});', 'afficher', 'display', l),
      S('let', 'let ${nom} = ${valeur};', 'créer une variable', 'create a variable', l),
      S('const', 'const ${nom} = ${valeur};', 'créer une constante', 'create a constant', l),
      S('if', 'if (${condition}) {\n  ${}\n}', 'si…', 'if…', l),
      S('ifelse', 'if (${condition}) {\n  ${}\n} else {\n  \n}', 'si… sinon…', 'if… else…', l),
      S('for', 'for (let ${i} = 0; ${i} < ${nombre}; ${i}++) {\n  ${}\n}', 'répéter N fois', 'repeat N times', l),
      S('forof', 'for (const ${element} of ${tableau}) {\n  ${}\n}', 'parcourir un tableau', 'loop over an array', l),
      S('function', 'function ${nom}(${parametres}) {\n  ${}\n  return ${resultat};\n}', 'créer une fonction', 'create a function', l),
    ];
  }
  if (language === 'sql') {
    return [
      S('select', 'SELECT ${colonnes} FROM ${table};', 'lire des lignes', 'read rows', l),
      S('where', 'SELECT ${colonnes} FROM ${table} WHERE ${condition};', 'lire avec un filtre', 'read with a filter', l),
      S('order', 'ORDER BY ${colonne} ${ASC}', 'trier', 'sort', l),
      S('count', 'SELECT COUNT(*) FROM ${table};', 'compter', 'count', l),
      S('group', 'SELECT ${colonne}, COUNT(*) FROM ${table} GROUP BY ${colonne};', 'regrouper', 'group', l),
      S('insert', "INSERT INTO ${table} (${colonnes}) VALUES (${valeurs});", 'ajouter une ligne', 'add a row', l),
      S('update', 'UPDATE ${table} SET ${colonne} = ${valeur} WHERE ${condition};', 'modifier', 'update', l),
    ];
  }
  if (language === 'html') {
    return [
      S('page', '<!DOCTYPE html>\n<html lang="fr">\n<head>\n  <meta charset="utf-8">\n  <title>${Titre}</title>\n</head>\n<body>\n  ${}\n</body>\n</html>', 'page complète', 'full page', l),
      S('h1', '<h1>${Titre}</h1>', 'grand titre', 'main heading', l),
      S('p', '<p>${texte}</p>', 'paragraphe', 'paragraph', l),
      S('a', '<a href="${lien}">${texte}</a>', 'lien', 'link', l),
      S('img', '<img src="${image.jpg}" alt="${description}">', 'image', 'image', l),
      S('ul', '<ul>\n  <li>${élément}</li>\n</ul>', 'liste à puces', 'bullet list', l),
      S('style', '<style>\n  ${}\n</style>', 'zone de CSS', 'CSS block', l),
    ];
  }
  return [];
}

function normalizeLanguage(language: string): 'python' | 'javascript' | 'sql' | 'html' | 'css' {
  const l = language.toLowerCase();
  if (l === 'sql') return 'sql';
  if (l.includes('html')) return 'html';
  if (l === 'css') return 'css';
  if (l.includes('javascript') || l === 'js') return 'javascript';
  return 'python';
}

/** Symboles difficiles à trouver sur un clavier de téléphone. */
const MOBILE_KEYS: Record<string, { label: string; insert: string; back?: number }[]> = {
  python: [
    { label: '⇥', insert: '    ' }, { label: '( )', insert: '()', back: 1 }, { label: ':', insert: ':' },
    { label: '" "', insert: '""', back: 1 }, { label: '[ ]', insert: '[]', back: 1 }, { label: '=', insert: ' = ' },
    { label: '==', insert: ' == ' }, { label: '+', insert: ' + ' }, { label: '<', insert: ' < ' }, { label: '>', insert: ' > ' },
    { label: '#', insert: '# ' }, { label: '_', insert: '_' },
  ],
  javascript: [
    { label: '⇥', insert: '  ' }, { label: '( )', insert: '()', back: 1 }, { label: '{ }', insert: '{}', back: 1 },
    { label: ';', insert: ';' }, { label: '" "', insert: '""', back: 1 }, { label: '[ ]', insert: '[]', back: 1 },
    { label: '=', insert: ' = ' }, { label: '===', insert: ' === ' }, { label: '+', insert: ' + ' }, { label: '<', insert: ' < ' },
    { label: '>', insert: ' > ' }, { label: '.', insert: '.' },
  ],
  sql: [
    { label: '*', insert: '*' }, { label: ',', insert: ', ' }, { label: "' '", insert: "''", back: 1 }, { label: '=', insert: ' = ' },
    { label: '( )', insert: '()', back: 1 }, { label: ';', insert: ';' }, { label: '<', insert: ' < ' }, { label: '>', insert: ' > ' },
    { label: '%', insert: '%' }, { label: '_', insert: '_' },
  ],
  html: [
    { label: '< >', insert: '<>', back: 1 }, { label: '</', insert: '</' }, { label: '=', insert: '=' }, { label: '" "', insert: '""', back: 1 },
    { label: '{ }', insert: '{}', back: 1 }, { label: ':', insert: ': ' }, { label: ';', insert: ';' }, { label: '#', insert: '#' },
    { label: '.', insert: '.' }, { label: '⇥', insert: '  ' },
  ],
};
MOBILE_KEYS.css = MOBILE_KEYS.html;

/**
 * Coloration du langage. Python et JavaScript sont inclus d'office ; SQL, HTML et CSS ne sont
 * téléchargés que pour les exercices qui en ont besoin (connexion faible).
 */
async function loadLanguage(lang: ReturnType<typeof normalizeLanguage>): Promise<{ ext: Extension; language: Language }> {
  if (lang === 'python') return { ext: python(), language: pythonLanguage };
  if (lang === 'javascript') return { ext: javascript(), language: javascriptLanguage };
  if (lang === 'sql') {
    const m = await import('@codemirror/lang-sql');
    return { ext: m.sql({ dialect: m.SQLite, upperCaseKeywords: true }), language: m.SQLite.language };
  }
  if (lang === 'html') {
    const m = await import('@codemirror/lang-html');
    return { ext: m.html(), language: m.htmlLanguage };
  }
  const m = await import('@codemirror/lang-css');
  return { ext: m.css(), language: m.cssLanguage };
}

interface Props {
  value: string;
  onChange: (value: string) => void;
  language: string;
  themeMode?: 'light' | 'dark';
  readOnly?: boolean;
  /** Ligne à surligner en rouge (erreur de la dernière exécution). */
  errorLine?: number | null;
  /** Ctrl+Entrée (ou Cmd+Entrée) lance le code. */
  onRun?: () => void;
  /** Taille du texte en pixels (13 par défaut). */
  fontSize?: number;
  /** Langue des aides (suggestions). */
  uiLang?: Lang;
}

export const CodeEditor: React.FC<Props> = ({
  value,
  onChange,
  language,
  themeMode = 'light',
  readOnly = false,
  errorLine = null,
  onRun,
  fontSize = 13,
  uiLang = 'fr',
}) => {
  const cmRef = React.useRef<ReactCodeMirrorRef>(null);
  const lang = normalizeLanguage(language);
  const onRunRef = React.useRef(onRun);
  onRunRef.current = onRun;

  // Téléphone / tablette : on affiche la barre de symboles.
  const [touch, setTouch] = React.useState(false);
  React.useEffect(() => {
    try {
      setTouch(window.matchMedia('(pointer: coarse)').matches);
    } catch {
      /* navigateur ancien : pas de barre */
    }
  }, []);

  const [langSupport, setLangSupport] = React.useState<{ ext: Extension; language: Language } | null>(null);
  React.useEffect(() => {
    let alive = true;
    loadLanguage(lang)
      .then((r) => alive && setLangSupport(r))
      .catch(() => alive && setLangSupport(null)); // hors connexion : éditeur simple, sans couleurs
    return () => {
      alive = false;
    };
  }, [lang]);

  const extensions = React.useMemo(() => {
    const snippets = beginnerSnippets(lang, uiLang);
    const ext: Extension[] = [readableTheme, errorLineField, EditorView.lineWrapping, indentUnit.of(lang === 'python' ? '    ' : '  ')];
    if (langSupport) ext.push(langSupport.ext);
    if (snippets.length && langSupport) {
      // Les suggestions pour débutants s'ajoutent à celles du langage (mots-clés, variables du code).
      const source = (ctx: CompletionContext) => {
        const word = ctx.matchBefore(/[\w(]+$/);
        if (!word || (word.from === word.to && !ctx.explicit)) return null;
        return { from: word.from, options: snippets, validFor: /^[\w(]*$/ };
      };
      ext.push(langSupport.language.data.of({ autocomplete: source }));
    }
    ext.push(
      Prec.highest(
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              onRunRef.current?.();
              return true;
            },
          },
          indentWithTab,
        ]),
      ),
      EditorView.theme({ '&': { fontSize: `${fontSize}px` } }),
    );
    return ext;
  }, [lang, uiLang, fontSize, langSupport]);

  // Surligner (ou effacer) la ligne fautive quand le résultat change.
  React.useEffect(() => {
    const view = cmRef.current?.view;
    if (!view) return;
    view.dispatch({ effects: setErrorLine.of(errorLine ?? null) });
    if (errorLine && errorLine <= view.state.doc.lines) {
      const pos = view.state.doc.line(errorLine).from;
      view.dispatch({ effects: EditorView.scrollIntoView(pos, { y: 'center' }) });
    }
  }, [errorLine]);

  const insert = (text: string, back = 0) => {
    const view = cmRef.current?.view;
    if (!view || readOnly) return;
    const { from, to } = view.state.selection.main;
    view.dispatch({ changes: { from, to, insert: text }, selection: { anchor: from + text.length - back } });
    view.focus();
  };

  const keys = MOBILE_KEYS[lang] || [];

  return (
    <div className="w-full h-full flex flex-col gap-2">
      <div
        id="code-editor-container"
        className={`relative w-full h-[340px] sm:h-[400px] rounded-2xl overflow-hidden border transition font-mono shadow-inner ${
          themeMode === 'dark'
            ? 'bg-[#0B1526] border-slate-700/80 text-slate-100'
            : 'bg-[#1E293B] border-slate-800 text-slate-100'
        }`}
      >
        <CodeMirror
          ref={cmRef}
          value={value}
          height="100%"
          extensions={extensions}
          onChange={onChange}
          theme="dark"
          readOnly={readOnly}
          basicSetup={{
            lineNumbers: true,
            highlightActiveLineGutter: true,
            highlightSpecialChars: true,
            history: true,
            foldGutter: false,
            drawSelection: true,
            dropCursor: true,
            allowMultipleSelections: true,
            indentOnInput: true,
            syntaxHighlighting: true,
            bracketMatching: true,
            closeBrackets: true,
            autocompletion: true,
            rectangularSelection: true,
            crosshairCursor: false,
            highlightActiveLine: true,
            highlightSelectionMatches: true,
            closeBracketsKeymap: true,
            defaultKeymap: true,
            searchKeymap: true,
            historyKeymap: true,
            foldKeymap: false,
            completionKeymap: true,
            lintKeymap: true,
            tabSize: lang === 'python' ? 4 : 2,
          }}
          className="font-mono leading-relaxed h-full"
        />
      </div>

      {touch && !readOnly && keys.length > 0 && (
        <div
          className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="toolbar"
          aria-label={uiLang === 'fr' ? 'Symboles' : 'Symbols'}
        >
          {keys.map((k) => (
            <button
              key={k.label}
              type="button"
              // Empêche le clavier du téléphone de se fermer quand on touche un symbole.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insert(k.insert, k.back)}
              className="shrink-0 min-w-[2.6rem] h-9 px-2.5 rounded-lg border border-[var(--color-card-border)] bg-[var(--color-bg-app)] text-[var(--color-text-main)] font-mono text-sm font-semibold active:scale-95 transition"
            >
              {k.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
