// =============================================
// LEXVITAL — VISIT TRACKER
// Enregistre chaque visite dans Supabase
// =============================================

(async function trackVisit() {
  try {
    // Eviter de tracker les admins connectés
    const { data: { session } } = await window.db.auth.getSession();
    if (session) return; // Admin, pas de tracking

    const page = window.location.pathname + window.location.search;
    const referrer = document.referrer || 'direct';
    const userAgent = navigator.userAgent;

    // Hash simple de l'IP côté client (pour dédupliquer sans stocker l'IP)
    const ipHash = await generateVisitorHash();

    await window.db.from('page_visits').insert({
      page: page,
      referrer: referrer,
      user_agent: userAgent,
      ip_hash: ipHash,
      visited_at: new Date().toISOString()
    });
  } catch (err) {
    // Silencieux - le tracking ne doit jamais bloquer l'UX
    console.debug('Tracker:', err.message);
  }
})();

// Génère un hash unique basé sur les caractéristiques du navigateur
async function generateVisitorHash() {
  const components = [
    navigator.userAgent,
    navigator.language,
    screen.width + 'x' + screen.height,
    new Date().toDateString() // Expire chaque jour
  ].join('|');
  
  const encoder = new TextEncoder();
  const data = encoder.encode(components);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}