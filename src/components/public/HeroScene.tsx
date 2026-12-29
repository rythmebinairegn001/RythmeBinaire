import React from 'react';
import { Check, CheckCircle2, Lightbulb, X } from 'lucide-react';
import { PreferredLanguage } from '../../types/database';

/**
 * Scène 3D du haut de l'accueil : un atelier où l'élève écrit une demande à l'IA et reçoit une correction.
 * 100 % HTML/CSS (aucune image, aucune bibliothèque 3D) : quelques Ko seulement.
 * En mode effets « lite », la scène reste affichée mais à plat, sans mouvement.
 */
export const HeroScene: React.FC<{ lang: PreferredLanguage }> = ({ lang }) => {
  const fr = lang === 'fr';

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || document.documentElement.getAttribute('data-fx') !== 'full') return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    e.currentTarget.style.setProperty('--sy', `${(x * 10).toFixed(2)}deg`);
    e.currentTarget.style.setProperty('--sx', `${(-y * 8).toFixed(2)}deg`);
  };
  const onLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty('--sy', '0deg');
    e.currentTarget.style.setProperty('--sx', '0deg');
  };

  return (
    <div className="rb-scene" onPointerMove={onMove} onPointerLeave={onLeave} aria-hidden="true">
      <div className="rb-stage">
        {/* Atelier : la demande de l'élève, puis les points vérifiés */}
        <div className="rb-win">
          <div className="rb-win-bar">
            <span style={{ background: '#ff5f57' }} />
            <span style={{ background: '#febc2e' }} />
            <span style={{ background: '#28c840' }} />
            <em>{fr ? 'Atelier : écrire à un client' : 'Workshop: writing to a customer'}</em>
          </div>
          <div className="rb-ask">
            <b>{fr ? 'Ta demande à l’IA' : 'Your request to the AI'}</b>
            <p>
              {fr
                ? '« Écris un message WhatsApp poli à une cliente. Sa robe est prête, elle peut passer avant 18 h. »'
                : '“Write a polite WhatsApp message to a customer. Her dress is ready, she can come before 6 pm.”'}
            </p>
          </div>
          <ul className="rb-checks">
            <li className="ok"><Check className="w-3.5 h-3.5" />{fr ? 'À qui tu écris' : 'Who you are writing to'}</li>
            <li className="ok"><Check className="w-3.5 h-3.5" />{fr ? 'Ce que tu veux dire' : 'What you want to say'}</li>
            <li className="ok"><Check className="w-3.5 h-3.5" />{fr ? 'Le ton' : 'The tone'}</li>
            <li className="ko"><X className="w-3.5 h-3.5" />{fr ? 'La longueur du message' : 'The length of the message'}</li>
          </ul>
        </div>

        {/* Conseil de Mansara */}
        <div className="rb-float rb-float-a">
          <div className="rb-bubble">
            <Lightbulb className="w-4 h-4" />
            <div>
              <b>{fr ? 'Conseil de Mansara' : 'Mansara’s tip'}</b>
              <span>{fr ? 'Presque ! Dis-lui aussi combien de lignes tu veux.' : 'Almost! Also say how many lines you want.'}</span>
            </div>
          </div>
        </div>

        {/* Pastille de progression */}
        <div className="rb-float rb-float-b">
          <div className="rb-badge3d">
            <CheckCircle2 className="w-4 h-4" />
            <span>{fr ? '3 points sur 4' : '3 out of 4'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
