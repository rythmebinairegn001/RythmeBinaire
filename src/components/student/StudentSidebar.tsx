import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronsLeft, ChevronsRight } from 'lucide-react';

/**
 * Menu latéral de l'espace élève.
 *  - Une petite lanterne « éclaire » la rubrique en cours de lecture (elle glisse en mode effets complets).
 *  - Repliable en icônes (choix mémorisé sur l'appareil).
 *  - Les rubriques sans contenu (ex : pas de classe, compte enfant) disparaissent d'elles-mêmes.
 * Ordinateur d'abord : masqué sous 1024 px de large.
 */
export interface SidebarItem {
  id: string; // id de l'élément de la page vers lequel on défile
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const KEY = 'rb_side_collapsed';

export const StudentSidebar: React.FC<{ items: SidebarItem[]; lang: 'fr' | 'en' }> = ({ items, lang }) => {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(KEY) === '1';
    } catch {
      return false;
    }
  });
  const [visible, setVisible] = useState<string[]>(items.map((i) => i.id));
  const [active, setActive] = useState<string>(items[0]?.id ?? '');
  const listRef = useRef<HTMLUListElement>(null);
  const [lanternY, setLanternY] = useState(0);

  // Rubriques réellement présentes (hauteur > 0), mises à jour quand la page change
  useEffect(() => {
    const check = () =>
      setVisible(items.filter((i) => (document.getElementById(i.id)?.offsetHeight ?? 0) > 4).map((i) => i.id));
    check();
    const mo = new MutationObserver(check);
    const root = document.getElementById('student-dashboard');
    if (root) mo.observe(root, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [items]);

  // Rubrique en cours de lecture
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    if (!els.length || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items, visible]);

  // Position de la lanterne = position de la rubrique active dans la liste
  useLayoutEffect(() => {
    const li = listRef.current?.querySelector<HTMLElement>(`[data-side-id="${active}"]`);
    if (li) setLanternY(li.offsetTop + li.offsetHeight / 2);
  }, [active, visible, collapsed]);

  const go = (id: string) => {
    const lite = document.documentElement.getAttribute('data-fx') === 'lite';
    document.getElementById(id)?.scrollIntoView({ behavior: lite ? 'auto' : 'smooth', block: 'start' });
    setActive(id);
  };

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      window.localStorage.setItem(KEY, next ? '1' : '0');
    } catch {
      /* préférence d'affichage seulement */
    }
  };

  const fr = lang === 'fr';
  return (
    <aside
      id="student-sidebar"
      aria-label={fr ? 'Navigation de mon espace' : 'My space navigation'}
      className={`rb-side hidden lg:block ${collapsed ? 'rb-side-collapsed' : ''}`}
    >
      <div className="rb-side-inner">
        <ul ref={listRef} className="rb-side-list">
          <svg className="rb-side-lantern" style={{ transform: `translateY(${lanternY - 14}px)` }} viewBox="0 0 24 28" aria-hidden="true">
            <path d="M12 1v4" stroke="#94a3b8" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M7 6h10l1.5 3h-13z" fill="#475569" />
            <rect x="6" y="9" width="12" height="14" rx="3" fill="#fbbf24" fillOpacity="0.35" stroke="#e2e8f0" strokeWidth="1.4" />
            <ellipse className="rb-side-flame" cx="12" cy="16" rx="2.4" ry="4" fill="#ffd166" />
            <rect x="5.5" y="23" width="13" height="3" rx="1.2" fill="#475569" />
          </svg>
          {items
            .filter((i) => visible.includes(i.id))
            .map((i) => {
              const Icon = i.icon;
              const isActive = active === i.id;
              return (
                <li key={i.id} data-side-id={i.id}>
                  <button
                    type="button"
                    onClick={() => go(i.id)}
                    aria-current={isActive ? 'true' : undefined}
                    title={collapsed ? i.label : undefined}
                    className={`rb-side-item ${isActive ? 'is-active' : ''}`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="rb-side-label">{i.label}</span>
                  </button>
                </li>
              );
            })}
        </ul>
        <button
          type="button"
          onClick={toggle}
          className="rb-side-toggle"
          aria-label={collapsed ? (fr ? 'Déplier le menu' : 'Expand menu') : fr ? 'Replier le menu' : 'Collapse menu'}
          aria-pressed={collapsed}
        >
          {collapsed ? <ChevronsRight className="w-4 h-4" /> : <ChevronsLeft className="w-4 h-4" />}
          <span className="rb-side-label">{fr ? 'Replier' : 'Collapse'}</span>
        </button>
      </div>
    </aside>
  );
};
