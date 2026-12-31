/* ============================================================
   CUISINE CARITATIVE — Contenu du site piloté par l'admin
   Affiche sur les pages publiques : statistiques, galerie « Nos actions »,
   blog, À propos, contacts, réseaux sociaux, pied de page, images
   personnalisées. Le HTML statique reste en secours si une donnée manque.
   Ce script est chargé en fin de <body> : on rend tout immédiatement,
   avant le DOMContentLoaded de main.js (compteurs animés notamment).
   ============================================================ */
function ccRendreSite(){
  if(typeof ccStore === 'undefined') return;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const $ = (id) => document.getElementById(id);
  const num = (v) => { const n = Number(String(v).replace(/[\s\u202f]/g, '')); return isFinite(n) ? n : 0; };
  // Refuse les liens javascript: & co ; accepte http(s), tel, mailto, ancres et chemins relatifs
  const safeUrl = (u) => {
    const v = String(u || '').trim();
    if(!v) return '#';
    if(/^(https?:|tel:|mailto:|#|\/|\.\/|\.\.\/)/i.test(v) || !/^[a-z][a-z0-9+.-]*:/i.test(v)) return v;
    return '#';
  };

  const SOCIAL_ICONS = {
    whatsapp:'M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 20zm4.4-6c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1-.2.2-.6.8-.8 1-.1.2-.3.2-.5.1-1.3-.6-2.1-1.1-3-2.6-.2-.4.2-.3.6-1.1.1-.2 0-.3 0-.5l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.5.1-.7.3-.2.2-.9.9-.9 2.2s1 2.6 1.1 2.7c.1.2 2 3 4.7 4.2.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.5-.1 1.4-.6 1.6-1.1.2-.5.2-1 .1-1.1-.1-.1-.2-.2-.4-.3z',
    facebook:'M13.5 21v-8h2.7l.4-3.1h-3.1V8c0-.9.3-1.5 1.6-1.5h1.7V3.7C16.5 3.6 15.4 3.5 14.2 3.5c-2.7 0-4.5 1.6-4.5 4.6v2.8H7v3.1h2.7V21h3.8z',
    instagram:'M12 2c2.7 0 3 0 4 .1 1 .1 1.7.2 2.3.5.6.3 1.1.6 1.6 1.1.5.5.8 1 1.1 1.6.3.6.4 1.3.5 2.3.1 1 .1 1.3.1 4s0 3-.1 4c-.1 1-.2 1.7-.5 2.3-.3.6-.6 1.1-1.1 1.6-.5.5-1 .8-1.6 1.1-.6.3-1.3.4-2.3.5-1 .1-1.3.1-4 .1s-3 0-4-.1c-1-.1-1.7-.2-2.3-.5-.6-.3-1.1-.6-1.6-1.1-.5-.5-.8-1-1.1-1.6-.3-.6-.4-1.3-.5-2.3C2 15 2 14.7 2 12s0-3 .1-4c.1-1 .2-1.7.5-2.3.3-.6.6-1.1 1.1-1.6.5-.5 1-.8 1.6-1.1.6-.3 1.3-.4 2.3-.5C8.5 2 8.8 2 11.5 2H12zm0 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4zm5.2-8.4a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0z',
    youtube:'M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.3 5 12 5 12 5s-6.3 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.7 2 12 2 12s0 3.3.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.7 19 12 19 12 19s6.3 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.5.4-4.8.4-4.8s0-3.3-.4-4.8zM10 15V9l5.2 3z',
    x:'M18.2 3h3.1l-6.8 7.7L22.5 21h-6.3l-4.9-6.4L5.7 21H2.6l7.3-8.3L2 3h6.4l4.4 5.9zm-1.1 16.2h1.7L7.4 4.7H5.6z',
    linkedin:'M6.9 8.5H3.6V20h3.3zM5.3 3.5a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM20.4 20v-6.3c0-3.1-1.6-4.5-3.8-4.5-1.7 0-2.5 1-2.9 1.6V8.5h-3.3V20h3.3v-6.4c0-.7.1-1.3.3-1.7.4-.9 1.1-1.5 2.1-1.5 1.5 0 2 1.1 2 2.8V20z',
    tiktok:'M16.6 3c.3 2.4 1.8 3.9 4.1 4.1v3.1c-1.4.1-2.6-.3-4-1.1v6.1c0 7.7-8.4 10.1-11.8 4.6-2.2-3.6-.8-9.9 6.1-10.1v3.3c-.5.1-1.1.2-1.6.4-1.5.5-2.4 1.5-2.1 3.2.5 3.3 6.5 4.3 6-2.2V3z',
    lien:'M10.6 13.4a1 1 0 0 1 0-1.4l3-3a3 3 0 0 1 4.2 4.2l-2 2-1.4-1.4 2-2a1 1 0 0 0-1.4-1.4l-3 3a1 1 0 0 1-1.4 0zM13.4 10.6a1 1 0 0 1 0 1.4l-3 3a3 3 0 0 1-4.2-4.2l2-2 1.4 1.4-2 2a1 1 0 0 0 1.4 1.4l3-3a1 1 0 0 1 1.4 0z',
  };
  const ICONS = {
    shield:'M12 2 3 6v6c0 5 3.8 8.7 9 10 5.2-1.3 9-5 9-10V6l-9-4z',
    heart:'M12 21s-7.5-4.6-10-9.3C.5 8.1 2.3 4 6.2 4c2 0 3.6 1.1 4.4 2.6C11.4 5.1 13 4 15 4c3.9 0 5.7 4.1 4.2 7.7C19.5 16.4 12 21 12 21z',
    eye:'M12 5c-5.5 0-9.5 4.5-11 7 1.5 2.5 5.5 7 11 7s9.5-4.5 11-7c-1.5-2.5-5.5-7-11-7zm0 11.5A4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 0 1 0 9zm0-7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
    star:'M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.3 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z',
  };
  window.CC_SOCIAL_ICONS = SOCIAL_ICONS;
  window.CC_BADGE_ICONS = ICONS;

  const contenu = ccStore.getContenu() || {};
  const stats = ccStore.getStats() || {};

  /* ---------- Statistiques ---------- */
  function statTiles(list, tag, cls){
    return (list || []).map(s =>
      `<div class="${cls}"><b data-count="${num(s.valeur)}" data-suffix="${esc(s.suffixe)}">${num(s.valeur).toLocaleString('fr-FR')}${esc(s.suffixe)}</b><span>${esc(s.libelle)}</span></div>`).join('');
  }
  if($('stats-accueil') && stats.accueil) $('stats-accueil').innerHTML = statTiles(stats.accueil, 'b', 'hero-stat');
  if($('stats-galerie') && stats.galerie) $('stats-galerie').innerHTML = statTiles(stats.galerie, 'b', 'impact-tile');

  const tr = stats.transparence;
  if(tr && (tr.lignes || []).length){
    const titre = `${tr.titre || 'Rapport'}${tr.periode ? ' — ' + tr.periode : ''}`;
    if($('transparence-rapport')){
      $('transparence-rapport').hidden = false;
      $('transparence-rapport').innerHTML =
        `<h3>${esc(titre)}</h3><ul class="pkg-list" style="font-size:1rem;">` +
        (tr.lignes || []).map(l => `<li>${esc(l.libelle)} : ${esc(l.valeur)}</li>`).join('') + '</ul>';
    }
    const card = $('transparence-card');
    if(card){
      const h3 = card.querySelector('h3'); const p = card.querySelector('p');
      if(h3) h3.textContent = titre;
      if(p) p.textContent = (tr.lignes || []).slice(0, 4).map(l => `${l.libelle} : ${l.valeur}`).join(' · ');
    }
  }

  /* ---------- Pied de page, contacts, réseaux ---------- */
  const footer = contenu.footer || {};
  if($('footer-description') && footer.description) $('footer-description').textContent = footer.description;
  if($('footer-copyright') && footer.copyright) $('footer-copyright').textContent = footer.copyright;
  if($('footer-signature') && footer.signature) $('footer-signature').textContent = footer.signature;

  const contacts = contenu.contacts || [];
  if($('footer-contacts')){
    $('footer-contacts').innerHTML = contacts
      .filter(c => c.affichage !== 'contact')
      .map(c => c.lien ? `<a href="${esc(safeUrl(c.lien))}">${esc(c.valeur)}</a>` : `<a>${esc(c.valeur)}</a>`).join('');
  }
  const reseaux = contenu.reseaux || [];
  const socialLinks = () => reseaux.map(r => {
    const path = SOCIAL_ICONS[r.icone] || SOCIAL_ICONS.lien;
    return `<a href="${esc(safeUrl(r.url))}" aria-label="${esc(r.nom)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24"><path d="${path}"/></svg></a>`;
  }).join('');
  if($('footer-social')) $('footer-social').innerHTML = socialLinks();

  if($('contact-cards')){
    const cards = contacts.filter(c => c.affichage !== 'pied').map(c => {
      const l = safeUrl(c.lien);
      let body;
      if(c.lien && /^(tel:|https:\/\/wa\.me)/i.test(c.lien)) body = `<a href="${esc(l)}" class="btn btn-blue btn-sm">${esc(c.valeur)}</a>`;
      else if(c.lien) body = `<p><a href="${esc(l)}" style="color:var(--blue-deep);font-weight:600;">${esc(c.valeur)}</a></p>`;
      else body = `<p>${esc(c.valeur)}</p>`;
      return `<div class="contact-info-card"><h3>${esc(c.libelle)}</h3>${c.description ? `<p>${esc(c.description)}</p>` : ''}${body}</div>`;
    }).join('');
    const social = reseaux.length ? `<div class="contact-info-card"><h3>Réseaux sociaux</h3><div class="social-row on-light">${socialLinks()}</div></div>` : '';
    $('contact-cards').innerHTML = cards + social;
  }

  /* ---------- À propos ---------- */
  const ap = contenu.apropos;
  if(ap && $('ap-titre')){
    const setText = (id, v) => { if($(id) && v) $(id).textContent = v; };
    setText('ap-badge', ap.hero_badge); setText('ap-titre', ap.hero_titre); setText('ap-texte', ap.hero_texte);
    if($('ap-timeline')) $('ap-timeline').innerHTML = (ap.timeline || []).map(t => `<div class="timeline-item"><b>${esc(t.annee)}</b><p>${esc(t.texte)}</p></div>`).join('');
    if($('ap-mission')) $('ap-mission').innerHTML = `<h2>${esc(ap.mission_titre)}</h2>` + (ap.mission_paragraphes || []).map(p => `<p>${esc(p)}</p>`).join('');
    setText('ap-engagements-titre', ap.engagements_titre);
    if($('ap-engagements')) $('ap-engagements').innerHTML = (ap.engagements || []).map(e =>
      `<div class="badge-dignite"><svg viewBox="0 0 24 24"><path d="${ICONS[e.icone] || ICONS.shield}"/></svg><div><h3 style="margin-bottom:6px;">${esc(e.titre)}</h3><p>${esc(e.texte)}</p></div></div>`).join('');
    if($('ap-equipe')) $('ap-equipe').innerHTML = `<h2>${esc(ap.equipe_titre)}</h2><p>${esc(ap.equipe_texte)}</p><a href="contact.html" class="btn btn-outline">Nous écrire</a>`;
    if($('ap-signalement')) $('ap-signalement').innerHTML = `<span class="eyebrow">${esc(ap.signalement_badge)}</span><h3>${esc(ap.signalement_titre)}</h3><p>${esc(ap.signalement_texte)}</p><a href="contact.html" class="btn btn-blue btn-block">Faire un signalement</a>`;
  }

  /* ---------- Nos actions : galerie photos / vidéos ---------- */
  function openLightbox(a){
    let box = $('cc-lightbox');
    if(!box){
      box = document.createElement('div');
      box.id = 'cc-lightbox'; box.className = 'lightbox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
      box.innerHTML = '<button type="button" class="lb-close" aria-label="Fermer">×</button><div class="lb-stage"></div><p class="lb-cap"></p>';
      document.body.appendChild(box);
      const close = () => { box.classList.remove('open'); box.querySelector('.lb-stage').innerHTML = ''; };
      box.addEventListener('click', (e) => { if(e.target === box || e.target.classList.contains('lb-close')) close(); });
      document.addEventListener('keydown', (e) => { if(e.key === 'Escape') close(); });
    }
    const stage = box.querySelector('.lb-stage');
    stage.innerHTML = '';
    const cap = box.querySelector('.lb-cap');
    cap.textContent = [a.titre, [a.lieu, a.periode].filter(Boolean).join(' · ')].filter(Boolean).join(' — ');
    const ext = a.videoUrl ? ccMedia.parseVideoUrl(a.videoUrl) : null;
    if(a.type === 'video' && ext && ext.type === 'embed'){
      stage.innerHTML = `<iframe src="${esc(ext.src)}" title="${esc(a.titre)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
      box.classList.add('open');
    } else if(a.type === 'video' && ext && ext.type === 'file'){
      stage.innerHTML = `<video controls autoplay playsinline src="${esc(ext.src)}"></video>`;
      box.classList.add('open');
    } else if(a.mediaId){
      ccMedia.url(a.mediaId).then(u => {
        if(!u) return;
        stage.innerHTML = a.type === 'video' ? `<video controls autoplay playsinline src="${u}"></video>` : `<img src="${u}" alt="${esc(a.titre)}">`;
        box.classList.add('open');
      });
    }
  }

  function renderActions(){
    const grid = $('actions-grid');
    if(!grid) return;
    const actions = ccStore.getActions();
    if(!actions.length){ grid.innerHTML = '<p class="hint">Les photos de nos prochaines distributions seront publiées ici.</p>'; }
    else {
      grid.innerHTML = actions.map(a => {
        const hasMedia = !!(a.mediaId || (a.type === 'video' && a.videoUrl));
        const sub = [a.lieu, a.periode].filter(Boolean).join(' · ');
        return `<div class="gallery-item tone-${(a.tone || 1)}${a.type === 'video' ? ' is-video' : ''}${hasMedia ? ' is-clickable' : ''}" data-id="${esc(a.id)}" data-annee="${esc(a.annee || '')}" data-type="${esc(a.type)}" ${hasMedia ? 'role="button" tabindex="0"' : ''}><span>${esc(a.titre)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}${a.type === 'video' ? '<i class="play-badge" aria-hidden="true">▶</i>' : ''}</div>`;
      }).join('');
      grid.querySelectorAll('.gallery-item').forEach(el => {
        const a = actions.find(x => x.id === el.getAttribute('data-id'));
        const cover = a.type === 'video' ? (a.thumbId || '') : (a.mediaId || '');
        if(cover) ccMedia.paint(el, cover);
        if(el.classList.contains('is-clickable')){
          el.addEventListener('click', () => openLightbox(a));
          el.addEventListener('keydown', (e) => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); openLightbox(a); } });
        }
      });
    }
    const bar = $('actions-filters');
    if(bar && actions.length){
      const years = [...new Set(actions.map(a => a.annee).filter(Boolean))].sort().reverse();
      const chips = [{ k:'all', l:'Tout' }].concat(years.map(y => ({ k:'y:' + y, l:y })));
      if(actions.some(a => a.type === 'video')) chips.push({ k:'video', l:'Vidéos' });
      bar.innerHTML = chips.map((c, i) => `<button type="button" class="filter-chip${i === 0 ? ' active' : ''}" data-k="${esc(c.k)}">${esc(c.l)}</button>`).join('');
      bar.querySelectorAll('.filter-chip').forEach(chip => chip.addEventListener('click', () => {
        bar.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        const k = chip.getAttribute('data-k');
        grid.querySelectorAll('.gallery-item').forEach(el => {
          const show = k === 'all' || (k === 'video' && el.getAttribute('data-type') === 'video') || (k.startsWith('y:') && el.getAttribute('data-annee') === k.slice(2));
          el.style.display = show ? '' : 'none';
        });
      }));
    }
  }
  renderActions();

  /* ---------- Blog ---------- */
  const fmtDate = (iso) => {
    const d = new Date((iso || '') + 'T00:00:00');
    return isNaN(d) ? esc(iso || '') : d.toLocaleDateString('fr-FR', { day:'numeric', month:'long', year:'numeric' });
  };
  if($('blog-grid')){
    const list = ccStore.getArticles(true);
    $('blog-grid').innerHTML = list.length ? list.map(a => `
      <article class="blog-card">
        <div class="blog-thumb tone-${a.tone || 1}" data-media="${esc(a.mediaId || '')}"></div>
        <div class="blog-body">
          <p class="blog-meta">${fmtDate(a.date)}</p>
          <h3 style="font-size:1.15rem;">${esc(a.titre)}</h3>
          <p>${esc(a.extrait)}</p>
          ${String(a.contenu || '').trim() !== String(a.extrait || '').trim() ? `<a href="article.html?id=${encodeURIComponent(a.id)}" style="color:var(--blue-deep); font-weight:600;">Lire l'article →</a>` : ''}
        </div>
      </article>`).join('') : '<p class="hint">Aucun article pour le moment.</p>';
    $('blog-grid').querySelectorAll('.blog-thumb[data-media]').forEach(el => { const id = el.getAttribute('data-media'); if(id) ccMedia.paint(el, id); });
  }

  /* ---------- Page article ---------- */
  if($('article-root')){
    const id = new URLSearchParams(location.search).get('id');
    const a = id ? ccStore.getArticleById(id) : null;
    const root = $('article-root');
    if(!a || !a.publie){
      root.innerHTML = '<h1>Article introuvable</h1><p>Cet article n\'existe pas ou n\'est plus publié.</p><a href="blog.html" class="btn btn-outline">← Retour au blog</a>';
    } else {
      document.title = a.titre + ' — Cuisine Caritative';
      const paras = String(a.contenu || '').split(/\n{2,}/).map(p => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`).join('');
      root.innerHTML = `
        <p class="blog-meta">${fmtDate(a.date)}${a.auteur ? ' · ' + esc(a.auteur) : ''}</p>
        <h1 style="font-size:clamp(2rem,4vw,3rem);">${esc(a.titre)}</h1>
        <p class="lede">${esc(a.extrait)}</p>
        <div class="article-cover tone-${a.tone || 1}" id="article-cover"></div>
        <div class="article-body">${paras}</div>
        <a href="blog.html" class="btn btn-outline" style="margin-top:24px;">← Retour au blog</a>`;
      if(a.mediaId) ccMedia.paint($('article-cover'), a.mediaId);
    }
  }

  /* ---------- Images personnalisées (emplacements) ---------- */
  ccMedia.applySlots();
}
ccRendreSite();
