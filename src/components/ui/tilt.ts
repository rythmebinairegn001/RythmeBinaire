import type React from 'react';

/**
 * Inclinaison 3D d'une carte qui suit la souris + reflet lumineux.
 * Usage : <div className="rb-tilt …" {...tiltHandlers}>
 * Actif seulement en mode effets « full » et avec une vraie souris (pas au toucher).
 */
function reset(el: HTMLElement) {
  el.style.setProperty('--rx', '0deg');
  el.style.setProperty('--ry', '0deg');
}

export const tiltHandlers = {
  onPointerMove(e: React.PointerEvent<HTMLElement>) {
    if (e.pointerType !== 'mouse' || document.documentElement.getAttribute('data-fx') !== 'full') return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ry', `${((x - 0.5) * 9).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${((0.5 - y) * 7).toFixed(2)}deg`);
    el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
  },
  onPointerLeave(e: React.PointerEvent<HTMLElement>) {
    reset(e.currentTarget);
  },
};
