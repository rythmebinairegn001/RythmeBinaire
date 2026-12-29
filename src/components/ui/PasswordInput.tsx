import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { PreferredLanguage } from '../../types/database';

/**
 * Champ de mot de passe avec l'œil pour afficher / masquer.
 * À placer dans un conteneur `relative`. Masqué par défaut, et remasqué à l'envoi du formulaire
 * (sinon le navigateur ne propose pas toujours d'enregistrer le mot de passe).
 */
export const PasswordInput: React.FC<
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & { lang: PreferredLanguage }
> = ({ lang, className = '', ...props }) => {
  const [shown, setShown] = useState(false);
  const ref = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    const form = ref.current?.form;
    const hide = () => setShown(false);
    form?.addEventListener('submit', hide);
    return () => form?.removeEventListener('submit', hide);
  }, []);
  const label = shown
    ? lang === 'fr' ? 'Masquer le mot de passe' : 'Hide password'
    : lang === 'fr' ? 'Afficher le mot de passe' : 'Show password';
  return (
    <>
      <input
        {...props}
        ref={ref}
        type={shown ? 'text' : 'password'}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={className.replace(/\bpr-4\b/, 'pr-12')}
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={label}
        title={label}
        className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-emerald-500"
      >
        {shown ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
      </button>
    </>
  );
};
