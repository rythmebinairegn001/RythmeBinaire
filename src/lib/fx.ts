import { useCallback, useEffect, useState } from 'react';

/**
 * Effets visuels adaptatifs.
 *  - « full » : flou verre, 3D, animations
 *  - « lite » : rien de coûteux (pas de flou, pas de 3D, pas d'animation continue)
 * Choisi automatiquement selon l'appareil et la connexion, avec un bouton pour forcer.
 * Le mode est écrit sur <html data-fx="full|lite"> : tout le CSS s'y appuie.
 */
export type FxMode = 'full' | 'lite';
type Preference = FxMode | 'auto';

const KEY = 'rb_fx';

function readPreference(): Preference {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === 'full' || v === 'lite' ? v : 'auto';
  } catch {
    return 'auto';
  }
}

/** Décision automatique : on reste léger au moindre doute. */
function autoMode(): FxMode {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'lite';
    const nav = navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
      deviceMemory?: number;
    };
    if (nav.connection?.saveData) return 'lite';
    if (nav.connection?.effectiveType && /(^|-)(2g|3g)$/.test(nav.connection.effectiveType)) return 'lite';
    if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) return 'lite';
    if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2) return 'lite';
  } catch {
    return 'lite';
  }
  return 'full';
}

export function currentFx(): FxMode {
  const pref = readPreference();
  return pref === 'auto' ? autoMode() : pref;
}

function apply(mode: FxMode) {
  document.documentElement.setAttribute('data-fx', mode);
}

/** À appeler une fois au démarrage (avant le rendu) pour éviter tout clignotement. */
export function initFx() {
  apply(currentFx());
}

/** Hook : mode courant + bascule manuelle (mémorisée sur l'appareil). */
export function useFx() {
  const [mode, setMode] = useState<FxMode>(() => currentFx());
  useEffect(() => apply(mode), [mode]);
  const toggle = useCallback(() => {
    const next: FxMode = mode === 'full' ? 'lite' : 'full';
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      /* préférence d'affichage seulement */
    }
    setMode(next);
  }, [mode]);
  return { mode, toggle };
}
