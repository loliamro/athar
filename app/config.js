// Athar backend configuration.
// Leave both values empty to run in DEMO MODE: data stays in this browser and the app says so on screen.
// To go live, create a free Supabase project, run supabase/schema.sql, deploy supabase/functions/validate-seal,
// then paste the project URL and its *anon public* key here (docs/BACKEND.md). The anon key is designed to be public;
// access is enforced by the row-level security in schema.sql. Never put the service-role key in this file.
window.ATHAR_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: '',
};
