import React, { useState } from 'react';
import { Download, Trash2, ShieldAlert } from 'lucide-react';
import { PreferredLanguage } from '../../types/database';
import { supabase, isSupabaseConfigured, getSupabaseConfig } from '../../lib/supabase';

interface Props {
  userId: string;
  lang: PreferredLanguage;
}

// Tables que l'élève peut lire lui-même (règles de sécurité de la base) : utilisées pour l'export.
const EXPORT_TABLES: { table: string; col: string }[] = [
  { table: 'users', col: 'id' },
  { table: 'enrollments', col: 'user_id' },
  { table: 'lesson_progress', col: 'user_id' },
  { table: 'exercise_submissions', col: 'user_id' },
  { table: 'quiz_attempts', col: 'user_id' },
  { table: 'certificates', col: 'user_id' },
  { table: 'ai_hint_requests', col: 'user_id' },
  { table: 'notifications', col: 'user_id' },
];

/** « Mon compte » : télécharger ses données et supprimer son compte (replié par défaut). */
export const AccountPanel: React.FC<Props> = ({ userId, lang }) => {
  const fr = lang === 'fr';
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const exportData = async () => {
    setBusy(true);
    setError(null);
    try {
      const out: Record<string, unknown> = { exported_at: new Date().toISOString() };
      for (const { table, col } of EXPORT_TABLES) {
        const { data } = await supabase.from(table).select('*').eq(col, userId);
        out[table] = data ?? [];
      }
      const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'mes-donnees-rythmebinairegn.json';
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      setError(fr ? "L'export a échoué. Réessaie." : 'The export failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const deleteAccount = async () => {
    setBusy(true);
    setError(null);
    try {
      if (!isSupabaseConfigured()) throw new Error('config');
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error(fr ? 'Reconnecte-toi puis réessaie.' : 'Please sign in again and retry.');
      const { url } = getSupabaseConfig();
      const resp = await fetch(`${url.replace(/\/$/, '')}/functions/v1/delete-account`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ confirm: word }),
      });
      const payload = (await resp.json().catch(() => null)) as { error?: string } | null;
      if (!resp.ok) {
        if (resp.status === 404 && !payload) {
          throw new Error(fr ? "La suppression en ligne n'est pas encore activée : écris-nous pour supprimer ton compte." : 'Online deletion is not enabled yet: write to us to delete your account.');
        }
        throw new Error(payload?.error || (fr ? 'Une erreur est survenue. Réessaie.' : 'Something went wrong. Please try again.'));
      }
      try { localStorage.clear(); } catch { /* ignoré */ }
      await supabase.auth.signOut().catch(() => undefined);
      window.location.assign('/');
    } catch (e) {
      setError(e instanceof Error && e.message !== 'config' ? e.message : fr ? 'Impossible de joindre le serveur.' : 'Cannot reach the server.');
      setBusy(false);
    }
  };

  const expected = fr ? 'SUPPRIMER' : 'DELETE';
  return (
    <details id="account-panel" className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm group">
      <summary className="font-display text-lg font-bold text-slate-900 flex items-center gap-2 cursor-pointer select-none">
        <ShieldAlert className="w-5 h-5 text-slate-600" />
        {fr ? 'Mon compte et mes données' : 'My account and data'}
      </summary>
      <div className="mt-4 space-y-5">
        <div className="space-y-2">
          <p className="text-sm text-slate-700">
            {fr ? 'Télécharge une copie de tes données (progression, soumissions, résultats) dans un fichier.' : 'Download a copy of your data (progress, submissions, results) as a file.'}
          </p>
          <button type="button" onClick={exportData} disabled={busy} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60">
            <Download className="w-4 h-4" />
            {fr ? 'Télécharger mes données' : 'Download my data'}
          </button>
        </div>
        <div className="space-y-2 pt-4 border-t border-slate-200">
          <p className="text-sm text-slate-700">
            {fr
              ? 'Supprimer mon compte efface définitivement ta progression, tes soumissions, tes certificats et tes conversations avec Mansara AI. Cette action est irréversible.'
              : 'Deleting my account permanently erases your progress, submissions, certificates and Mansara AI conversations. This cannot be undone.'}
          </p>
          <label htmlFor="delete-confirm" className="block text-xs font-semibold text-slate-700">
            {fr ? `Pour confirmer, écris ${expected} :` : `To confirm, type ${expected}:`}
          </label>
          <input
            id="delete-confirm"
            value={word}
            onChange={(e) => setWord(e.target.value)}
            autoComplete="off"
            className="w-full max-w-xs px-3 py-2 text-sm rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/30"
          />
          <div>
            <button
              type="button"
              onClick={deleteAccount}
              disabled={busy || word.trim().toUpperCase() !== expected}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-700 text-white text-sm font-semibold hover:bg-red-800 disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" />
              {fr ? 'Supprimer définitivement mon compte' : 'Permanently delete my account'}
            </button>
          </div>
        </div>
        {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
      </div>
    </details>
  );
};
