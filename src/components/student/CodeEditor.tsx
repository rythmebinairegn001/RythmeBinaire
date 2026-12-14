import React from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { javascript } from '@codemirror/lang-javascript';
import { EditorView } from '@codemirror/view';
import { Prec } from '@codemirror/state';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';

/** Le fond vient du conteneur (clair/sombre) ; les commentaires sont éclaircis pour rester lisibles. */
const readableTheme = [
  EditorView.theme(
    {
      '&': { backgroundColor: 'transparent' },
      '.cm-gutters': { backgroundColor: 'transparent', color: '#a7b3c5', border: 'none' },
      '.cm-activeLine': { backgroundColor: 'rgba(255,255,255,0.05)' },
      '.cm-activeLineGutter': { backgroundColor: 'transparent', color: '#e2e8f0' },
    },
    { dark: true },
  ),
  Prec.high(syntaxHighlighting(HighlightStyle.define([{ tag: tags.comment, color: '#aab6c9', fontStyle: 'italic' }]))),
];

interface Props {
  value: string;
  onChange: (value: string) => void;
  language: string;
  themeMode?: 'light' | 'dark';
  readOnly?: boolean;
}

export const CodeEditor: React.FC<Props> = ({
  value,
  onChange,
  language,
  themeMode = 'light',
  readOnly = false,
}) => {
  // Determine extensions based on language
  const extensions = React.useMemo(() => {
    const langLower = language.toLowerCase();
    if (langLower === 'sql') return [readableTheme]; // pas de coloration dédiée : éditeur simple
    if (langLower.includes('python') || langLower === 'py') {
      return [python(), readableTheme];
    }
    if (
      langLower.includes('javascript') ||
      langLower.includes('js') ||
      langLower.includes('html') ||
      langLower.includes('css')
    ) {
      return [javascript({ jsx: true }), readableTheme];
    }
    return [python(), readableTheme];
  }, [language]);

  return (
    <div
      id="code-editor-container"
      className={`relative w-full h-full min-h-[360px] rounded-2xl overflow-hidden border transition font-mono text-sm shadow-inner ${
        themeMode === 'dark'
          ? 'bg-[#0B1526] border-slate-700/80 text-slate-100'
          : 'bg-[#1E293B] border-slate-800 text-slate-100'
      }`}
    >
      <CodeMirror
        value={value}
        height="100%"
        minHeight="360px"
        extensions={extensions}
        onChange={onChange}
        theme="dark"
        readOnly={readOnly}
        basicSetup={{
          lineNumbers: true,
          highlightActiveLineGutter: true,
          highlightSpecialChars: true,
          history: true,
          foldGutter: true,
          drawSelection: true,
          dropCursor: true,
          allowMultipleSelections: true,
          indentOnInput: true,
          syntaxHighlighting: true,
          bracketMatching: true,
          closeBrackets: true,
          autocompletion: true,
          rectangularSelection: true,
          crosshairCursor: true,
          highlightActiveLine: true,
          highlightSelectionMatches: true,
          closeBracketsKeymap: true,
          defaultKeymap: true,
          searchKeymap: true,
          historyKeymap: true,
          foldKeymap: true,
          completionKeymap: true,
          lintKeymap: true,
        }}
        className="text-[13px] sm:text-sm font-mono leading-relaxed h-full"
      />
    </div>
  );
};
