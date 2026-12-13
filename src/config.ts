// Connexion à Supabase.
// La clé "publishable" est faite pour être visible dans une application web :
// la sécurité des données repose sur les règles d'accès de la base (voir supabase/schema.sql).
// On peut les remplacer par des variables d'environnement Vercel si besoin.

export const SUPABASE_URL: string =
  import.meta.env.VITE_SUPABASE_URL ?? 'https://hoeseagckitmelcskhxk.supabase.co';

export const SUPABASE_PUBLISHABLE_KEY: string =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_HhW84FhI9rwIEtKf_9rfyw_6L5GEMhM';
