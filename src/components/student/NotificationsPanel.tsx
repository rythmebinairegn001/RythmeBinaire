import React, { useCallback, useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { PreferredLanguage } from '../../types/database';
import { AppNotification, listMyNotifications, loadEmailPref, markRead, setEmailPref, timeAgo, unreadCount } from '../../services/notificationService';

/** Mettre à true le jour où l'envoi d'e-mails est branché (clé RESEND_API_KEY dans Supabase). */
const EMAILS_READY = false;

/** Rappels automatiques : un seul suffit, et ils ne concernent que l'élève. */
const REMINDERS = ['inactive', 'not_started'];

export function tidyNotifications(items: AppNotification[], forTeacher = false): AppNotification[] {
  let seen = false;
  return items.filter((n) => {
    if (!REMINDERS.includes(n.kind)) return true;
    if (forTeacher || seen) return false;
    seen = true;
    return true;
  });
}

/** Affichage pur (testable). */
export const NotificationsView: React.FC<{
  lang: PreferredLanguage;
  items: AppNotification[];
  emailOn: boolean;
  canEmail: boolean;
  onMarkAll: () => void;
  onToggleEmail: (v: boolean) => void;
  now?: Date;
}> = ({ lang, items, emailOn, canEmail, onMarkAll, onToggleEmail, now = new Date() }) => {
  const fr = lang === 'fr';
  const unread = unreadCount(items);
  const [showAll, setShowAll] = useState(false);
  return (
    <section id="notifications-panel" className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-3" aria-label="Notifications">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
          <Bell className="w-5 h-5 text-emerald-600" />
          Notifications
          {unread > 0 && <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[11px]">{unread}</span>}
        </h2>
        {unread > 0 && (
          <button type="button" className="text-xs font-semibold underline text-slate-600" onClick={onMarkAll}>
            {fr ? 'Tout marquer comme lu' : 'Mark all as read'}
          </button>
        )}
      </div>
      <ul className="space-y-2">
        {(showAll ? items.slice(0, 20) : items.slice(0, 3)).map((n) => (
          <li
            key={n.id}
            className={`rounded-xl border px-3 py-2 text-sm ${
              n.read_at
                ? 'bg-[var(--color-card-bg)] border-[var(--color-card-border)] text-[var(--color-text-muted)]'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-100'
            }`}
          >
            <div className="flex justify-between gap-3">
              <span className="font-semibold">{n.title}</span>
              <span className="text-[11px] text-[var(--color-text-subtle)] shrink-0">{timeAgo(n.created_at, lang, now)}</span>
            </div>
            {n.body && <p className="text-xs mt-0.5 whitespace-pre-wrap break-words">{n.body}</p>}
          </li>
        ))}
      </ul>
      {items.length > 3 && (
        <button type="button" className="text-xs font-semibold underline text-slate-600" aria-expanded={showAll} onClick={() => setShowAll((v) => !v)}>
          {showAll ? (fr ? 'Voir moins' : 'Show less') : fr ? `Voir les ${items.length - 3} autres` : `Show ${items.length - 3} more`}
        </button>
      )}
      {canEmail && (
        <label className="flex items-center gap-2 text-xs text-slate-600">
          <input type="checkbox" checked={emailOn} onChange={(e) => onToggleEmail(e.target.checked)} />
          {fr ? 'Recevoir aussi mes notifications par e-mail' : 'Also receive my notifications by e-mail'}
        </label>
      )}
    </section>
  );
};

/**
 * Panneau de notifications du tableau de bord. Caché s'il n'y a rien à montrer ou si le script SQL
 * n'est pas exécuté. Se met à jour toutes les 2 minutes (léger) et au retour sur l'onglet.
 */
export const NotificationsPanel: React.FC<{ userId: string; lang: PreferredLanguage; hasEmail?: boolean; forTeacher?: boolean }> = ({ userId, lang, hasEmail = true, forTeacher = false }) => {
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [emailOn, setEmailOn] = useState(true);

  const load = useCallback(async () => setItems(await listMyNotifications(userId)), [userId]);

  useEffect(() => {
    load();
    loadEmailPref(userId).then(setEmailOn);
    const timer = setInterval(load, 120_000);
    const onVisible = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [userId, load]);

  const shown = tidyNotifications(items || [], forTeacher);
  if (!items || shown.length === 0) return null;
  return (
    <NotificationsView
      lang={lang}
      items={shown}
      emailOn={emailOn}
      canEmail={EMAILS_READY && hasEmail}
      onMarkAll={async () => {
        const ids = items.filter((n) => !n.read_at).map((n) => n.id);
        try {
          await markRead(ids);
        } catch {
          /* pas grave : on réessaiera au prochain clic */
        }
        await load();
      }}
      onToggleEmail={async (v) => {
        setEmailOn(v);
        try {
          await setEmailPref(userId, v);
        } catch {
          setEmailOn(!v);
        }
      }}
    />
  );
};
