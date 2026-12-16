import { useCallback, useRef } from 'react';

/**
 * Inclinaison 3D qui suit la souris, à poser sur un élément avec la classe CSS `rb-tilt`
 * (définie dans modern.css). Ne fait que mettre à jour 4 variables CSS par frame
 * (--rx, --ry, --mx, --my) : coût quasi nul, et sans aucun effet visuel en mode
 * « lite » (connexion/appareil faible) puisque modern.css y force `transform: none`.
 *
 * Usage :
 *   const tilt = useTilt3D();
 *   <div className="rb-tilt" {...tilt}>...</div>
 */
export function useTilt3D(maxDeg = 7) {
  const lastFrame = useRef<number | null>(null);

  const onMouseMove = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      const el = e.currentTarget;
      const clientX = e.clientX;
      const clientY = e.clientY;
      if (lastFrame.current !== null) cancelAnimationFrame(lastFrame.current);
      lastFrame.current = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        const px = (clientX - rect.left) / rect.width; // 0..1
        const py = (clientY - rect.top) / rect.height; // 0..1
        const ry = (px - 0.5) * 2 * maxDeg; // rotation Y suit la position horizontale
        const rx = (0.5 - py) * 2 * maxDeg; // rotation X suit la position verticale (inversée)
        el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
        el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
        el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      });
    },
    [maxDeg]
  );

  const onMouseLeave = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--mx', '50%');
    el.style.setProperty('--my', '50%');
  }, []);

  return { onMouseMove, onMouseLeave };
}

/**
 * Version sans hook, pour poser l'inclinaison 3D sur une liste d'éléments générée par
 * un `.map()` (les hooks ne peuvent pas être appelés dans une boucle). Mêmes variables
 * CSS, même coût quasi nul.
 */
export function tilt3DHandlers(maxDeg = 7) {
  return {
    onMouseMove: (e: React.MouseEvent<HTMLElement>) => {
      const el = e.currentTarget;
      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const ry = (px - 0.5) * 2 * maxDeg;
      const rx = (0.5 - py) * 2 * maxDeg;
      el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
      el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    },
    onMouseLeave: (e: React.MouseEvent<HTMLElement>) => {
      const el = e.currentTarget;
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--mx', '50%');
      el.style.setProperty('--my', '50%');
    },
  };
}
