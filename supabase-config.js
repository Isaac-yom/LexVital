// =============================================
// LEXVITAL — SUPABASE CONFIG
// =============================================

const SUPABASE_URL      = 'https://afcsuyeqslvwqnxgnqxa.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFmY3N1eWVxc2x2d3FueGducXhhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYyNzI2NTcsImV4cCI6MjA5MTg0ODY1N30.TxmT0R6aC45fKDudZGzw6YzA4TQ9lRulPDTEH-HVFRI';


const { createClient } = supabase;

// Vérification de la clé avant d'initialiser
if (!SUPABASE_ANON_KEY || SUPABASE_ANON_KEY.startsWith('REMPLACEZ') || SUPABASE_ANON_KEY.startsWith('sb_publishable')) {
  console.error('SUPABASE : Clé anon invalide. Allez sur supabase.com > Settings > API et copiez la clé "anon public".');
}

window.db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
