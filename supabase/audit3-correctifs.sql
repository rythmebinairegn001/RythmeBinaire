-- Audit de sécurité n°3 : appliqué dans Supabase le 24/12/2026 (relançable sans risque).
-- Un seul indice par élève, exercice et niveau : des demandes simultanées ne peuvent plus sauter à la solution.
create unique index if not exists ai_hint_requests_one_per_level
  on public.ai_hint_requests (user_id, exercise_id, hint_level);
