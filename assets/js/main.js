document.addEventListener('DOMContentLoaded', () => {
  initHeaderShadow();
  initCompactNav();
  initNav();
  initBarreMobile();
  initFaq();
  initCounters();
  initFilters();
  renderPackageGrid('pkg-grid');
  renderPackageGrid('home-pkg-grid', { featuredOnly:true, limit:3 });
  renderTestimonials('home-testi-grid', 3);
  renderHomeCagnotte();
  ccReprise();
  ccServeur.actualiser();
});

// Le contenu en ligne vient d'arriver : on réaffiche ce qui a pu changer
document.addEventListener('cc:maj', () => {
  renderPackageGrid('pkg-grid');
  renderPackageGrid('home-pkg-grid', { featuredOnly:true, limit:3 });
  initFilters();
  renderTestimonials('home-testi-grid', 3);
  renderHomeCagnotte();
  if(typeof ccRendreSite === 'function') ccRendreSite();
  initCounters();
  if(typeof renderAllAvis === 'function') renderAllAvis();
  renderCagnottes();
  if(document.getElementById('order-package-choices') && !orderState.ref){
    renderOrderPackageChoices();
    const p = orderFormule();
    if(orderState.package && !p) allerEtape(1);
    else if(p && p.categorie !== 'surmesure') orderState.packagePrice = p.prix;
    initOrderCalendar(); renderOrderAside();
  }
});

function initCompactNav(){
  const nav = document.getElementById('nav-links');
  if(!nav) return;

  const normPage = (p) => (p || '').split('?')[0].split('#')[0].split('/').pop().replace(/\.html$/, '') || 'index';
  const currentKey = normPage(location.pathname);
  const isActive = (paths) => paths.some(p => normPage(p) === currentKey) ? 'active' : '';

  // Les pages de l'espace client sont dans un sous-dossier
  const enCompte = /\/compte(\/|$)/.test(location.pathname);
  const base = enCompte ? '../' : '';

  nav.innerHTML = `
    <li class="nav-item nav-double"><a href="${base}index.html" class="nav-link ${enCompte ? '' : isActive(['index.html'])}">Accueil</a></li>
    <li class="nav-item nav-double"><a href="${base}packages.html" class="nav-link ${isActive(['packages.html'])}">Nos formules</a></li>
    <li class="nav-item has-menu">
      <button type="button" class="nav-trigger" aria-expanded="false">
        <span>Aumône</span>
        <span class="caret" aria-hidden="true">▾</span>
      </button>
      <ul class="nav-submenu">
        <li><a href="${base}commande.html">Faire une aumône</a></li>
        <li><a href="${base}heure-de-salaire.html">1h de mon salaire</a></li>
        <li><a href="${base}comment-ca-marche.html">Comment ça marche</a></li>
        <li><a href="${base}organisations.html">Entreprises</a></li>
        <li class="nav-double"><a href="${base}suivi.html">Suivre ma commande</a></li>
      </ul>
    </li>
    <li class="nav-item has-menu">
      <button type="button" class="nav-trigger" aria-expanded="false">
        <span>Impact</span>
        <span class="caret" aria-hidden="true">▾</span>
      </button>
      <ul class="nav-submenu">
        <li><a href="${base}galerie.html">Nos actions</a></li>
        <li><a href="${base}blog.html">Blog</a></li>
        ${ccStore.getAvis(true).length ? `<li><a href="${base}avis.html">Avis</a></li>` : ''}
      </ul>
    </li>
    <li class="nav-item has-menu">
      <button type="button" class="nav-trigger" aria-expanded="false">
        <span>À Propos</span>
        <span class="caret" aria-hidden="true">▾</span>
      </button>
      <ul class="nav-submenu">
        <li><a href="${base}a-propos.html">Notre histoire</a></li>
        <li><a href="${base}contact.html">Contact</a></li>
      </ul>
    </li>
    <li class="nav-item nav-item-mobile nav-double"><a href="${base}compte/index.html" class="nav-link ${enCompte ? 'active' : ''}">Mon espace</a></li>
  `;

  nav.querySelectorAll('.nav-submenu a').forEach(a => {
    if(normPage(a.getAttribute('href')) === currentKey){
      a.classList.add('active');
      const trig = a.closest('.nav-item')?.querySelector('.nav-trigger');
      if(trig) trig.classList.add('active');
    }
  });

  const items = nav.querySelectorAll('.nav-item.has-menu');
  items.forEach(item => {
    const trigger = item.querySelector('.nav-trigger');
    const submenu = item.querySelector('.nav-submenu');

    if(!trigger || !submenu) return;

    const closeSiblings = () => {
      items.forEach(other => {
        if(other !== item){
          other.classList.remove('open');
          const otherTrigger = other.querySelector('.nav-trigger');
          if(otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
        }
      });
    };

    trigger.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const expanded = trigger.getAttribute('aria-expanded') === 'true';
      closeSiblings();
      item.classList.toggle('open', !expanded);
      trigger.setAttribute('aria-expanded', String(!expanded));
    });

    submenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        items.forEach(entry => {
          entry.classList.remove('open');
          const btn = entry.querySelector('.nav-trigger');
          if(btn) btn.setAttribute('aria-expanded', 'false');
        });
      });
    });
  });

  document.addEventListener('click', (event) => {
    if(!event.target.closest('.nav-item.has-menu')) {
      items.forEach(item => {
        item.classList.remove('open');
        const btn = item.querySelector('.nav-trigger');
        if(btn) btn.setAttribute('aria-expanded', 'false');
      });
    }
  });
}

// Barre du bas sur téléphone : les cinq gestes utiles à portée de pouce
function initBarreMobile(){
  if(document.querySelector('[data-sans-barre], .admin-shell') || !document.getElementById('nav-links')) return;
  const base = ccRacine(), page = location.pathname.split('/').pop().replace(/\.html$/, '') || 'index';
  const enCompte = /\/compte(\/|$)/.test(location.pathname);
  const lien = (href, icone, texte, cle, plus) => `<a href="${base}${href}" class="${plus || ''}"${(cle === 'compte' ? enCompte : !enCompte && page === cle) ? ' aria-current="page"' : ''}>${ccIcone(icone)}<span>${texte}</span></a>`;
  document.body.insertAdjacentHTML('beforeend', `<nav class="barre-mobile" aria-label="Accès rapide">
    ${lien('index.html', 'house', 'Accueil', 'index')}${lien('packages.html', 'utensils', 'Formules', 'packages')}${lien('commande.html', 'hand-coins', 'Aumône', 'commande', 'barre-action')}${lien('suivi.html', 'search', 'Suivi', 'suivi')}${lien('compte/index.html', 'users', 'Mon espace', 'compte')}</nav>`);
  document.body.classList.add('avec-barre');
}

function initHeaderShadow(){
  const header = document.querySelector('.site-header');
  if(!header) return;
  const update = () => header.classList.toggle('is-scrolled', window.scrollY > 12);
  update();
  window.addEventListener('scroll', update, { passive: true });
}

function initNav(){
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if(!toggle || !links) return;

  const closeMenu = () => {
    links.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    links.querySelectorAll('.nav-item').forEach(item => item.classList.remove('open'));
    links.querySelectorAll('.nav-trigger').forEach(button => button.setAttribute('aria-expanded', 'false'));
  };

  toggle.addEventListener('click', () => {
    links.classList.toggle('open');
    const expanded = links.classList.contains('open');
    toggle.setAttribute('aria-expanded', expanded);
  });

  links.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
}

function initFaq(){
  document.querySelectorAll('.faq-item').forEach(item => {
    const q = item.querySelector('.faq-q');
    if(!q) return;
    q.addEventListener('click', () => {
      const wasOpen = item.classList.contains('open');
      item.parentElement.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
      if(!wasOpen) item.classList.add('open');
    });
  });
}

function initCounters(){
  const counters = document.querySelectorAll('[data-count]');
  if(!counters.length) return;
  if(!('IntersectionObserver' in window)){
    counters.forEach(animateCount);
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if(entry.isIntersecting){
        animateCount(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.4 });
  counters.forEach(c => observer.observe(c));
}

function animateCount(el){
  const target = parseFloat(el.getAttribute('data-count'));
  const suffix = el.getAttribute('data-suffix') || '';
  const duration = 1400;
  const start = performance.now();
  function tick(now){
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    const val = Math.round(target * eased);
    el.textContent = val.toLocaleString('fr-FR') + suffix;
    if(p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

const CC_CHECK_SVG = '<svg viewBox="0 0 20 20"><path d="M7.5 13.5 4 10l-1.4 1.4L7.5 16.3 17.4 6.4 16 5z"/></svg>';

function ccPackageCardHtml(p){
  const feats = [];
  if(p.beneficiaires) feats.push(`${p.beneficiaires} bénéficiaires`);
  if(p.delai) feats.push(`Délai : ${p.delai}`);
  feats.push('Preuve photo incluse');
  const surMesure = p.categorie === 'surmesure';
  return `
    <article class="pkg-card" data-category="${p.categorie}" data-prix="${p.prix}">
      <div class="pkg-photo" ${ccPhotoFormule(p)}>${p.tag ? `<span class="pkg-tag">${p.tag}</span>` : ''}</div>
      <div class="pkg-body">
        <h3>${p.nom}</h3>
        <p>${p.description || ''}</p>
        <ul class="pkg-list">${feats.map(f => `<li>${CC_CHECK_SVG} ${f}</li>`).join('')}</ul>
        <div class="pkg-pied">
          <p class="pkg-price">${surMesure ? 'Dès ' : ''}${ccFormatFcfa(p.prix)} ${surMesure ? '' : `<span>${(p.unite || '').replace('/', 'par')}</span>`}</p>
          <a href="${ccRacine()}commande.html?package=${encodeURIComponent(p.nom)}&prix=${p.prix}" class="btn btn-bleu btn-sm" aria-label="Choisir : ${p.nom}">Choisir</a>
        </div>
      </div>
    </article>`;
}

// La première cagnotte ouverte par le gérant
function renderHomeCagnotte(){
  const el = document.getElementById('home-cagnotte');
  if(!el) return;
  const cg = ccStore.getCagnottes(true)[0];
  el.hidden = !cg;
  if(cg) el.innerHTML = `<h3>${cg.nom}</h3><p>${cg.description}</p><p class="chip-count" style="margin:0;">Objectif : <b>${ccFormatFcfa(cg.objectif)}</b></p>`;
}

function renderPackageGrid(containerId, opts){
  const el = document.getElementById(containerId);
  if(!el || typeof ccStore === 'undefined') return;
  opts = opts || {};
  let list = ccStore.getPackages(true);
  if(opts.featuredOnly) list = list.filter(p => p.vedette);
  if(opts.limit) list = list.slice(0, opts.limit);
  el.innerHTML = list.map(ccPackageCardHtml).join('');
  ccMedia.applySlots(el);
  initFilters();
}

function renderTestimonials(containerId, limit){
  const el = document.getElementById(containerId);
  if(!el || typeof ccStore === 'undefined') return;
  let list = ccStore.getAvis(true);
  if(!list.length) return;
  if(limit) list = list.slice(0, limit);
  el.innerHTML = list.map(a => `
    <div class="testi-card">
      <p>« ${a.texte} »</p>
      <div class="testi-who">
        <div class="testi-avatar">${(a.nom || '?').charAt(0)}</div>
        <div><b>${a.nom}</b><span>Avis vérifié</span></div>
      </div>
    </div>`).join('');
}

// Catégorie et budget ensemble ; la formule sur mesure reste proposée dès son minimum
function ccFiltrerFormules(){
  const filtre = document.querySelector('.filter-chip.active')?.getAttribute('data-filter') || 'all';
  const max = Number(document.getElementById('budget-input')?.value) || 0;
  let vues = 0;
  document.querySelectorAll('[data-category]').forEach(carte => {
    const ok = (filtre === 'all' || carte.getAttribute('data-category') === filtre) && (!max || Number(carte.dataset.prix) <= max);
    carte.style.display = ok ? '' : 'none';
    if(ok) vues++;
  });
  const dit = document.getElementById('budget-result');
  if(dit) dit.innerHTML = !max ? '' : vues ? `${vues} formule${vues > 1 ? 's' : ''} dans votre budget, avant les frais de retrait.` : 'Aucune formule à ce prix. <a class="lien" href="heure-de-salaire.html">Donnez plutôt une heure de votre salaire</a>, dès le montant de votre choix.';
}

// Une commande faite sur cet appareil attend son paiement : on propose de la reprendre
async function ccReprise(){
  const box = document.getElementById('reprise'), d = ccServeur.mesDons()[0];
  if(!box || !d) return;
  try{
    const c = await ccServeur.appel('POST', 'commande', { ref: d.ref, cle: d.cle });
    if(!['Reçue', 'Reçu'].includes(c.statut) || c.paiementDeclare) return;
    box.innerHTML = `<div class="container reprise"><p><b>Votre commande ${c.ref} attend son paiement.</b></p><a class="btn btn-accent btn-sm" href="suivi.html#${d.cle}.${d.ref}">Reprendre le paiement</a></div>`;
    box.hidden = false;
  }catch(e){}
}

function initFilters(){
  const chips = document.querySelectorAll('.filter-chip[data-filter]');
  if(!chips.length) return;
  const appliquer = ccFiltrerFormules;
  chips.forEach(chip => {
    chip.onclick = () => {
      chips.forEach(c => c.classList.toggle('active', c === chip));
      appliquer();
    };
  });
  appliquer();
}

/* ---------- 1h de mon salaire ---------- */
const heure = { montant: 2000, cagnotteId: null, envoyee: false };

function renderCagnottes(){
  const grid = document.getElementById('cagnottes-grid');
  if(!grid || heure.envoyee) return;
  const list = ccStore.getCagnottes(true);
  // Une seule cause ouverte : elle est déjà choisie
  if(!list.some(c => c.id === heure.cagnotteId)) heure.cagnotteId = list.length ? list[0].id : null;
  grid.innerHTML = list.length ? list.map(cg => {
    const pct = cg.objectif ? Math.min(100, Math.round((cg.collecte / cg.objectif) * 100)) : 0;
    return `
    <button type="button" class="pot-card selectable${cg.id === heure.cagnotteId ? ' selected' : ''}" data-id="${cg.id}" aria-pressed="${cg.id === heure.cagnotteId}">
      <b>${cg.nom}</b>
      <span>${cg.description}</span>
      ${cg.collecte > 0 ? `<span class="pot-bar"><i class="pot-bar-fill" style="width:${pct}%;"></i></span>
      <span class="pot-meta"><span>${ccFormatFcfa(cg.collecte)} sur ${ccFormatFcfa(cg.objectif)}</span><span>${pct}%</span></span>` : `<small>Objectif : ${ccFormatFcfa(cg.objectif)}</small>`}
    </button>`;
  }).join('') : '<p class="hint">Aucune cagnotte ouverte pour le moment. Revenez bientôt !</p>';
  grid.querySelectorAll('.pot-card').forEach(card => card.addEventListener('click', () => {
    heure.cagnotteId = card.getAttribute('data-id');
    renderCagnottes();
  }));
}

function initHourlyDonationFlow(){
  const form = document.getElementById('hw-form');
  if(!form) return;
  const libre = document.getElementById('wage-custom'), chaqueMois = document.getElementById('calc-recurring');
  const maj = () => {
    const choix = form.querySelector('input[name="tranche"]:checked').value;
    libre.closest('.field').hidden = choix !== 'libre';
    heure.montant = Math.round(Number(choix === 'libre' ? libre.value : choix)) || 0;
    document.getElementById('calc-amount').textContent = ccFormatFcfa(heure.montant);
    document.getElementById('calc-note').textContent = chaqueMois.checked && heure.montant ? `Soit ${ccFormatFcfa(heure.montant * 12)} sur l'année.` : "Une heure de votre salaire, versée à la cause de votre choix.";
  };
  form.addEventListener('input', maj);
  form.querySelectorAll('input[name="tranche"]').forEach(r => r.addEventListener('change', () => { if(r.value === 'libre') libre.focus(); }));
  maj();
  renderCagnottes();
  ccClient.preparer(form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = document.getElementById('hw-error');
    const erreur = (t, champ) => { err.textContent = t; ccMesure.erreur(t); if(champ) champ.focus(); };
    erreur('');
    if(!(heure.montant > 0)) return erreur('Indiquez votre revenu horaire.', libre);
    const cg = heure.cagnotteId && ccStore.getCagnotteById(heure.cagnotteId);
    if(!cg) return erreur('Choisissez une cause à soutenir.');
    const qui = ccClient.lire(erreur);
    if(!qui) return;
    const c = await ccEnregistrer({ type: 'heure', montant: heure.montant, cagnotteId: cg.id, cagnotteNom: cg.nom, recurrent: chaqueMois.checked, ...qui }, form.querySelector('[type=submit]'), erreur);
    if(!c) return;
    heure.envoyee = true;
    form.hidden = true;
    const box = document.getElementById('hw-paiement');
    box.hidden = false;
    ccPaiement(box, c);
    box.scrollIntoView({ block: 'start' });
  });
}

// Enregistre la demande en ligne. Sans serveur, elle est gardée ici et part entière par WhatsApp.
async function ccEnregistrer(demande, bouton, erreur){
  bouton.disabled = true;
  try{ return await ccServeur.enregistrerDon(demande); }
  catch(err){
    if([400, 409, 429].includes(err.code)){ erreur(err.message); return null; }
    const ref = (demande.type === 'heure' ? 'CCH-' : 'CC-') + Math.floor(100000 + Math.random() * 900000);
    return { ...demande, ref, statut: demande.type === 'heure' ? 'Reçu' : 'Reçue' };
  }finally{ bouton.disabled = false; }
}

/* ---------- Commande en trois étapes ---------- */
const orderState = { step: 1, package: null, packagePrice: 0, date: '', ref: null };
const orderFormule = () => ccStore.getPackages(false).find(p => p.nom === orderState.package);
const orderOccasionDe = { deuil:'Deuil / funérailles', religieux:'Ramadan / Tabaski' };

function initOrderWizard(){
  const wizard = document.getElementById('order-wizard');
  if(!wizard) return;
  ccMesure.etape('1 Page de commande');
  const form = document.getElementById('order-form');
  renderOrderPackageChoices();
  const voulue = new URLSearchParams(location.search).get('package');
  if(voulue && ccStore.getPackages(true).some(p => p.nom === voulue)) choisirFormule(voulue, true);
  else allerEtape(1);
  ccClient.preparer(form);
  form.addEventListener('input', renderOrderAside);
  form.addEventListener('submit', submitOrder);
  document.getElementById('order-changer').addEventListener('click', () => allerEtape(1));
  document.getElementById('order-budget').addEventListener('input', (e) => { orderState.packagePrice = Math.round(Number(e.target.value)) || 0; renderOrderAside(); });
  document.getElementById('order-autre-date').addEventListener('click', (e) => {
    const cal = document.getElementById('order-calendar');
    cal.hidden = !cal.hidden;
    e.currentTarget.setAttribute('aria-expanded', String(!cal.hidden));
  });
  // Le bouton retour du téléphone revient aux formules au lieu de quitter la commande
  window.addEventListener('popstate', () => { if(!orderState.ref) allerEtape(history.state && history.state.etape === 2 ? 2 : 1, true); });
}

function initOrderCalendar(){
  const dates = document.getElementById('order-dates');
  if(!dates) return;
  if(orderState.date && !ccStore.isDateDisponible(orderState.date)) orderState.date = '';
  const libres = Object.keys(ccStore.getDisponibilites()).sort().filter(iso => ccStore.isDateDisponible(iso));
  const montrees = libres.slice(0, 5);
  if(orderState.date && !montrees.includes(orderState.date)) montrees.push(orderState.date);
  dates.innerHTML = montrees.map(iso => {
    const d = new Date(iso + 'T00:00:00'), f = (o) => d.toLocaleDateString('fr-FR', o);
    return `<button type="button" class="date-choix" data-mesure="Date proposée" data-date="${iso}" aria-pressed="${iso === orderState.date}"><small>${f({ weekday:'short' }).replace('.', '')}</small><b>${d.getDate()}</b><small>${f({ month:'short' }).replace('.', '')}</small></button>`;
  }).join('') || '<p class="hint">Aucune date ouverte pour le moment. Écrivez-nous sur WhatsApp.</p>';
  const choisir = (iso) => { orderState.date = iso; orderErreur(''); initOrderCalendar(); renderOrderAside(); };
  dates.querySelectorAll('[data-date]').forEach(b => b.addEventListener('click', () => choisir(b.getAttribute('data-date'))));
  ccRenderCalendar('order-calendar', { selectedDate: orderState.date || null, mode: 'client', onSelectDate(iso){ document.getElementById('order-calendar').hidden = true; choisir(iso); } });
}

function renderOrderPackageChoices(){
  const el = document.getElementById('order-package-choices');
  if(!el || typeof ccStore === 'undefined') return;
  el.innerHTML = ccStore.getPackages(true).map(p => `
    <button type="button" class="pkg-select-btn" data-package="${p.nom}" aria-pressed="${p.nom === orderState.package}">
      <i ${ccPhotoFormule(p)}></i>
      <span><b>${p.nom}</b><small>${p.beneficiaires ? p.beneficiaires + ' bénéficiaires' : 'Selon votre budget'}</small><em>${p.categorie === 'surmesure' ? 'Dès ' : ''}${ccFormatFcfa(p.prix)}</em></span>
    </button>`).join('');
  ccMedia.applySlots(el);
  el.querySelectorAll('.pkg-select-btn').forEach(btn => btn.addEventListener('click', () => choisirFormule(btn.getAttribute('data-package'))));
}

// Choisir une formule suffit : on passe aussitôt à la suite
function choisirFormule(nom, directe){
  orderState.package = nom;
  ccMesure.etape('2 Formule choisie');
  const p = orderFormule(), budget = document.getElementById('order-budget'), surMesure = p.categorie === 'surmesure';
  orderState.packagePrice = p.prix;
  budget.closest('.field').hidden = !surMesure;
  budget.min = p.prix; budget.value = p.prix;
  document.getElementById('order-choisie').innerHTML = `<i ${ccPhotoFormule(p)}></i><span><b>${p.nom}</b><small>${p.beneficiaires ? p.beneficiaires + ' bénéficiaires' : 'Selon votre budget'}</small></span>`;
  ccMedia.applySlots(document.getElementById('order-choisie'));
  const occasion = orderOccasionDe[p.categorie] || 'Geste spontané';
  document.querySelectorAll('input[name="occasion"]').forEach(r => { r.checked = r.value === occasion; });
  renderOrderPackageChoices();
  allerEtape(2, directe);
}

const orderOccasion = () => (document.querySelector('input[name="occasion"]:checked') || {}).value || '';
function orderErreur(texte, champ){
  const box = document.getElementById('order-error');
  box.textContent = texte;
  ccMesure.erreur(texte);
  if(champ) champ.addEventListener('input', () => { box.textContent = ''; }, { once: true });
  if(texte) (champ || box).scrollIntoView({ block: 'center' });
  if(champ) champ.focus({ preventScroll: true });
}

// Résumé à droite sur ordinateur, barre du bas sur téléphone
function renderOrderAside(){
  const box = document.getElementById('order-aside');
  if(!box) return;
  const formule = orderFormule(), prix = orderState.packagePrice, taux = ccStore.getPaiement().frais;
  const frais = Math.round(prix * taux / 100);
  const pays = document.querySelector('#order-form [data-pays]').value;
  const ligne = (icone, texte) => texte ? `<li>${ccIcone(icone)}<span>${texte}</span></li>` : '';
  const date = orderState.date ? new Date(orderState.date + 'T00:00:00').toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long' }) : '';
  box.innerHTML = `
    <h2>Mon aumône</h2>
    ${formule ? `<div class="aside-photo" ${ccPhotoFormule(formule)}></div><h3>${formule.nom}</h3>
    <ul>
      ${formule.beneficiaires ? ligne('users', `${formule.beneficiaires} bénéficiaires`) : ''}
      ${ligne('calendar-days', date)}${orderState.step > 1 ? ligne('heart', orderOccasion()) + ligne('map-pin', pays && 'Commande depuis : ' + pays) : ''}
    </ul>
    <p class="aside-ligne"><span>Montant</span><span>${ccFormatFcfa(prix)}</span></p>
    <p class="aside-ligne aside-suite"><span>Frais de retrait (${taux}%)</span><span>${ccFormatFcfa(frais)}</span></p>
    <p class="aside-total"><span>Total</span><b>${ccFormatFcfa(prix + frais)}</b></p>` : '<p>Choisissez une formule pour commencer.</p>'}`;
  ccMedia.applySlots(box);
  document.getElementById('order-barre-total').textContent = ccFormatFcfa(prix + frais);
}

function allerEtape(n, sansHistorique){
  orderState.step = n;
  [1, 2, 3].forEach(i => { document.getElementById('panel-' + i).hidden = i !== n; });
  document.querySelectorAll('.wizard-step').forEach((el, i) => {
    el.classList.toggle('done', i + 1 < n);
    el.classList.toggle('active', i + 1 === n);
    if(i + 1 === n) el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current');
  });
  if(!sansHistorique && n < 3) history[n === 2 ? 'pushState' : 'replaceState']({ etape: n }, '');
  else if(sansHistorique && n === 2 && !(history.state && history.state.etape)) history.replaceState({ etape: 2 }, '');
  if(n === 2) initOrderCalendar();
  renderOrderAside();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

async function submitOrder(e){
  e.preventDefault();
  orderErreur('');
  const p = orderFormule();
  if(p.categorie === 'surmesure' && orderState.packagePrice < p.prix) return orderErreur(`Le budget commence à ${ccFormatFcfa(p.prix)}.`, document.getElementById('order-budget'));
  if(!orderState.date) return orderErreur('Choisissez une date.', document.querySelector('.date-choix'));
  const qui = ccClient.lire(orderErreur);
  if(!qui) return;
  ccMesure.etape('3 Détails complets');
  const c = await ccEnregistrer({
    type: 'don', package: p.nom, prix: orderState.packagePrice, beneficiaires: p.beneficiaires || 0, date: orderState.date, occasion: orderOccasion(),
    message: document.getElementById('order-message').value.trim(), ...qui,
  }, document.getElementById('order-next'), orderErreur);
  if(!c) return;
  orderState.ref = c.ref; orderState.packagePrice = c.prix;
  allerEtape(3);
  ccMesure.etape('4 Commande créée');
  document.getElementById('order-aside').hidden = true;
  ccPaiement(document.getElementById('panel-3'), c);
}

// Ouvre WhatsApp avec un message déjà rédigé pour l'équipe
const CC_WHATSAPP = 'https://wa.me/22995047907';
function ccOpenWhatsApp(lines, apart){
  const choisi = ccStore.getSettings().whatsapp_paiement;
  const lien = /^https:\/\/wa\.me\/\d{8,15}$/.test(choisi || '') ? choisi : CC_WHATSAPP;
  const url = `${lien}?text=${encodeURIComponent(lines.filter(Boolean).join('\n'))}`;
  if(!apart){ window.location.href = url; return true; }
  // À part : le site reste ouvert derrière WhatsApp. Renvoie false si le navigateur refuse le nouvel onglet.
  const onglet = window.open(url, '_blank');
  if(onglet) try{ onglet.opener = null; }catch(e){}
  if(!onglet) window.location.href = url;
  return !!onglet;
}

// Envoie par WhatsApp le contenu d'un formulaire (libellé + valeur de chaque champ).
function initWhatsAppForm(formId, intro){
  const form = document.getElementById(formId);
  if(!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const lines = [intro];
    form.querySelectorAll('input, select, textarea').forEach(field => {
      const label = form.querySelector(`label[for="${field.id}"]`);
      const value = field.tagName === 'SELECT' ? field.selectedOptions[0].textContent : field.value;
      if(value.trim()) lines.push(`${label ? label.textContent.trim() : field.id} : ${value.trim()}`);
    });
    ccOpenWhatsApp(lines);
  });
}
