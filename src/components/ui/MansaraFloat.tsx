import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Send, Sparkles, X } from 'lucide-react';
import { CourseTrack, PreferredLanguage } from '../../types/database';
import { FAQ, FaqAction, findFaq } from '../../data/mansaraFaq';
import { CONTACT } from '../../data/pricing';
import './mansara-float.css';

// La vraie discussion (avec l'IA) n'est téléchargée que si l'élève l'ouvre
const MansaraChatDialog = lazy(() => import('../student/MansaraChat').then((m) => ({ default: m.MansaraChatDialog })));

const HELLO_KEY = 'rb_mansara_hello';
const PENDING_KEY = 'rb_mansara_question';
const store = {
  get(k: string) { try { return window.sessionStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { window.sessionStorage.setItem(k, v); } catch { /* navigation privée */ } },
  del(k: string) { try { window.sessionStorage.removeItem(k); } catch { /* idem */ } },
};

/** Bouton rond en bas à droite. Dit bonjour une seule fois par visite, puis se tait. */
export const MansaraBubble: React.FC<{ lang: PreferredLanguage; onOpen: () => void; expanded?: boolean; greet?: boolean }> = ({ lang, onOpen, expanded = false, greet = true }) => {
  const fr = lang === 'fr';
  const [hello, setHello] = useState(false);
  useEffect(() => {
    if (!greet || store.get(HELLO_KEY)) return;
    const show = window.setTimeout(() => { setHello(true); store.set(HELLO_KEY, '1'); }, 4000);
    const hide = window.setTimeout(() => setHello(false), 16000);
    return () => { window.clearTimeout(show); window.clearTimeout(hide); };
  }, [greet]);
  return (
    <div className="rb-mf">
      {hello && !expanded && (
        <div className="rb-mf-hello" role="status">
          <button type="button" className="rb-mf-hello-text" onClick={() => { setHello(false); onOpen(); }}>
            {fr ? 'Une question ? Demande-moi.' : 'Any question? Ask me.'}
          </button>
          <button type="button" onClick={() => setHello(false)} aria-label={fr ? 'Fermer le message' : 'Close message'}><X className="w-3.5 h-3.5" /></button>
        </div>
      )}
      <button
        type="button"
        id="btn-mansara-float"
        className="rb-mf-btn"
        aria-haspopup="dialog"
        aria-expanded={expanded}
        aria-label={fr ? 'Poser une question à Mansara AI' : 'Ask Mansara AI a question'}
        title="Mansara AI"
        onClick={() => { setHello(false); onOpen(); }}
      >
        {expanded ? <X className="w-6 h-6" /> : <Sparkles className="w-7 h-7" />}
      </button>
    </div>
  );
};

interface Msg { me: boolean; text: string; action?: FaqAction; invite?: boolean }

/** Discussion pour un visiteur sans compte : réponses prêtes sur le site, sans appel à l'IA. */
const VisitorPanel: React.FC<{ lang: PreferredLanguage; onNavigate: (view: string, filter?: CourseTrack) => void; onClose: () => void }> = ({ lang, onNavigate, onClose }) => {
  const fr = lang === 'fr';
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(pointer: fine)').matches) input.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => { if (list.current) list.current.scrollTop = msgs.length ? list.current.scrollHeight : 0; }, [msgs]);

  const ask = (raw: string, known?: (typeof FAQ)['fr'][number]) => {
    const q = raw.trim();
    if (!q) return;
    const hit = known ?? findFaq(lang, q);
    setText('');
    if (hit) {
      setMsgs((m) => [...m, { me: true, text: q }, { me: false, text: hit.answer, action: hit.action }]);
    } else {
      store.set(PENDING_KEY, q);
      setMsgs((m) => [...m, { me: true, text: q }, {
        me: false, invite: true,
        text: fr
          ? 'Sans compte, je réponds seulement aux questions sur le site. Avec un compte gratuit, tu peux me poser celle-ci et toutes les autres.'
          : 'Without an account, I only answer questions about the site. With a free account, you can ask me this one and all the others.',
      }]);
    }
  };
  const go = (view: string, filter?: CourseTrack) => { onClose(); onNavigate(view, filter); };
  const asked = new Set(msgs.filter((m) => m.me).map((m) => m.text));

  return (
    <div className="rb-mf-panel" role="dialog" aria-label="Mansara AI" data-testid="mansara-visitor">
      <div className="rb-mf-head">
        <span className="rb-mf-face"><Sparkles className="w-4 h-4" /></span>
        <div>
          <b>Mansara AI</b>
          <span>{fr ? 'Réponses automatiques sur le site' : 'Automatic answers about the site'}</span>
        </div>
        <button type="button" onClick={onClose} aria-label={fr ? 'Fermer' : 'Close'}><X className="w-4 h-4" /></button>
      </div>
      <div className="rb-mf-list" ref={list} aria-live="polite">
        <p className="rb-mf-msg">{fr ? 'Bonjour ! Que veux-tu savoir ?' : 'Hello! What would you like to know?'}</p>
        {msgs.map((m, i) => (
          <div key={i} className={m.me ? 'rb-mf-msg me' : 'rb-mf-msg'}>
            {m.text}
            {m.action && <button type="button" className="rb-mf-act" onClick={() => go(m.action!.view, m.action!.filter)}>{m.action.label}</button>}
            {m.invite && (
              <span className="rb-mf-acts">
                <button type="button" className="rb-mf-act" onClick={() => go('register')}>{fr ? 'Créer mon compte' : 'Create my account'}</button>
                <button type="button" className="rb-mf-act ghost" onClick={() => go('login')}>{fr ? 'Se connecter' : 'Sign in'}</button>
                <a className="rb-mf-act ghost" href={`https://wa.me/${CONTACT.whatsapp}`} target="_blank" rel="noopener noreferrer">{fr ? 'Écrire sur WhatsApp' : 'Write on WhatsApp'}</a>
              </span>
            )}
          </div>
        ))}
        <div className="rb-mf-chips">
          {FAQ[lang].filter((f) => f.id !== 'who' && !asked.has(f.question)).slice(0, msgs.length ? 3 : 6).map((f) => (
            <button key={f.id} type="button" onClick={() => ask(f.question, f)}>{f.question}</button>
          ))}
        </div>
      </div>
      <form className="rb-mf-form" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
        <input ref={input} value={text} maxLength={300} onChange={(e) => setText(e.target.value)}
          placeholder={fr ? 'Écris ta question…' : 'Write your question…'} aria-label={fr ? 'Ta question' : 'Your question'} />
        <button type="submit" disabled={!text.trim()} aria-label={fr ? 'Envoyer' : 'Send'}><Send className="w-4 h-4" /></button>
      </form>
    </div>
  );
};

/** Mansara flottante. `member` : vrai = discussion avec l'IA ; faux = visiteur, réponses prêtes. */
export const MansaraFloat: React.FC<{ lang: PreferredLanguage; member: boolean; onNavigate: (view: string, filter?: CourseTrack) => void }> = ({ lang, member, onNavigate }) => {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<string | undefined>(undefined);
  const openIt = () => {
    if (member) {
      setPending(store.get(PENDING_KEY) || undefined);
      store.del(PENDING_KEY);
      setOpen(true);
    } else setOpen((o) => !o);
  };
  const close = React.useCallback(() => setOpen(false), []);
  // Connexion ou déconnexion pendant que la fenêtre est ouverte : on repart de zéro
  useEffect(() => setOpen(false), [member]);
  return (
    <>
      {open && !member && <VisitorPanel key={lang} lang={lang} onNavigate={onNavigate} onClose={close} />}
      {open && member && (
        <Suspense fallback={null}>
          <MansaraChatDialog lang={lang} onClose={close} initialText={pending} />
        </Suspense>
      )}
      <MansaraBubble lang={lang} onOpen={openIt} expanded={open && !member} />
    </>
  );
};
