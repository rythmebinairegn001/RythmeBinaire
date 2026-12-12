/**
 * htmlRunner — correction RÉELLE des exercices HTML/CSS, dans le navigateur, sans serveur.
 *
 * Le code de l'élève est affiché dans une page cachée (iframe sans JavaScript), puis on VÉRIFIE le résultat :
 *  - la structure de la page (balises, attributs, texte),
 *  - les styles réellement appliqués par le navigateur (couleur, flexbox, grille, media queries…).
 * On ne cherche donc pas un texte précis dans le code : `color:green`, `color: green` ou `#008000` sont tous acceptés.
 *
 * Les tests sont stockés dans exercise_tests.expected_output, avec cette syntaxe :
 *   dom: h1 | text=Hello World                      → un élément <h1> contenant « Hello World »
 *   dom: a[href="https://exemple.org"] | text=Lien  → un lien avec cette adresse et ce texte
 *   dom: input[type="email"][required]              → un champ e-mail obligatoire
 *   css: h1 { color: green }                        → les <h1> sont verts
 *   css@500: .menu { flex-direction: column }       → idem, mais sur un écran de 500 px de large
 * Sans préfixe (anciens tests) : le texte doit simplement apparaître dans le code (espaces et casse ignorés).
 */
import type { ExerciseTest } from '../types/database';
import type { ExecuteResponse, FailedTestDetail } from './exerciseService';

export type HtmlRule =
  | { kind: 'dom'; selector: string; text: string | null }
  | { kind: 'css'; width: number; selector: string; prop: string; value: string }
  | { kind: 'contains'; text: string };

const DEFAULT_WIDTH = 900;

export function parseRule(expected: string): HtmlRule {
  const raw = (expected || '').trim();
  const dom = raw.match(/^dom:\s*(.+)$/is);
  if (dom) {
    const [selector, ...rest] = dom[1].split('|').map((s) => s.trim());
    const t = rest.find((r) => /^text\s*=/i.test(r));
    return { kind: 'dom', selector, text: t ? t.replace(/^text\s*=\s*/i, '') : null };
  }
  const css = raw.match(/^css(?:@(\d+))?:\s*([^{]+)\{\s*([a-z-]+)\s*:\s*([^}]+?)\s*;?\s*\}\s*$/is);
  if (css) {
    return { kind: 'css', width: css[1] ? Number(css[1]) : DEFAULT_WIDTH, selector: css[2].trim(), prop: css[3].toLowerCase(), value: css[4].trim() };
  }
  return { kind: 'contains', text: raw };
}

/** Phrase lisible pour l'élève (affichée à la place du code de la règle). */
export function describeRule(expected: string, lang: 'fr' | 'en' = 'fr'): string {
  const r = parseRule(expected);
  const fr = lang === 'fr';
  if (r.kind === 'dom') {
    const base = fr ? `Un élément « ${r.selector} »` : `An element "${r.selector}"`;
    return r.text ? `${base} ${fr ? 'contenant' : 'containing'} « ${r.text} »` : base;
  }
  if (r.kind === 'css') {
    const screen = r.width !== DEFAULT_WIDTH ? (fr ? ` (écran de ${r.width} px)` : ` (${r.width}px screen)`) : '';
    return `${r.selector} → ${r.prop}: ${r.value}${screen}`;
  }
  return fr ? `Le code contient : ${r.text}` : `The code contains: ${r.text}`;
}

/** Page complète à partir du code de l'élève (accepte un simple fragment). */
export function buildDocument(code: string): string {
  if (/<html[\s>]/i.test(code)) return code;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body>${code}</body></html>`;
}

function norm(s: string): string {
  return s.replace(/\s+/g, '').replace(/'/g, '"').toLowerCase();
}

/** Crée un élément « de test » quand l'élève n'a pas (encore) écrit le balisage correspondant (ex : .cours, .menu). */
function makeProbe(doc: Document, selector: string): Element | null {
  const m = selector.match(/^([a-z][a-z0-9]*)?((?:\.[\w-]+)*)$/i);
  if (!m || (!m[1] && !m[2])) return null;
  const el = doc.createElement(m[1] || 'div');
  m[2].split('.').filter(Boolean).forEach((c) => el.classList.add(c));
  for (let i = 0; i < 3; i++) el.appendChild(doc.createElement('div'));
  doc.body.appendChild(el);
  return el;
}

function readProp(win: Window, el: Element, prop: string): string {
  const cs = win.getComputedStyle(el);
  let v = cs.getPropertyValue(prop);
  if (!v && (prop === 'padding' || prop === 'margin')) {
    v = ['top', 'right', 'bottom', 'left'].map((s) => cs.getPropertyValue(`${prop}-${s}`)).join(' ');
  }
  return v.trim();
}

interface RuleResult {
  ok: boolean;
  message?: string;
  actual?: string;
}

function checkDom(doc: Document, rule: Extract<HtmlRule, { kind: 'dom' }>): RuleResult {
  let nodes: Element[] = [];
  try {
    nodes = Array.from(doc.querySelectorAll(rule.selector));
  } catch {
    return { ok: false, message: `Règle invalide : ${rule.selector}` };
  }
  if (nodes.length === 0) return { ok: false, message: `Il manque l'élément « ${rule.selector} » dans ta page.` };
  if (rule.text) {
    const want = rule.text.trim().toLowerCase();
    if (!nodes.some((n) => (n.textContent || '').trim().toLowerCase().includes(want))) {
      const seen = (nodes[0].textContent || '').trim();
      return { ok: false, message: `L'élément « ${rule.selector} » existe, mais son texte doit contenir « ${rule.text} ».`, actual: seen || '(vide)' };
    }
  }
  return { ok: true };
}

function checkCss(win: Window, doc: Document, rule: Extract<HtmlRule, { kind: 'css' }>): RuleResult {
  let el: Element | null = null;
  try {
    el = doc.querySelector(rule.selector);
  } catch {
    return { ok: false, message: `Règle invalide : ${rule.selector}` };
  }
  if (!el) el = makeProbe(doc, rule.selector);
  if (!el) return { ok: false, message: `Il manque l'élément « ${rule.selector} » dans ta page.` };

  const actual = readProp(win, el, rule.prop);
  // Valeur attendue : le navigateur la calcule sur une copie, dans le même contexte (même largeur, même parent).
  const clone = el.cloneNode(true) as HTMLElement;
  clone.style.setProperty(rule.prop, rule.value);
  el.parentNode?.insertBefore(clone, el.nextSibling);
  const expected = readProp(win, clone, rule.prop);
  clone.remove();

  if (actual && actual === expected) return { ok: true };
  return {
    ok: false,
    message: `Le style attendu n'est pas appliqué sur « ${rule.selector} » : ${rule.prop}: ${rule.value}.`,
    actual: `${rule.prop}: ${actual || '(non défini)'}`,
  };
}

function loadFrame(html: string, width: number): Promise<HTMLIFrameElement> {
  return new Promise((resolve, reject) => {
    const f = document.createElement('iframe');
    // Pas de JavaScript dans la page de l'élève ; same-origin seulement pour lire les styles calculés.
    f.setAttribute('sandbox', 'allow-same-origin');
    f.setAttribute('aria-hidden', 'true');
    f.style.cssText = `position:fixed;left:-99999px;top:0;width:${width}px;height:800px;border:0;visibility:hidden`;
    const timer = setTimeout(() => {
      f.remove();
      reject(new Error('timeout'));
    }, 5000);
    f.onload = () => {
      clearTimeout(timer);
      resolve(f);
    };
    f.srcdoc = html;
    document.body.appendChild(f);
  });
}

/** Évalue toutes les règles. Fonction exportée pour les tests : `doc`/`win` peuvent venir de n'importe quel navigateur. */
export async function runHtmlTests(code: string, tests: ExerciseTest[]): Promise<RuleResult[]> {
  const html = buildDocument(code);
  const rules = tests.map((t) => parseRule(t.expected_output));
  const out: RuleResult[] = new Array(rules.length);
  const frames = new Map<number, HTMLIFrameElement>();
  try {
    for (let i = 0; i < rules.length; i++) {
      const r = rules[i];
      if (r.kind === 'contains') {
        out[i] = norm(code).includes(norm(r.text)) ? { ok: true } : { ok: false, message: `Ton code doit contenir : ${r.text}` };
        continue;
      }
      const width = r.kind === 'css' ? r.width : DEFAULT_WIDTH;
      let frame = frames.get(width);
      if (!frame) {
        frame = await loadFrame(html, width);
        frames.set(width, frame);
      }
      const win = frame.contentWindow as Window;
      const doc = frame.contentDocument as Document;
      out[i] = r.kind === 'dom' ? checkDom(doc, r) : checkCss(win, doc, r);
    }
  } catch {
    for (let i = 0; i < rules.length; i++) if (!out[i]) out[i] = { ok: false, message: "Impossible d'analyser ta page. Vérifie ton code HTML." };
  } finally {
    frames.forEach((f) => f.remove());
  }
  return out;
}

/** Exécute et corrige un exercice HTML/CSS. */
export async function runHtmlExercise(code: string, tests: ExerciseTest[]): Promise<ExecuteResponse> {
  const t0 = performance.now();
  if (!code.trim()) {
    return { status: 'error', output: "Ton éditeur est vide : écris ton code HTML puis relance.", execution_time_ms: 0, failed_tests: [{ message: 'Aucun code fourni.' }] };
  }
  if (tests.length === 0) {
    // Pas de test enregistré : on ne peut rien vérifier, et on ne l'invente pas.
    return {
      status: 'error',
      output: "Cet exercice n'a pas encore de test de vérification. Demande à l'équipe de l'ajouter.",
      execution_time_ms: Math.round(performance.now() - t0),
      failed_tests: [{ message: "Aucun test enregistré pour cet exercice." }],
      preview_html: buildDocument(code),
    };
  }
  const results = await runHtmlTests(code, tests);
  const failed: FailedTestDetail[] = [];
  results.forEach((r, i) => {
    if (r.ok) return;
    const t = tests[i];
    failed.push({
      test_id: t.id,
      expected: t.is_hidden ? '(test caché)' : describeRule(t.expected_output),
      actual: t.is_hidden ? undefined : r.actual,
      message: t.is_hidden ? 'Un test caché a échoué : vérifie les autres cas possibles (par exemple, un autre écran).' : r.message || 'Le résultat ne correspond pas.',
    });
  });
  const passed = tests.length - failed.length;
  return {
    status: failed.length === 0 ? 'pass' : 'fail',
    output: `Page analysée.\n----------------------------------------\nTests réussis : ${passed}/${tests.length}`,
    execution_time_ms: Math.round(performance.now() - t0),
    failed_tests: failed,
    preview_html: buildDocument(code),
  };
}
