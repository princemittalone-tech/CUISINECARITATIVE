document.addEventListener('DOMContentLoaded', () => {
  initHeaderShadow();
  initCompactNav();
  initNav();
  initFaq();
  initCounters();
  initFilters();
  renderPackageGrid('pkg-grid');
  renderPackageGrid('home-pkg-grid', { featuredOnly:true, limit:3 });
  renderTestimonials('home-testi-grid', 3);
  renderHomeCagnotte();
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
  if(!hwLastRef) renderCagnottes();
  if(document.getElementById('order-package-choices') && !orderState.ref){
    if(!orderState.package) renderOrderPackageChoices();
    initOrderCalendar();
  }
});

function initCompactNav(){
  const nav = document.getElementById('nav-links');
  if(!nav) return;

  const normPage = (p) => (p || '').split('?')[0].split('#')[0].split('/').pop().replace(/\.html$/, '') || 'index';
  const currentKey = normPage(location.pathname);
  const isActive = (paths) => paths.some(p => normPage(p) === currentKey) ? 'active' : '';

  // Les pages de l'espace donateur sont dans un sous-dossier
  const enCompte = /\/compte(\/|$)/.test(location.pathname);
  const base = enCompte ? '../' : '';

  nav.innerHTML = `
    <li class="nav-item"><a href="${base}index.html" class="nav-link ${enCompte ? '' : isActive(['index.html'])}">Accueil</a></li>
    <li class="nav-item has-menu">
      <button type="button" class="nav-trigger" aria-expanded="false">
        <span>Donner</span>
        <span class="caret" aria-hidden="true">▾</span>
      </button>
      <ul class="nav-submenu">
        <li><a href="${base}commande.html">Faire un don</a></li>
        <li><a href="${base}don-horaire.html">1h de mon salaire</a></li>
        <li><a href="${base}comment-ca-marche.html">Comment ça marche</a></li>
        <li><a href="${base}organisations.html">Entreprises</a></li>
        <li><a href="${base}packages.html">Packages</a></li>
        <li><a href="${base}suivi.html">Suivre mon don</a></li>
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
        <li><a href="${base}avis.html">Avis</a></li>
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
    <li class="nav-item nav-item-mobile"><a href="${base}compte/index.html" class="nav-link ${enCompte ? 'active' : ''}">Mon espace</a></li>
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
    <article class="pkg-card" data-category="${p.categorie}">
      <div class="pkg-photo" ${ccPhotoFormule(p)}>${p.tag ? `<span class="pkg-tag">${p.tag}</span>` : ''}</div>
      <div class="pkg-body">
        <h3>${p.nom}</h3>
        <p>${p.description || ''}</p>
        <ul class="pkg-list">${feats.map(f => `<li>${CC_CHECK_SVG} ${f}</li>`).join('')}</ul>
        <div class="pkg-pied">
          <p class="pkg-price">${surMesure ? 'Dès ' : ''}${ccFormatFcfa(p.prix)} ${surMesure ? '' : `<span>${(p.unite || '').replace('/', 'par')}</span>`}</p>
          <a href="${ccRacine()}commande.html?package=${encodeURIComponent(p.nom)}&prix=${p.prix}" class="btn btn-vert btn-sm" aria-label="Choisir : ${p.nom}">Choisir</a>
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
        <div><b>${a.nom}</b><span>Donateur·rice vérifié·e</span></div>
      </div>
    </div>`).join('');
}

function initFilters(){
  const chips = document.querySelectorAll('.filter-chip[data-filter]');
  if(!chips.length) return;
  const appliquer = () => {
    const filter = document.querySelector('.filter-chip.active')?.getAttribute('data-filter') || 'all';
    document.querySelectorAll('[data-category]').forEach(card => {
      card.style.display = (filter === 'all' || card.getAttribute('data-category') === filter) ? '' : 'none';
    });
  };
  chips.forEach(chip => {
    chip.onclick = () => {
      chips.forEach(c => c.classList.toggle('active', c === chip));
      appliquer();
    };
  });
  appliquer();
}

function initHourlyCalculator(){
  const select = document.getElementById('wage-bracket');
  const customInput = document.getElementById('wage-custom');
  const resultAmount = document.getElementById('calc-amount');
  const resultNote = document.getElementById('calc-note');
  const recurringBox = document.getElementById('calc-recurring');
  if(!select) return;

  function currentValue(){
    if(select.value === 'custom') return parseFloat(customInput.value) || 0;
    return parseFloat(select.value) || 0;
  }

  function update(){
    const isCustom = select.value === 'custom';
    customInput.style.display = isCustom ? 'block' : 'none';
    const amount = currentValue();
    resultAmount.textContent = amount > 0 ? Math.round(amount).toLocaleString('fr-FR') + ' FCFA' : '0 FCFA';
    if(recurringBox && recurringBox.checked && amount > 0){
      resultNote.textContent = `Soit ${Math.round(amount*12).toLocaleString('fr-FR')} FCFA sur l'année si vous donnez votre heure chaque mois.`;
    } else {
      resultNote.textContent = amount > 0 ? "Ce montant sera versé à la cagnotte en cours que vous choisissez ci-dessous." : "Choisissez votre tranche de revenu horaire pour voir le montant.";
    }
  }

  select.addEventListener('change', update);
  customInput.addEventListener('input', update);
  if(recurringBox) recurringBox.addEventListener('change', update);
  update();
}

function ccGetHourlyWageAmount(){
  const select = document.getElementById('wage-bracket');
  const customInput = document.getElementById('wage-custom');
  if(!select) return 0;
  if(select.value === 'custom') return parseFloat(customInput.value) || 0;
  return parseFloat(select.value) || 0;
}

let hwSelectedCagnotteId = null;
let hwLastRef = null;
let hwLastDon = null;
let hwLastAmount = 0;

function renderCagnottes(){
  const grid = document.getElementById('cagnottes-grid');
  if(!grid || typeof ccStore === 'undefined') return;
  const list = ccStore.getCagnottes(true);
  grid.innerHTML = list.length ? list.map(cg => {
    const pct = cg.objectif ? Math.min(100, Math.round((cg.collecte / cg.objectif) * 100)) : 0;
    return `
    <div class="pot-card selectable" data-id="${cg.id}">
      <h3>${cg.nom}</h3>
      <p style="font-size:.9rem; color:var(--ink-soft);">${cg.description}</p>
      ${cg.collecte > 0 ? `<div class="pot-bar"><div class="pot-bar-fill" style="width:${pct}%;"></div></div>
      <div class="pot-meta"><span><b style="color:var(--vert-fonce);">${cg.collecte.toLocaleString('fr-FR')}</b> / ${cg.objectif.toLocaleString('fr-FR')} FCFA</span><span>${pct}%</span></div>
      <p class="chip-count" style="margin-top:14px;"><b>${cg.contributeurs}</b> contributeurs</p>` : `<p class="chip-count" style="margin-top:14px;">Objectif : <b>${cg.objectif.toLocaleString('fr-FR')} FCFA</b></p>`}
      <div class="pot-check">✓ Cagnotte sélectionnée</div>
    </div>`;
  }).join('') : '<p class="hint">Aucune cagnotte active pour le moment. Revenez bientôt !</p>';

  grid.querySelectorAll('.pot-card').forEach(card => {
    card.addEventListener('click', () => {
      grid.querySelectorAll('.pot-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      hwSelectedCagnotteId = card.getAttribute('data-id');
      updateChosenCauseHint();
    });
  });
}

function updateChosenCauseHint(){
  const hint = document.getElementById('chosen-cause-hint');
  if(!hint) return;
  const amount = ccGetHourlyWageAmount();
  const cg = (hwSelectedCagnotteId && typeof ccStore !== 'undefined') ? ccStore.getCagnotteById(hwSelectedCagnotteId) : null;
  if(amount > 0 && cg){
    hint.innerHTML = `Vous contribuez <b style="color:var(--vert-fonce);">${Math.round(amount).toLocaleString('fr-FR')} FCFA</b> à « ${cg.nom} ».`;
  } else if(!cg){
    hint.textContent = "Sélectionnez d'abord une cagnotte ci-dessus.";
  } else {
    hint.textContent = "Choisissez votre tranche de revenu horaire plus haut.";
  }
}

function initHourlyDonationFlow(){
  if(!document.getElementById('cagnottes-grid')) return;
  renderCagnottes();
  const select = document.getElementById('wage-bracket');
  const customInput = document.getElementById('wage-custom');
  const recurringBox = document.getElementById('calc-recurring');
  if(select) select.addEventListener('change', updateChosenCauseHint);
  if(customInput) customInput.addEventListener('input', updateChosenCauseHint);
  if(recurringBox) recurringBox.addEventListener('change', updateChosenCauseHint);
  updateChosenCauseHint();

  document.getElementById('hw-submit')?.addEventListener('click', submitHourlyDonation);
  document.getElementById('hw-goto-payment')?.addEventListener('click', showHourlyPaymentPanel);
  document.getElementById('hw-confirm-pay')?.addEventListener('click', confirmAndPayHourly);
}

async function submitHourlyDonation(){
  const errBox = document.getElementById('hw-error');
  errBox.style.display = 'none';
  const amount = ccGetHourlyWageAmount();
  const nom = document.getElementById('hw-nom').value.trim();
  const contact = document.getElementById('hw-contact').value.trim();
  const recurring = document.getElementById('calc-recurring')?.checked || false;

  if(!(amount > 0)){ errBox.textContent = "Choisissez d'abord votre tranche de revenu horaire."; errBox.style.display = 'block'; return; }
  if(!hwSelectedCagnotteId){ errBox.textContent = "Choisissez une cagnotte à soutenir."; errBox.style.display = 'block'; return; }
  if(!nom || !contact){ errBox.textContent = "Merci de renseigner votre nom et un moyen de vous contacter."; errBox.style.display = 'block'; return; }

  const cg = ccStore.getCagnotteById(hwSelectedCagnotteId);
  let ref = 'CCH-' + Math.floor(100000 + Math.random() * 900000), enLigne = false;
  try{
    ref = (await ccServeur.enregistrerDon({ type: 'heure', montant: Math.round(amount), cagnotteId: hwSelectedCagnotteId, cagnotteNom: cg ? cg.nom : '', recurrent: recurring, nom, contact })).ref;
    enLigne = true;
  }catch(err){
    if([400, 429].includes(err.code)){ errBox.textContent = err.message; errBox.style.display = 'block'; return; }
  }
  ccApresDon('hw-confirmation', enLigne);
  if(!enLigne) ccStore.addDonHoraire({
    ref, montant: Math.round(amount), cagnotteId: hwSelectedCagnotteId, cagnotteNom: cg ? cg.nom : '',
    recurrent: recurring, nom, contact, statut: 'Reçu', creeLe: ccLocalDateString(new Date()),
  });

  hwLastRef = ref;
  hwLastDon = { ref, cagnotteNom: cg ? cg.nom : '', recurrent: recurring, nom, contact };
  hwLastAmount = Math.round(amount);

  document.getElementById('hw-form-panel').style.display = 'none';
  document.getElementById('hw-confirmation').style.display = 'block';
  document.getElementById('hw-ref').textContent = ref;
  renderCagnottes();
}

function showHourlyPaymentPanel(){
  document.getElementById('hw-confirmation').style.display = 'none';
  const payPanel = document.getElementById('hw-payment');
  payPanel.style.display = 'block';
  document.getElementById('hw-payment-summary').innerHTML = `
    <div class="summary-row"><span>Numéro de suivi</span><span>${hwLastRef || ''}</span></div>
    <div class="summary-row"><span>Montant à régler</span><span>${hwLastAmount.toLocaleString('fr-FR')} FCFA</span></div>
  `;
  payPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function confirmAndPayHourly(){
  const don = hwLastDon; // gardé en mémoire : une fois la base branchée, il n'est pas dans le navigateur
  if(!don) return;
  ccOpenWhatsApp([
    "Bonjour Cuisine Caritative, je souhaite donner 1h de mon salaire.",
    `Référence : ${don.ref}`,
    `Montant : ${hwLastAmount.toLocaleString('fr-FR')} FCFA`,
    `Cagnotte : ${don.cagnotteNom}`,
    `Chaque mois : ${don.recurrent ? 'oui' : 'non'}`,
    `Nom : ${don.nom}`,
    `Contact : ${don.contact}`,
  ]);
}

const orderState = {
  step: 1,
  totalSteps: 4,
  package: null,
  packagePrice: 0,
  date: '',
  occasion: '',
  zone: '',
  message: '',
  name: '',
  contact: '',
  channel: 'whatsapp'
};

function initOrderWizard(){
  const wizard = document.getElementById('order-wizard');
  if(!wizard) return;

  renderOrderPackageChoices();
  ['order-occasion', 'order-zone'].forEach(id => document.getElementById(id)?.addEventListener('input', renderOrderAside));

  initOrderCalendar();


  const params = new URLSearchParams(window.location.search);
  const preselect = params.get('package');
  const preselectPrice = params.get('prix');
  if(preselect){
    orderState.package = preselect;
    orderState.packagePrice = parseInt(preselectPrice, 10) || 0;
    document.querySelectorAll('input[name="package-radio"]').forEach(r => {
      if(r.value === preselect){
        r.checked = true;
        r.closest('.radio-card')?.classList.add('is-selected');
      }
    });
  }

  // Le bouton « Continuer » est branché dans renderStep()
  document.getElementById('order-prev')?.addEventListener('click', () => goToStep(orderState.step - 1));
  document.getElementById('goto-payment-btn')?.addEventListener('click', showPaymentPanel);
  document.getElementById('confirm-pay-btn')?.addEventListener('click', confirmAndPay);

  renderStep();
}

function initOrderCalendar(){
  if(document.getElementById('order-calendar') && typeof ccRenderCalendar !== 'undefined'){
    ccRenderCalendar('order-calendar', {
      selectedDate: orderState.date || null,
      mode: 'client',
      onSelectDate(iso){
        orderState.date = iso;
        renderOrderAside();
        const chip = document.getElementById('order-date-chip');
        if(chip){
          const d = new Date(iso + 'T00:00:00');
          const label = d.toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long' });
          chip.innerHTML = `<span class="selected-date-chip">Date choisie : ${label}</span>`;
        }
        const err = document.getElementById('order-error');
        if(err) err.textContent = '';
      },
    });
  }}

function renderOrderPackageChoices(){
  const el = document.getElementById('order-package-choices');
  if(!el || typeof ccStore === 'undefined') return;
  const list = ccStore.getPackages(true);
  el.innerHTML = list.map((p, i) => `
    <div class="radio-card choix-formule">
      <input type="radio" name="package-radio" id="pk${i}" value="${p.nom}" tabindex="-1">
      <label for="pk${i}"><button type="button" class="pkg-select-btn" data-package="${p.nom}" data-price="${p.prix}">
        <i ${ccPhotoFormule(p)}></i>
        <span><b>${p.nom}</b><small>${p.beneficiaires ? p.beneficiaires + ' bénéficiaires' : 'Selon votre budget'}</small><em>${p.categorie === 'surmesure' ? 'Dès ' : ''}${ccFormatFcfa(p.prix)}</em></span>
      </button></label>
    </div>`).join('');
  ccMedia.applySlots(el);
  document.querySelectorAll('.pkg-select-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      orderState.package = btn.getAttribute('data-package');
      orderState.packagePrice = parseInt(btn.getAttribute('data-price'), 10) || 0;
      renderOrderAside();
      document.querySelectorAll('#order-package-choices .radio-card').forEach(rc => rc.classList.remove('is-selected'));
      btn.closest('.radio-card')?.classList.add('is-selected');
      document.querySelectorAll('input[name="package-radio"]').forEach(r => {
        r.checked = r.value === orderState.package;
      });
    });
  });
}

// Panneau « Mon don » : suit les choix à chaque étape
function renderOrderAside(){
  const box = document.getElementById('order-aside');
  if(!box) return;
  const v = (id) => (document.getElementById(id)?.value || '').replace(/[&<>"]/g, '');
  const formule = ccStore.getPackages(false).find(p => p.nom === orderState.package);
  const ligne = (icone, texte) => `<li>${ccIcone(icone)}<span>${texte}</span></li>`;
  const date = orderState.date ? new Date(orderState.date + 'T00:00:00').toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long' }) : '';
  const prix = orderState.packagePrice;
  box.innerHTML = `
    <h2>Mon don</h2>
    ${formule ? `<div class="aside-photo" ${ccPhotoFormule(formule)}></div><h3>${formule.nom}</h3>` : '<p>Choisissez une formule pour commencer.</p>'}
    <ul>
      ${formule && formule.beneficiaires ? ligne('users', `${formule.beneficiaires} bénéficiaires`) : ''}
      ${date ? ligne('calendar-days', date) : ''}
      ${v('order-occasion') ? ligne('heart', v('order-occasion')) : ''}
      ${v('order-zone') ? ligne('map-pin', v('order-zone')) : ''}
    </ul>
    ${prix ? `<p class="aside-ligne"><span>Dépôt de 30%</span><span>${ccFormatFcfa(Math.round(prix * 0.3))}</span></p>
    <p class="aside-total"><span>Total</span><b>${ccFormatFcfa(prix)}</b></p>` : ''}`;
  ccMedia.applySlots(box);
}

function goToStep(n){
  if(n < 1 || n > orderState.totalSteps) return;
  if(n > orderState.step && !validateStep(orderState.step)) return;
  orderState.step = n;
  renderStep();
  window.scrollTo({ top: document.getElementById('order-wizard').offsetTop - 100, behavior:'smooth' });
}

function validateStep(step){
  const errBox = document.getElementById('order-error');
  if(errBox) errBox.textContent = '';
  if(step === 1 && !orderState.package){
    if(errBox) errBox.textContent = "Merci de choisir une formule pour continuer.";
    return false;
  }
  if(step === 2){
    const occasion = document.getElementById('order-occasion')?.value;
    if(!orderState.date || !occasion){
      if(errBox) errBox.textContent = "Merci de choisir une date disponible dans le calendrier et une occasion.";
      return false;
    }
    orderState.occasion = occasion;
    orderState.zone = document.getElementById('order-zone')?.value || '';
    orderState.message = document.getElementById('order-message')?.value || '';
  }
  if(step === 3){
    const name = document.getElementById('order-name')?.value;
    const contact = document.getElementById('order-contact')?.value;
    if(!name || !contact){
      if(errBox) errBox.textContent = "Merci de renseigner votre nom et un moyen de vous contacter.";
      return false;
    }
    orderState.name = name;
    orderState.contact = contact;
    const channel = document.querySelector('input[name="channel"]:checked');
    orderState.channel = channel ? channel.value : 'whatsapp';
  }
  return true;
}

function renderStep(){
  renderOrderAside();
  document.querySelectorAll('.wizard-step').forEach((el, i) => {
    el.classList.remove('active','done');
    if(i + 1 < orderState.step) el.classList.add('done');
    if(i + 1 === orderState.step) el.classList.add('active');
  });
  document.querySelectorAll('.order-panel').forEach(p => p.style.display = 'none');
  const panel = document.getElementById('panel-' + orderState.step);
  if(panel) panel.style.display = 'block';

  const prevBtn = document.getElementById('order-prev');
  const nextBtn = document.getElementById('order-next');
  if(prevBtn) prevBtn.style.visibility = orderState.step === 1 ? 'hidden' : 'visible';
  if(nextBtn){
    nextBtn.textContent = orderState.step === orderState.totalSteps ? 'Valider ma demande' : 'Continuer';
  }

  if(orderState.step === orderState.totalSteps){
    renderSummary();
  }

  if(orderState.step === orderState.totalSteps){
    nextBtn.onclick = submitOrder;
  } else {
    nextBtn.onclick = () => goToStep(orderState.step + 1);
  }
}

async function submitOrder(e){
  if(!validateStep(orderState.step)) return;
  const bouton = document.getElementById('order-next');
  bouton.disabled = true;
  let ref = 'CC-' + Math.floor(100000 + Math.random()*900000), enLigne = false;
  const formule = ccStore.getPackages(false).find(p => p.nom === orderState.package);
  try{
    const r = await ccServeur.enregistrerDon({
      type: 'don', package: orderState.package, prix: orderState.packagePrice, beneficiaires: formule ? formule.beneficiaires : 0,
      date: orderState.date, occasion: orderState.occasion, zone: orderState.zone, message: orderState.message,
      nom: orderState.name, contact: orderState.contact, canal: orderState.channel,
    });
    ref = r.ref; orderState.packagePrice = r.prix; enLigne = true;
  }catch(err){
    if([400, 409, 429].includes(err.code)){ alert(err.message); bouton.disabled = false; return; }
  }
  bouton.disabled = false;
  orderState.ref = ref;
  ccApresDon('order-confirmation', enLigne);
  if(!enLigne){
    ccStore.addCommande({
      ref,
      package: orderState.package,
      prix: orderState.packagePrice,
      date: orderState.date,
      occasion: orderState.occasion,
      zone: orderState.zone,
      message: orderState.message,
      nom: orderState.name,
      contact: orderState.contact,
      canal: orderState.channel,
      statut: 'Reçue',
      creeLe: ccLocalDateString(new Date()),
    });
  }
  document.querySelectorAll('.order-panel').forEach(p => p.style.display = 'none');
  document.getElementById('order-confirmation').style.display = 'block';
  document.getElementById('order-ref').textContent = ref;
  document.querySelector('.wizard-track').style.display = 'none';
  document.querySelector('.wizard-actions').style.display = 'none';
  document.getElementById('order-aside').hidden = true;
}

function renderSummary(){
  const box = document.getElementById('order-summary');
  if(!box) return;
  const depot = Math.round(orderState.packagePrice * 0.3);
  const dateLabel = orderState.date ? new Date(orderState.date + 'T00:00:00').toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long' }) : '';
  box.innerHTML = `
    <div class="summary-row"><span>Formule choisie</span><span>${orderState.package || ''}</span></div>
    <div class="summary-row"><span>Date souhaitée</span><span>${dateLabel}</span></div>
    <div class="summary-row"><span>Occasion</span><span>${orderState.occasion || ''}</span></div>
    <div class="summary-row"><span>Zone de distribution</span><span>${orderState.zone || 'À confirmer'}</span></div>
    <div class="summary-row"><span>Prix indicatif</span><span>${orderState.packagePrice ? orderState.packagePrice.toLocaleString('fr-FR') + ' FCFA' : 'Sur devis'}</span></div>
    <div class="summary-row"><span>Dépôt à régler maintenant (30%)</span><span>${orderState.packagePrice ? depot.toLocaleString('fr-FR') + ' FCFA' : ''}</span></div>
  `;
}

function showPaymentPanel(){
  document.getElementById('order-confirmation').style.display = 'none';
  const payPanel = document.getElementById('order-payment');
  payPanel.style.display = 'block';
  const depot = Math.round(orderState.packagePrice * 0.3);
  const box = document.getElementById('payment-summary');
  box.innerHTML = `
    <div class="summary-row"><span>Numéro de suivi</span><span>${orderState.ref || ''}</span></div>
    <div class="summary-row"><span>Formule</span><span>${orderState.package || ''}</span></div>
    <div class="summary-row"><span>Montant du dépôt (30%)</span><span>${depot.toLocaleString('fr-FR')} FCFA</span></div>
  `;
  payPanel.scrollIntoView({ behavior:'smooth', block:'start' });
}

function confirmAndPay(){
  const depot = Math.round(orderState.packagePrice * 0.3);
  const pay = document.querySelector('input[name="pay"]:checked');
  const payLabel = pay ? document.querySelector(`label[for="${pay.id}"]`).textContent.trim() : '';
  ccOpenWhatsApp([
    "Bonjour Cuisine Caritative, je souhaite faire un don.",
    `Référence : ${orderState.ref}`,
    `Formule : ${orderState.package}`,
    orderState.packagePrice ? `Prix indicatif : ${orderState.packagePrice.toLocaleString('fr-FR')} FCFA` : '',
    orderState.packagePrice ? `Dépôt (30%) : ${depot.toLocaleString('fr-FR')} FCFA` : '',
    `Date souhaitée : ${orderState.date.split('-').reverse().join('/')}`,
    `Occasion : ${orderState.occasion}`,
    orderState.zone ? `Zone : ${orderState.zone}` : '',
    orderState.message ? `Message : ${orderState.message}` : '',
    `Nom : ${orderState.name}`,
    `Contact : ${orderState.contact}`,
    `Preuves par : ${orderState.channel === 'email' ? 'email' : 'WhatsApp'}`,
    payLabel ? `Moyen de paiement : ${payLabel}` : '',
  ]);
}

// Le site n'a pas encore de serveur : toute demande part par WhatsApp vers
// l'équipe, avec tous les détails, pour qu'aucune ne soit perdue.
const CC_WHATSAPP = 'https://wa.me/22995047907';
function ccOpenWhatsApp(lines){
  const choisi = ccStore.getSettings().whatsapp_paiement;
  const lien = /^https:\/\/wa\.me\/\d{8,15}$/.test(choisi || '') ? choisi : CC_WHATSAPP;
  window.location.href = `${lien}?text=${encodeURIComponent(lines.filter(Boolean).join('\n'))}`;
}

// Après une demande : dit si elle est déjà enregistrée et propose l'espace donateur
function ccApresDon(id, enLigne){
  const box = document.getElementById(id);
  if(!box || !enLigne) return;
  const envoi = box.querySelector('[data-envoi]');
  if(envoi) envoi.textContent = 'Votre demande est enregistrée. Envoyez-la aussi sur WhatsApp : notre équipe y confirme la date et le paiement.';
  if(!box.querySelector('.don-espace')) box.insertAdjacentHTML('beforeend', '<p class="don-espace" style="margin-top:20px;"><a href="compte/index.html" style="color:var(--vert-fonce);font-weight:600;">Suivre ce don dans mon espace</a></p>');
}

function initTracking(){
  const form = document.getElementById('track-form');
  if(!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ccOpenWhatsApp([
      "Bonjour Cuisine Caritative, je souhaite savoir où en est mon don.",
      `Référence : ${document.getElementById('track-ref').value.trim().toUpperCase()}`,
    ]);
  });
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
