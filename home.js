// =============================================
// LEXVITAL — HOME JS
// =============================================

// ---- LOAD LATEST ARTICLES ----
async function loadHomeArticles() {
  const container = document.getElementById('homeArticles');
  if (!container) return;

  const { data: articles, error } = await window.db
    .from('articles')
    .select('*')
    .eq('published', true)
    .order('created_at', { ascending: false })
    .limit(3);

  container.innerHTML = '';

  if (error || !articles?.length) {
    container.innerHTML = `
      <div style="grid-column:span 3; text-align:center; padding: 60px 0; color: var(--text-3);">
        <div style="font-size:2rem; margin-bottom:12px;"><i class="fa-regular fa-folder-open" style="font-size:2rem;color:var(--text-3)"></i></div>
        <p style="font-family: var(--font-ui);">Les premiers articles arrivent bientôt...</p>
      </div>
    `;
    return;
  }

  articles.forEach(article => {
    container.appendChild(window.LV.buildArticleCard(article));
  });
}

// ---- NEWSLETTER ----
document.getElementById('newsletterForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('nlEmail').value;
  const msgEl = document.getElementById('nlMsg');
  const btn = e.target.querySelector('button');
  
  btn.disabled = true;
  btn.textContent = '...';

  const { error } = await window.db
    .from('newsletter_subscribers')
    .insert({ email });

  btn.disabled = false;
  btn.textContent = 'S\'abonner';

  if (error) {
    if (error.code === '23505') {
      msgEl.style.color = 'var(--text-3)';
      msgEl.textContent = 'Vous êtes déjà abonné(e) !';
    } else {
      msgEl.style.color = 'var(--error)';
      msgEl.textContent = 'Une erreur est survenue. Réessayez.';
    }
  } else {
    msgEl.style.color = 'var(--success)';
    msgEl.textContent = '✓ Inscription confirmée. Merci !';
    e.target.reset();
  }
});

// ---- INIT ----
loadHomeArticles();

// ---- INTERSECTION OBSERVER for fade-in ----
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.cat-card, .article-card, .section-header').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(20px)';
  el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
  observer.observe(el);
});