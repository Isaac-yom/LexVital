// =============================================
// LEXVITAL — DASHBOARD JS
// =============================================

let deleteTargetId = null;

// ============================================
// AUTH GUARD — bloque l'accès si non connecté
// ============================================
(async function () {
  try {
    const { data: { session } } = await window.db.auth.getSession();
    if (!session) {
      window.location.replace('login.html');
      return;
    }
    initDashboard();
  } catch (e) {
    console.error('Auth guard error:', e);
    window.location.replace('login.html');
  }
})();

// ============================================
// INIT
// ============================================
function initDashboard() {
  const greet = document.getElementById('topbarGreeting');
  if (greet) greet.innerHTML = 'Bonjour, Emmanuel &nbsp;<i class="fa-solid fa-hand-wave" style="color:#D4A843"></i>';

  loadOverviewStats();
  loadChart('visitsChart', 7);
  loadTopPages();
  loadArticlesTable();
  loadVisitorStats();
  loadChart('visitsChart30', 30);
  loadReferrers();
  loadSubscribers();
}

// ============================================
// NAVIGATION TABS
// ============================================
document.querySelectorAll('.snav-item[data-tab]').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

function switchTab(tabId) {
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.snav-item[data-tab]').forEach(b => b.classList.remove('active'));
  const tab = document.getElementById('tab-' + tabId);
  const btn = document.querySelector(`.snav-item[data-tab="${tabId}"]`);
  if (tab) tab.classList.add('active');
  if (btn) btn.classList.add('active');
  // ferme sidebar sur mobile
  document.getElementById('sidebar').classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
window.switchTab = switchTab;

// ============================================
// SIDEBAR TOGGLE MOBILE
// ============================================
document.getElementById('sidebarToggle').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
});

// ============================================
// DÉCONNEXION
// ============================================
document.getElementById('logoutBtn').addEventListener('click', async () => {
  await window.db.auth.signOut();
  window.location.replace('login.html');
});

// ============================================
// STATS GLOBALES
// ============================================
async function loadOverviewStats() {
  const today = new Date().toISOString().split('T')[0];
  try {
    const [v, vt, a, s] = await Promise.all([
      window.db.from('page_visits').select('*', { count: 'exact', head: true }),
      window.db.from('page_visits').select('*', { count: 'exact', head: true }).gte('visited_at', today),
      window.db.from('articles').select('*', { count: 'exact', head: true }).eq('published', true),
      window.db.from('newsletter_subscribers').select('*', { count: 'exact', head: true }),
    ]);
    set('statTotalVisits', v.count  ?? 0);
    set('statTodayVisits', vt.count ?? 0);
    set('statArticles',    a.count  ?? 0);
    set('statSubscribers', s.count  ?? 0);
  } catch (e) { console.error('Stats:', e); }
}

function set(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = Number(val).toLocaleString('fr-FR');
}

// ============================================
// GRAPHIQUE VISITES
// ============================================
async function loadChart(containerId, days) {
  const box = document.getElementById(containerId);
  if (!box) return;

  const dates = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    dates.push(d.toISOString().split('T')[0]);
  }

  const { data } = await window.db.from('page_visits')
    .select('visited_at').gte('visited_at', dates[0] + 'T00:00:00');

  const counts = Object.fromEntries(dates.map(d => [d, 0]));
  (data || []).forEach(r => {
    const d = r.visited_at?.slice(0, 10);
    if (d && d in counts) counts[d]++;
  });

  const vals   = dates.map(d => counts[d]);
  const maxVal = Math.max(...vals, 1);

  box.innerHTML = dates.map((date, i) => {
    const v   = vals[i];
    const pct = Math.max((v / maxVal) * 100, 2).toFixed(1);
    const lbl = new Date(date).toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' });
    return `<div class="chart-bar-wrap">
      <span class="chart-bar-count">${v || ''}</span>
      <div class="chart-bar-outer">
        <div class="chart-bar" style="height:${pct}%" title="${v} visite(s) le ${lbl}"></div>
      </div>
      <span class="chart-bar-label">${lbl}</span>
    </div>`;
  }).join('');
}

// ============================================
// PAGES LES PLUS VISITÉES
// ============================================
async function loadTopPages() {
  const box = document.getElementById('topPagesList');
  if (!box) return;
  const { data } = await window.db.from('page_visits').select('page');
  if (!data?.length) { box.innerHTML = '<div class="list-loading">Aucune donnée</div>'; return; }
  const c = {};
  data.forEach(r => c[r.page] = (c[r.page] || 0) + 1);
  box.innerHTML = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 8)
    .map(([p, n]) => `<div class="top-page-item">
      <span class="top-page-path"><i class="fa-regular fa-file" style="margin-right:6px;opacity:.4"></i>${p || '/'}</span>
      <span class="top-page-count">${n.toLocaleString('fr-FR')}</span>
    </div>`).join('');
}

// ============================================
// STATS VISITEURS
// ============================================
async function loadVisitorStats() {
  try {
    const now = new Date();
    const d7  = new Date(now); d7.setDate(d7.getDate() - 7);
    const d30 = new Date(now); d30.setDate(d30.getDate() - 30);
    const [r7, r30, rAll] = await Promise.all([
      window.db.from('page_visits').select('*', { count: 'exact', head: true }).gte('visited_at', d7.toISOString()),
      window.db.from('page_visits').select('*', { count: 'exact', head: true }).gte('visited_at', d30.toISOString()),
      window.db.from('page_visits').select('*', { count: 'exact', head: true }),
    ]);
    set('v7days',  r7.count  ?? 0);
    set('v30days', r30.count ?? 0);
    set('vAllTime',rAll.count?? 0);
    set('vAvgDay', Math.round((r30.count ?? 0) / 30));
  } catch (e) { console.error('Visitor stats:', e); }
}

// ============================================
// SOURCES DE TRAFIC
// ============================================
async function loadReferrers() {
  const box = document.getElementById('referrersList');
  if (!box) return;
  const { data } = await window.db.from('page_visits').select('referrer');
  if (!data?.length) { box.innerHTML = '<div class="list-loading">Aucune donnée</div>'; return; }
  const c = {};
  data.forEach(r => {
    const ref = r.referrer || 'direct';
    let label = ref;
    try { if (ref !== 'direct') label = new URL(ref).hostname; } catch {}
    c[label] = (c[label] || 0) + 1;
  });
  box.innerHTML = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 10)
    .map(([ref, n]) => `<div class="top-page-item">
      <span class="top-page-path">${ref}</span>
      <span class="top-page-count">${n.toLocaleString('fr-FR')}</span>
    </div>`).join('');
}

// ============================================
// TABLE ARTICLES
// ============================================
async function loadArticlesTable() {
  const box = document.getElementById('articlesTableWrap');
  if (!box) return;
  const { data, error } = await window.db.from('articles').select('*').order('created_at', { ascending: false });
  if (error || !data?.length) {
    box.innerHTML = '<div class="list-loading">Aucun article. Créez votre premier article !</div>';
    return;
  }
  box.innerHTML = `
    <table class="articles-table">
      <thead><tr>
        <th>Titre</th><th>Catégorie</th><th>Statut</th><th>Vues</th><th>Date</th><th>Actions</th>
      </tr></thead>
      <tbody>
        ${data.map(a => `
        <tr>
          <td class="art-title-cell">${a.title}</td>
          <td style="color:rgba(255,255,255,.45);font-size:.82rem">${a.category || '—'}</td>
          <td><span class="art-status ${a.published ? 'published' : 'draft'}">
            <i class="fa-solid fa-circle" style="font-size:.4rem;vertical-align:middle;margin-right:4px"></i>
            ${a.published ? 'Publié' : 'Brouillon'}
          </span></td>
          <td style="color:#D4A843;font-weight:600">${a.views || 0}</td>
          <td>${window.LV.formatDate(a.created_at)}</td>
          <td>
            <div class="art-actions">
              ${a.published
                ? `<a href="article.html?slug=${a.slug}" target="_blank" class="btn-table-view" title="Voir en ligne"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>`
                : ''}
              <button class="btn-table-edit" onclick="editArticle('${a.id}')"><i class="fa-solid fa-pen"></i> Modifier</button>
              <button class="btn-table-del"  onclick="promptDelete('${a.id}')"><i class="fa-solid fa-trash"></i> Supprimer</button>
            </div>
          </td>
        </tr>`).join('')}
      </tbody>
    </table>`;
}

// ============================================
// FORMULAIRE ARTICLE
// ============================================
document.getElementById('articleForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('saveArticleBtn');
  const orig = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Enregistrement...';

  const id    = document.getElementById('editArticleId').value;
  const title = document.getElementById('artTitle').value.trim();

  const payload = {
    title,
    category:   document.getElementById('artCategory').value,
    cover_url:  document.getElementById('artCover').value.trim() || null,
    excerpt:    document.getElementById('artExcerpt').value.trim(),
    content:    document.getElementById('artContent').value,
    published:  document.getElementById('artPublished').checked,
    updated_at: new Date().toISOString(),
  };

  if (!id) {
    payload.slug = title.toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-')
      + '-' + Date.now();
  }

  try {
    const { error } = id
      ? await window.db.from('articles').update(payload).eq('id', id)
      : await window.db.from('articles').insert(payload);
    if (error) throw error;
    window.LV.showToast(id ? '✓ Article mis à jour !' : '✓ Article créé !', 'success');
    clearForm();
    await loadArticlesTable();
    switchTab('articles');
  } catch (err) {
    window.LV.showToast('Erreur : ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = orig;
  }
});

function clearForm() {
  document.getElementById('editArticleId').value  = '';
  document.getElementById('artTitle').value       = '';
  document.getElementById('artCategory').value    = 'general';
  document.getElementById('artCover').value       = '';
  document.getElementById('artExcerpt').value     = '';
  document.getElementById('artContent').value     = '';
  document.getElementById('artPublished').checked = false;
  document.getElementById('articleFormTitle').textContent = 'Nouvel article';
  // reset editor tabs
  document.getElementById('artContent').style.display = '';
  document.getElementById('artPreview').style.display  = 'none';
  document.getElementById('editTabBtn').classList.add('active');
  document.getElementById('previewTabBtn').classList.remove('active');
}
document.getElementById('clearFormBtn').addEventListener('click', () => { clearForm(); switchTab('articles'); });

async function editArticle(id) {
  const { data: a, error } = await window.db.from('articles').select('*').eq('id', id).single();
  if (error || !a) { window.LV.showToast('Impossible de charger l\'article', 'error'); return; }
  document.getElementById('editArticleId').value  = a.id;
  document.getElementById('artTitle').value       = a.title;
  document.getElementById('artCategory').value    = a.category || 'general';
  document.getElementById('artCover').value       = a.cover_url || '';
  document.getElementById('artExcerpt').value     = a.excerpt  || '';
  document.getElementById('artContent').value     = a.content  || '';
  document.getElementById('artPublished').checked = a.published;
  document.getElementById('articleFormTitle').textContent = 'Modifier l\'article';
  switchTab('new-article');
}
window.editArticle = editArticle;

// ============================================
// APERÇU MARKDOWN
// ============================================
document.getElementById('editTabBtn').addEventListener('click', () => {
  document.getElementById('artContent').style.display = '';
  document.getElementById('artPreview').style.display  = 'none';
  document.getElementById('editTabBtn').classList.add('active');
  document.getElementById('previewTabBtn').classList.remove('active');
});
document.getElementById('previewTabBtn').addEventListener('click', () => {
  const txt = document.getElementById('artContent').value;
  document.getElementById('artPreview').innerHTML = marked.parse(txt || '*Rien à prévisualiser...*');
  document.getElementById('artContent').style.display = 'none';
  document.getElementById('artPreview').style.display  = '';
  document.getElementById('previewTabBtn').classList.add('active');
  document.getElementById('editTabBtn').classList.remove('active');
});

// ============================================
// SUPPRESSION
// ============================================
function promptDelete(id) {
  deleteTargetId = id;
  document.getElementById('deleteModal').style.display = 'flex';
}
window.promptDelete = promptDelete;

document.getElementById('cancelDelete').addEventListener('click', () => {
  document.getElementById('deleteModal').style.display = 'none';
  deleteTargetId = null;
});

document.getElementById('confirmDelete').addEventListener('click', async () => {
  if (!deleteTargetId) return;
  const btn = document.getElementById('confirmDelete');
  btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i>';
  btn.disabled = true;

  const { error } = await window.db.from('articles').delete().eq('id', deleteTargetId);

  document.getElementById('deleteModal').style.display = 'none';
  deleteTargetId = null;
  btn.innerHTML = '<i class="fa-solid fa-trash"></i> Supprimer';
  btn.disabled = false;

  if (error) window.LV.showToast('Erreur lors de la suppression', 'error');
  else { window.LV.showToast('Article supprimé.', 'success'); await loadArticlesTable(); }
});

// ============================================
// NEWSLETTER
// ============================================
async function loadSubscribers() {
  const box = document.getElementById('subscribersList');
  if (!box) return;
  const { data, error } = await window.db.from('newsletter_subscribers').select('*').order('subscribed_at', { ascending: false });
  if (error || !data?.length) { box.innerHTML = '<div class="list-loading">Aucun abonné pour l\'instant.</div>'; return; }

  box.innerHTML = `
    <table class="sub-table">
      <thead><tr><th>#</th><th>Email</th><th>Date</th></tr></thead>
      <tbody>
        ${data.map((s, i) => `<tr>
          <td style="color:rgba(255,255,255,.3)">${i + 1}</td>
          <td><i class="fa-regular fa-envelope" style="color:#D4A843;opacity:.7;margin-right:6px"></i>${s.email}</td>
          <td>${window.LV.formatDate(s.subscribed_at)}</td>
        </tr>`).join('')}
      </tbody>
    </table>`;
  window._subs = data;
}

document.getElementById('exportNlBtn').addEventListener('click', () => {
  const data = window._subs || [];
  if (!data.length) { window.LV.showToast('Aucune donnée', 'error'); return; }
  const csv = 'Email,Date\n' + data.map(s => `${s.email},${s.subscribed_at}`).join('\n');
  const a = document.createElement('a');
  a.href     = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = 'abonnes-lexvital.csv';
  a.click();
  URL.revokeObjectURL(a.href);
  window.LV.showToast('Export téléchargé !', 'success');
});