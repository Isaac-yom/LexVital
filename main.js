// =============================================
// LEXVITAL — MAIN JS
// =============================================

// ---- NAVBAR SCROLL ----
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar?.classList.toggle('scrolled', window.scrollY > 20);
});

// ---- HAMBURGER ----
(function initHamburger() {
  const btn  = document.getElementById('hamburger');
  const menu = document.getElementById('mobileMenu');
  if (!btn || !menu) return;

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = menu.classList.toggle('open');
    btn.classList.toggle('is-open', open);
  });

  menu.querySelectorAll('a').forEach(a =>
    a.addEventListener('click', () => {
      menu.classList.remove('open');
      btn.classList.remove('is-open');
    })
  );

  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target) && !btn.contains(e.target)) {
      menu.classList.remove('open');
      btn.classList.remove('is-open');
    }
  });
})();

// ---- TOAST ----
function showToast(msg, type = 'success') {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.className = `toast ${type}`;
  void t.offsetWidth;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3500);
}

// ---- FORMAT DATE ----
function formatDate(str) {
  return new Date(str).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' });
}

// ---- READ TIME ----
function readTime(content) {
  if (!content) return '3 min de lecture';
  return Math.ceil(content.split(/\s+/).length / 200) + ' min de lecture';
}

// ---- ICONES CATÉGORIES ----
const catIcons = {
  constitutionnel: 'fa-landmark',
  penal:           'fa-gavel',
  international:   'fa-globe',
  civil:           'fa-file-contract',
  numerique:       'fa-laptop-code',
  affaires:        'fa-building-columns',
  general:         'fa-book-open'
};

// ---- BUILD ARTICLE CARD ----
// Chaque card contient un bouton "Lire l'article" bien visible
function buildArticleCard(article) {
  const icon = catIcons[article.category] || 'fa-book-open';
  const url  = `article.html?slug=${article.slug}`;

  const card = document.createElement('article');
  card.className = 'article-card';
  card.innerHTML = `
    ${article.cover_url
      ? `<img src="${article.cover_url}" alt="${article.title}" class="article-card-img" loading="lazy">`
      : `<div class="article-card-img-placeholder"><i class="fa-solid ${icon}"></i></div>`
    }
    <div class="article-card-body">
      <span class="article-cat-tag">${article.category || 'Général'}</span>
      <h3 class="article-card-title">${article.title}</h3>
      ${article.excerpt ? `<p class="article-card-excerpt">${article.excerpt}</p>` : ''}
      <div class="article-card-footer">
        <div class="article-card-meta">
          <span class="article-card-date"><i class="fa-regular fa-calendar"></i> ${formatDate(article.created_at)}</span>
          <span class="article-card-read"><i class="fa-regular fa-clock"></i> ${readTime(article.content)}</span>
        </div>
        <a href="${url}" class="article-card-btn" onclick="event.stopPropagation()">
          Lire l'article <i class="fa-solid fa-arrow-right"></i>
        </a>
      </div>
    </div>`;

  // clic sur la card elle-même aussi
  card.addEventListener('click', () => { window.location.href = url; });
  return card;
}

window.LV = { showToast, formatDate, readTime, buildArticleCard, catIcons };