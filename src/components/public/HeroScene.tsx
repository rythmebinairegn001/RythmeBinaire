import React from 'react';
import { CheckCircle2, Lightbulb } from 'lucide-react';
import { PreferredLanguage } from '../../types/database';

/**
 * Scène 3D du haut de l'accueil : une fenêtre d'éditeur avec le tuteur IA qui donne un indice.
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
        {/* Fenêtre d'éditeur */}
        <div className="rb-win">
          <div className="rb-win-bar">
            <span style={{ background: '#ff5f57' }} />
            <span style={{ background: '#febc2e' }} />
            <span style={{ background: '#28c840' }} />
            <em>score.py</em>
          </div>
          <pre className="rb-code">
            <span className="ln">1</span><span className="k">score</span> <span className="o">=</span> <span className="n">0</span>{'\n'}
            <span className="ln">2</span><span className="k2">for</span> i <span className="k2">in</span> <span className="f">range</span>(<span className="n">3</span>):{'\n'}
            <span className="ln">3</span>{'    '}<span className="k">score</span> <span className="o">=</span> <span className="k">score</span> <span className="o">+</span> i{'\n'}
            <span className="ln err">4</span><span className="errline"><span className="f">print</span>(<span className="s">"Score :"</span>, <span className="wavy">scor</span>)</span>
          </pre>
          <div className="rb-win-out">
            <span>▶</span> NameError: name 'scor' is not defined
          </div>
        </div>

        {/* Bulle du tuteur IA */}
        <div className="rb-float rb-float-a">
          <div className="rb-bubble">
            <Lightbulb className="w-4 h-4" />
            <div>
              <b>{fr ? 'Indice 1 sur 4' : 'Hint 1 of 4'}</b>
              <span>{fr ? 'Il y a une erreur vers la ligne 4. Regarde le nom de la variable.' : 'There is an error around line 4. Look at the variable name.'}</span>
            </div>
          </div>
        </div>

        {/* Pastille de réussite */}
        <div className="rb-float rb-float-b">
          <div className="rb-badge3d">
            <CheckCircle2 className="w-4 h-4" />
            <span>{fr ? 'Exercice réussi' : 'Exercise passed'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
