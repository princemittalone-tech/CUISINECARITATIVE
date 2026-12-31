/* ============================================================
   CUISINE CARITATIVE : espace gérant
   ============================================================ */

const $id = (id) => document.getElementById(id);

const ADMIN_NAV = [
  { group:'Activité' },
  { href:'dashboard.html', label:'Tableau de bord', icon:'layout-dashboard' },
  { href:'commandes.html', label:'Commandes', icon:'receipt-text' },
  { href:'medias.html', label:'Preuves aux clients', icon:'camera' },
  { href:'agenda.html', label:'Agenda', icon:'calendar-days' },
  { href:'visites.html', label:'Visiteurs', icon:'chart-column' },
  { group:'Offre' },
  { href:'packages.html', label:'Formules et prix', icon:'tag' },
  { href:'cagnottes.html', label:'Cagnottes (1h)', icon:'hand-coins' },
  { group:'Contenu du site' },
  { href:'actions.html', label:'Nos actions (galerie)', icon:'image' },
  { href:'articles.html', label:'Blog', icon:'newspaper' },
  { href:'statistiques.html', label:'Chiffres affichés', icon:'hand-coins' },
  { href:'contenu.html', label:'À propos, contacts, réseaux', icon:'pencil' },
  { href:'images.html', label:'Images du site', icon:'image' },
  { group:'Relation clients' },
  { href:'avis.html', label:'Avis clients', icon:'message-circle' },
  { group:'Réglages' },
  { href:'parametres.html', label:'Paramètres', icon:'settings' },
  { href:'export.html', label:'Export des données', icon:'download' },
];

// Les pages du gérant sont servies sans « .html » : le dossier reste /admin/
async function adminOuvrir(rendre){
  try{ await ccServeur.ouvrirGerant(); }
  catch(e){
    if(e.code === 401 || e.code === 503 || e.code === 404){ location.href = '/admin/index.html'; return; }
    document.getElementById('admin-subtitle').textContent = e.message + ' Rechargez la page.';
    return;
  }
  rendre();
}

// Nombre de paiements à vérifier, dans le menu
function adminBadges(){
  document.querySelectorAll('.admin-badge').forEach(x => x.remove());
  const n = adminToutes().filter(c => adminEtat(c) === 'verifier').length;
  if(n) document.querySelector('.admin-lien[href="commandes.html"]').insertAdjacentHTML('beforeend', `<span class="admin-badge" aria-label="${n} à vérifier">${n}</span>`);
}

function adminRenderShell(activeHref, title, subtitle){
  const navHtml = ADMIN_NAV.map(item => item.group
    ? `<div class="admin-group">${item.group}</div>`
    : `<a href="${item.href}" class="admin-lien${item.href===activeHref?' active':''}">${ccIcone(item.icon)} ${item.label}</a>`).join('');
  const barre = document.getElementById('admin-sidebar');
  barre.innerHTML = `
    <a class="brand-mini" href="dashboard.html"><img src="../assets/img/logo-horizontal-blanc.png" alt="Cuisine Caritative"></a>
    <button type="button" class="admin-menu-btn" aria-expanded="false" aria-controls="admin-nav">${ccIcone('menu')} Menu</button>
    <nav class="admin-nav" id="admin-nav" aria-label="Espace gérant">${navHtml}</nav>
    <div class="admin-foot">
      <p id="admin-etat" class="admin-etat" role="status"></p>
      <a href="#" id="admin-logout">${ccIcone('log-out')} Se déconnecter</a>
    </div>`;
  const menu = barre.querySelector('.admin-menu-btn');
  menu.addEventListener('click', () => menu.setAttribute('aria-expanded', String(barre.classList.toggle('ouvert'))));
  adminBadges();
  // Retour : page précédente du gérant, sinon tableau de bord ; depuis le tableau de bord, le site
  const titre = document.getElementById('admin-title'), accueil = activeHref === 'dashboard.html';
  titre.textContent = title;
  if(!document.querySelector('.admin-retour')){
    titre.insertAdjacentHTML('beforebegin', `<a class="admin-retour" href="${accueil ? '../index.html' : 'dashboard.html'}">${ccIcone('arrow-left')} ${accueil ? 'Retour au site' : 'Retour'}</a>`);
    document.querySelector('.admin-retour').addEventListener('click', (e) => {
      if(accueil || !document.referrer.startsWith(location.origin + '/admin/') || /\/admin\/(index)?(\.html)?$/.test(document.referrer) || history.length < 2) return;
      e.preventDefault(); history.back();
    });
  }
  if(subtitle) document.getElementById('admin-subtitle').textContent = subtitle;
  document.getElementById('admin-logout')?.addEventListener('click', (e) => {
    e.preventDefault();
    ccServeur.oublierGerant();
    ccServeur.appel('POST', 'deconnexion', {}).finally(() => { location.href = '/admin/index.html'; });
  });
}

/* ---------- Tableau de bord ---------- */
const ADMIN_PAGE_NAMES = {
  'index':'Accueil', 'comment-ca-marche':'Comment ça marche', 'packages':'Nos formules', 'commande':'Faire une aumône',
  'heure-de-salaire':'1h de mon salaire', 'galerie':'Nos actions', 'organisations':'Entreprises', 'a-propos':'À propos',
  'blog':'Blog', 'article':'Article de blog', 'contact':'Contact', 'suivi':'Suivi de commande', 'mentions-legales':'Transparence',
  'avis':'Avis de nos clients', 'compte':'Connexion client', 'compte/index':'Connexion client', 'compte/tableau-de-bord':'Espace client',
};
// Les anciennes données stockaient « index.html » ; les nouvelles « index »
function adminNormPage(p){ return String(p || '').replace(/\.html$/, '') || 'index'; }
function adminPageLabel(key){ return ADMIN_PAGE_NAMES[adminNormPage(key)] || adminNormPage(key); }
function adminEsc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])); }

// Commandes et « 1h de salaire » réunies, avec un état lisible par le gérant
const ADMIN_ETATS = { regler:'Pas encore payé', verifier:'Paiement à vérifier', confirmee:'Confirmée', preparation:'En préparation', realisee:'Réalisée' };
function adminToutes(){
  const db = ccStore.get();
  return [...(db.commandes || []), ...(db.dons_horaire || [])].sort((a, b) => String(b.creeLe || '').localeCompare(String(a.creeLe || '')));
}
const adminEtat = (c) => ({ 'Confirmée':'confirmee', 'Confirmé':'confirmee', 'En préparation':'preparation', 'Réalisée':'realisee' }[c.statut] || (c.paiementDeclare ? 'verifier' : 'regler'));
const adminMontant = (c) => Number(c.type === 'heure' ? c.montant : c.prix) || 0;
const adminTitre = (c) => c.type === 'heure' ? `1h de salaire${c.cagnotteNom ? ' : ' + c.cagnotteNom : ''}` : c.package;
const adminJour = (iso) => iso ? new Date(iso + 'T00:00:00').toLocaleDateString('fr-FR', { weekday:'short', day:'numeric', month:'long' }) : '';
function adminLienWhatsApp(c){
  const n = String(c.contact || '').replace(/[\s().+-]/g, '').replace(/^00/, '');
  if(!/^\d{8,15}$/.test(n)) return /@/.test(c.contact || '') ? `mailto:${encodeURIComponent(c.contact)}` : '';
  return `https://wa.me/${n}?text=${encodeURIComponent(`Bonjour ${c.nom}, ici Cuisine Caritative au sujet de votre commande ${c.ref}.`)}`;
}

/* ---------- Statut et message au client ---------- */
const ADMIN_ANNONCES = { 'Confirmée':'paiement reçu, commande confirmée', 'Confirmé':'paiement reçu, contribution confirmée', 'En préparation':'repas en préparation', 'Réalisée':'distribution réalisée' };
const adminPreuves = (ref) => ccStore.getMediasByRef(ref);
function adminTexte(c){
  const suite = c.statut === 'Réalisée' ? (adminPreuves(c.ref).length ? ', vos preuves sont en ligne' : ', vos preuves arrivent bientôt') : '';
  return [
    `Bonjour ${c.nom}, voici des nouvelles de votre aumône.`,
    `Numéro de suivi de commande : ${c.ref}`,
    `Statut : ${ADMIN_ANNONCES[c.statut]}${suite}`,
    `Voir la commande, les preuves et ouvrir votre espace : ${c.cle ? `${location.origin}/suivi#${c.cle}.${c.ref}` : `${location.origin}/compte`}`,
    'Cuisine Caritative',
  ].join('\n');
}
const adminDernierMessage = (c) => (c.messages || []).filter(m => m.statut === c.statut).pop();

async function adminChangerStatut(ref, statut, apres){
  const c = adminToutes().find(x => x.ref === ref);
  const r = await ccServeur.statut(ref, statut);
  if(r){
    c.statut = statut;
    const m = r.message;
    if(m && m.etat === 'envoye'){
      (c.messages = c.messages || []).push({ statut, mode: 'auto', quand: new Date().toISOString() });
      adminToast('Statut enregistré. Le client est prévenu sur WhatsApp.');
    } else if(m) adminPrevenir(c, apres, m.etat === 'echec' ? `L'envoi automatique n'a pas marché : ${m.erreur}` : '');
    else adminToast('Statut enregistré.');
    adminBadges();
  }
  if(apres) apres();
}

// Message prêt : une pression ouvre WhatsApp sur la conversation du client
function adminPrevenir(c, apres, alerte){
  document.getElementById('admin-message')?.remove();
  const texte = adminTexte(c), tel = String(c.contact || '').replace(/\D/g, ''), mail = /@/.test(c.contact || '');
  const lien = mail ? `mailto:${encodeURIComponent(c.contact)}?subject=${encodeURIComponent('Votre commande ' + c.ref)}&body=${encodeURIComponent(texte)}` : `https://wa.me/${tel.replace(/^00/, '')}?text=${encodeURIComponent(texte)}`;
  document.body.insertAdjacentHTML('beforeend', `<dialog id="admin-message" class="admin-dialog" aria-labelledby="admin-message-titre">
    <h2 id="admin-message-titre">Prévenir ${adminEsc(c.nom || 'le client')}</h2>
    ${alerte ? `<p class="erreur">${adminEsc(alerte)}</p>` : ''}
    <p class="admin-bulle">${adminEsc(texte).replace(/\n/g, '<br>')}</p>
    ${c.statut === 'Réalisée' && !adminPreuves(c.ref).length ? `<p class="hint">Aucune preuve n'est encore ajoutée. <a class="lien" href="medias.html?ref=${encodeURIComponent(c.ref)}">Ajouter les preuves d'abord</a></p>` : ''}
    <a class="btn btn-accent btn-block" href="${adminEsc(lien)}" target="_blank" rel="noopener" data-envoyer>${ccIcone('send')} ${mail ? "Ouvrir l'email" : 'Envoyer sur WhatsApp'}</a>
    <button type="button" class="btn btn-outline btn-block" data-plus-tard>Plus tard</button>
  </dialog>`);
  const boite = document.getElementById('admin-message');
  boite.querySelector('[data-envoyer]').addEventListener('click', () => {
    (c.messages = c.messages || []).push({ statut: c.statut, mode: 'manuel', quand: new Date().toISOString() });
    ccServeur.prevenu(c.ref);
    boite.close(); if(apres) apres();
  });
  boite.querySelector('[data-plus-tard]').addEventListener('click', () => boite.close());
  boite.showModal();
}

function adminCarte(c){
  const etat = adminEtat(c), e = adminEsc, contact = adminLienWhatsApp(c), heure = c.type === 'heure';
  const statuts = heure ? ['Reçu', 'Confirmé'] : ['Reçue', 'Confirmée', 'En préparation', 'Réalisée'];
  const info = (a, b) => b ? `<div><dt>${a}</dt><dd>${e(b)}</dd></div>` : '';
  const annonce = ADMIN_ANNONCES[c.statut], dit = adminDernierMessage(c);
  const moyen = c.moyen ? ccStore.getPaiement()[c.moyen].nom : '';
  return `<article class="cmd-carte etat-${etat}" data-ref="${e(c.ref)}">
    <header><div><h3>${e(c.nom || 'Client')}</h3><p>${e(c.ref)}, reçue le ${e(adminJour(c.creeLe))}</p></div><span class="status-pill etat">${ADMIN_ETATS[etat]}</span></header>
    <p class="cmd-formule">${e(adminTitre(c))}</p>
    <dl>
      ${info('Montant', ccFormatFcfa(adminMontant(c)))}${c.total ? info('À recevoir, frais compris', `${ccFormatFcfa(c.total)} par ${moyen}`) : ''}
      ${info('Distribution', adminJour(c.date))}${info('Occasion', c.occasion)}${info('Pays', c.pays)}${info('Zone', c.zone)}${info('Contact', c.contact)}${heure ? info('Chaque mois', c.recurrent ? 'Oui' : 'Non') : ''}${info('Message', c.message)}
    </dl>
    ${annonce ? `<p class="cmd-message">${dit ? `Client prévenu le ${new Date(dit.quand).toLocaleDateString('fr-FR', { day:'numeric', month:'long' })}` : 'Client pas encore prévenu'} <button type="button" class="lien" data-prevenir>${dit ? 'Renvoyer' : 'Prévenir'}</button></p>` : ''}
    <footer>
      ${etat === 'verifier' || etat === 'regler' ? `<button type="button" class="btn btn-sm btn-accent" data-recu>Paiement reçu, confirmer</button>` : ''}
      ${contact ? `<a class="btn btn-sm btn-outline" href="${e(contact)}" target="_blank" rel="noopener">Écrire au client</a>` : ''}
      ${heure || etat === 'regler' || etat === 'verifier' ? '' : `<a href="medias.html?ref=${encodeURIComponent(c.ref)}" class="btn btn-sm btn-outline">Preuves (${adminPreuves(c.ref).length})</a>`}
      <label>Statut <select data-statut>${statuts.map(s => `<option${s === c.statut ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
    </footer>
  </article>`;
}

function adminBrancherCartes(box, redessiner){
  const changer = (ref, statut) => adminChangerStatut(ref, statut, redessiner);
  box.querySelectorAll('.cmd-carte').forEach(k => {
    const ref = k.getAttribute('data-ref');
    k.querySelector('[data-recu]')?.addEventListener('click', () => changer(ref, /^CCH/.test(ref) ? 'Confirmé' : 'Confirmée'));
    k.querySelector('[data-prevenir]')?.addEventListener('click', () => adminPrevenir(adminToutes().find(x => x.ref === ref), redessiner));
    k.querySelector('[data-statut]').addEventListener('change', (ev) => changer(ref, ev.target.value));
  });
}

function adminRenderDashboard(){
  const toutes = adminToutes(), payees = toutes.filter(c => !['regler', 'verifier'].includes(adminEtat(c)));
  const aVerifier = toutes.filter(c => adminEtat(c) === 'verifier');
  $id('kpi-verifier').textContent = aVerifier.length;
  $id('kpi-montant').textContent = ccFormatFcfa(payees.reduce((s, c) => s + adminMontant(c), 0));
  $id('kpi-dons').textContent = toutes.length;
  $id('kpi-beneficiaires').textContent = payees.reduce((s, c) => s + (Number(c.beneficiaires) || 0), 0).toLocaleString('fr-FR');
  const boite = $id('a-verifier');
  boite.innerHTML = aVerifier.length ? aVerifier.slice(0, 6).map(adminCarte).join('') : '<p class="vide">Aucun paiement à vérifier. Les prochains apparaîtront ici dès que le client confirme son envoi.</p>';
  adminBrancherCartes(boite, adminRenderDashboard);
  const auj = ccLocalDateString(new Date());
  const suite = payees.filter(c => c.date && c.date >= auj && c.statut !== 'Réalisée').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  $id('a-venir').innerHTML = suite.length ? suite.map(c => `<li><b>${adminEsc(adminJour(c.date))}</b><span>${adminEsc(c.package)}</span><small>${adminEsc(c.nom)}, ${adminEsc(c.statut)}</small></li>`).join('') : '<li class="vide">Aucune distribution confirmée à venir.</li>';
}

/* ---------- Commandes et 1h de salaire ---------- */
function adminRenderListe(){
  const box = $id('cmd-liste'), filtres = $id('cmd-filtres'), cherche = $id('cmd-cherche');
  let filtre = 'toutes';
  const dessiner = () => {
    const base = adminToutes(), garde = (c, k) => k === 'toutes' || (k === 'heure' ? c.type === 'heure' : adminEtat(c) === k);
    const etats = ['toutes', 'verifier', 'regler', 'confirmee', 'preparation', 'realisee', 'heure'];
    filtres.innerHTML = etats.map(k => `<button type="button" class="filter-chip${k === filtre ? ' active' : ''}" data-k="${k}">${{ toutes:'Toutes', heure:'1h de salaire' }[k] || ADMIN_ETATS[k]} (${base.filter(c => garde(c, k)).length})</button>`).join('');
    filtres.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { filtre = b.getAttribute('data-k'); dessiner(); }));
    const mot = cherche.value.trim().toLowerCase();
    const vues = base.filter(c => garde(c, filtre) && (!mot || [c.ref, c.nom, c.contact, c.pays, adminTitre(c)].join(' ').toLowerCase().includes(mot)));
    box.innerHTML = vues.length ? vues.map(adminCarte).join('') : `<p class="vide">${base.length ? 'Rien ne correspond à cette recherche.' : 'Aucune commande pour le moment.'}</p>`;
    adminBrancherCartes(box, dessiner);
  };
  cherche.addEventListener('input', dessiner);
  dessiner();
}

/* ---------- Packages & prix ---------- */
function adminRenderPackages(){
  const tbody = document.getElementById('packages-body');
  const list = ccStore.getPackages(false);
  tbody.innerHTML = list.map(p => `
    <tr data-id="${p.id}">
      <td><input type="text" class="f-nom" value="${adminEsc(p.nom)}"></td>
      <td><input type="text" class="f-tag" value="${adminEsc(p.tag||'')}"></td>
      <td><input type="number" class="f-prix" value="${p.prix}" min="0" step="500"></td>
      <td><input type="number" class="f-benef" value="${p.beneficiaires||0}" min="0"></td>
      <td><input type="text" class="f-delai" value="${adminEsc(p.delai||'')}"></td>
      <td style="text-align:center;"><input type="checkbox" class="f-actif" ${p.actif?'checked':''}></td>
      <td style="text-align:center;"><input type="checkbox" class="f-vedette" ${p.vedette?'checked':''}></td>
      <td>
        <button class="btn btn-sm btn-bleu f-save">Enregistrer</button>
        <button class="btn btn-sm btn-outline f-delete">Suppr.</button>
      </td>
    </tr>`).join('');

  tbody.querySelectorAll('tr').forEach(row => {
    const id = row.getAttribute('data-id');
    row.querySelector('.f-save').addEventListener('click', () => {
      const original = list.find(p => p.id === id);
      const updated = {
        ...original,
        nom: row.querySelector('.f-nom').value,
        tag: row.querySelector('.f-tag').value,
        prix: parseInt(row.querySelector('.f-prix').value, 10) || 0,
        beneficiaires: parseInt(row.querySelector('.f-benef').value, 10) || 0,
        delai: row.querySelector('.f-delai').value,
        actif: row.querySelector('.f-actif').checked,
        vedette: row.querySelector('.f-vedette').checked,
      };
      ccStore.savePackage(updated);
      adminToast(`« ${updated.nom} » enregistré. Les visiteurs voient le changement en moins d'une minute.`);
    });
    row.querySelector('.f-delete').addEventListener('click', () => {
      if(confirm('Supprimer cette formule ?')){
        ccStore.deletePackage(id);
        adminRenderPackages();
      }
    });
  });
}

function adminAddPackage(){
  const id = 'pk-custom-' + Date.now();
  ccStore.savePackage({
    id, categorie:'surmesure', tag:'Nouvelle formule', nom:'Nouvelle formule',
    prix:20000, unite:'/ opération', beneficiaires:10, delai:'5 à 7 jours',
    description:'Décrivez cette formule.', actif:true, vedette:false,
  });
  adminRenderPackages();
}

/* ---------- Preuves aux clients ---------- */
let adminPreuveOuverte = null;
const adminVignette = (m) => m.type.startsWith('video')
  ? `<video src="${ccServeur.urlMedia(m.id)}" controls playsinline preload="metadata"></video>`
  : `<a href="${ccServeur.urlMedia(m.id)}" target="_blank" rel="noopener"><img src="${ccServeur.urlMedia(m.id)}" alt="${adminEsc(m.label)}" loading="lazy"></a>`;

function adminRenderMedias(){
  let vue = 'commandes', filtre = 'attente';
  const boite = $id('preuves-vue'), onglets = $id('preuves-onglets');
  adminPreuveOuverte = new URLSearchParams(location.search).get('ref');
  if(adminPreuveOuverte) filtre = 'toutes';
  const payees = () => adminToutes().filter(c => !['regler', 'verifier'].includes(adminEtat(c)));
  const groupes = {
    attente: ['À envoyer', c => !adminPreuves(c.ref).length],
    envoyees: ['Envoyées', c => adminPreuves(c.ref).length > 0],
    toutes: ['Toutes', () => true],
  };
  const dessiner = () => {
    const medias = ccStore.get().medias, liste = payees();
    onglets.innerHTML = [['commandes', `Par commande (${liste.length})`], ['tout', `Toutes les preuves (${medias.length})`]].map(([k, t]) => `<button type="button" class="${k === vue ? 'active' : ''}" aria-pressed="${k === vue}" data-vue="${k}">${t}</button>`).join('');
    onglets.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { vue = b.dataset.vue; dessiner(); }));
    if(vue === 'tout') return dessinerTout(medias);
    const vus = liste.filter(groupes[filtre][1]);
    boite.innerHTML = `<div class="filters-bar">${Object.entries(groupes).map(([k, [t, f]]) => `<button type="button" class="filter-chip${k === filtre ? ' active' : ''}" data-f="${k}">${t} (${liste.filter(f).length})</button>`).join('')}</div>
      <div class="preuve-lignes">${vus.length ? vus.map(ligne).join('') : `<p class="vide">${liste.length ? 'Aucune commande dans cette liste.' : 'Les commandes apparaissent ici une fois leur paiement confirmé.'}</p>`}</div>`;
    boite.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => { filtre = b.dataset.f; dessiner(); }));
    boite.querySelectorAll('.preuve-ligne').forEach(brancher);
  };
  const ligne = (c) => {
    const l = adminPreuves(c.ref), ouverte = c.ref === adminPreuveOuverte, e = adminEsc, dit = adminDernierMessage(c);
    return `<article class="preuve-ligne" data-ref="${e(c.ref)}">
      <button type="button" class="preuve-tete" aria-expanded="${ouverte}">
        <span><b>${e(c.nom || 'Client')}</b><small>${e(c.ref)}</small></span>
        <span><b>${e(adminTitre(c))}</b><small>${c.date ? 'Distribution : ' + e(adminJour(c.date)) : 'Reçue : ' + e(adminJour(c.creeLe))}</small></span>
        <span class="status-pill etat-${adminEtat(c)}"><i class="etat">${ADMIN_ETATS[adminEtat(c)]}</i></span>
        <span class="preuve-nb${l.length ? '' : ' zero'}">${l.length ? `${l.length} preuve${l.length > 1 ? 's' : ''}` : 'Aucune preuve'}<small>${dit ? 'Client prévenu' : 'Client à prévenir'}</small></span>
      </button>
      ${ouverte ? `<div class="preuve-corps">
        ${l.length ? `<div class="preuves">${l.map(m => `<figure class="preuve">${adminVignette(m)}<figcaption>${e(m.label)} <button type="button" class="lien" data-suppr="${e(m.id)}">Supprimer</button></figcaption></figure>`).join('')}</div>` : ''}
        <div class="field"><label for="media-label">Légende (facultatif)</label><input type="text" id="media-label" maxlength="160" placeholder="Distribution du 12 septembre, quartier Akpakpa"></div>
        <div class="preuve-actions">
          <label class="btn btn-bleu">${ccIcone('camera')} Ajouter des photos ou vidéos<input type="file" accept="image/*,video/*" multiple hidden></label>
          ${l.length ? `<button type="button" class="btn btn-accent" data-finir>${c.type === 'heure' || c.statut === 'Réalisée' ? 'Prévenir le client' : 'Marquer réalisée et prévenir'}</button>` : ''}
        </div>
      </div>` : ''}
    </article>`;
  };
  const brancher = (art) => {
    const ref = art.dataset.ref, c = adminToutes().find(x => x.ref === ref);
    art.querySelector('.preuve-tete').addEventListener('click', () => { adminPreuveOuverte = adminPreuveOuverte === ref ? null : ref; dessiner(); });
    art.querySelector('input[type=file]')?.addEventListener('change', async (ev) => { await adminAjouterPreuves(ref, ev.target.files, art.querySelector('#media-label').value.trim()); filtre = 'toutes'; dessiner(); });
    art.querySelector('[data-finir]')?.addEventListener('click', () => c.type === 'heure' || c.statut === 'Réalisée' ? adminPrevenir(c, dessiner) : adminChangerStatut(ref, 'Réalisée', dessiner));
    adminBrancherSuppression(art, dessiner);
  };
  const dessinerTout = (medias) => {
    const toutes = adminToutes();
    boite.innerHTML = medias.length ? `<div class="preuves">${[...medias].reverse().map(m => { const c = toutes.find(x => x.ref === m.ref) || {}; return `<figure class="preuve">${adminVignette(m)}<figcaption><b>${adminEsc(c.nom || 'Client')}</b>, ${adminEsc(m.ref)}<br>${adminEsc(m.label)}<br><button type="button" class="lien" data-ouvrir="${adminEsc(m.ref)}">Voir la commande</button> <button type="button" class="lien" data-suppr="${adminEsc(m.id)}">Supprimer</button></figcaption></figure>`; }).join('')}</div>` : '<p class="vide">Aucune preuve envoyée pour le moment.</p>';
    boite.querySelectorAll('[data-ouvrir]').forEach(b => b.addEventListener('click', () => { vue = 'commandes'; filtre = 'toutes'; adminPreuveOuverte = b.dataset.ouvrir; dessiner(); boite.querySelector('.preuve-tete[aria-expanded=true]').scrollIntoView({ block: 'center' }); }));
    adminBrancherSuppression(boite, dessiner);
  };
  dessiner();
}

function adminBrancherSuppression(zone, apres){
  zone.querySelectorAll('[data-suppr]').forEach(b => b.addEventListener('click', async () => {
    if(!confirm('Supprimer ce fichier ? Le client ne le verra plus.')) return;
    try{ await ccMedia.remove(b.dataset.suppr); }catch(e){ adminToast(e.message); return; }
    const db = ccStore.get(); db.medias = db.medias.filter(m => m.id !== b.dataset.suppr);
    apres();
  }));
}

async function adminAjouterPreuves(ref, files, label){
  for(const file of [...files]){
    adminToast('Envoi en cours');
    try{
      const video = file.type.startsWith('video/');
      if(!video && !file.type.startsWith('image/')) throw new Error('Choisissez une photo ou une vidéo.');
      if(video && file.size > ccMedia.MAX_VIDEO_MB * 1024 * 1024) throw new Error(`Vidéo trop lourde (${ccMedia.MAX_VIDEO_MB} Mo maximum). Envoyez-la plutôt sur WhatsApp.`);
      const blob = video ? file : await ccMedia.compressImage(file), id = ccMedia.newId(), titre = label || 'Preuve de distribution';
      await ccServeur.envoyerMedia(id, blob, { ref, label: titre });
      ccStore.get().medias.push({ id, type: blob.type, ref, label: titre });
      adminToast('Preuve ajoutée. Le client la voit avec le lien de sa commande.');
    }catch(e){ adminToast(e.message); }
  }
}

/* ---------- Visiteurs ---------- */
const adminDuree = (s) => s == null ? '' : s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60 ? s % 60 + ' s' : ''}`;
const ADMIN_APPAREILS = { telephone:'Téléphone', tablette:'Tablette', ordinateur:'Ordinateur' };
const adminPaysNom = (c) => { try{ return new Intl.DisplayNames(['fr'], { type:'region' }).of(c); }catch(e){ return c; } };
let adminVisitesJours = 30;

async function adminRenderVisites(){
  const boite = $id('visites');
  $id('visites-periode').innerHTML = [7, 30, 90].map(j => `<button type="button" class="${j === adminVisitesJours ? 'active' : ''}" aria-pressed="${j === adminVisitesJours}" data-j="${j}">${j} jours</button>`).join('');
  $id('visites-periode').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { adminVisitesJours = Number(b.dataset.j); adminRenderVisites(); }));
  let d;
  try{ d = await ccServeur.appel('GET', 'visites', null, { jours: adminVisitesJours }); }
  catch(e){ boite.innerHTML = `<p class="vide">${adminEsc(e.message)}</p>`; return; }
  const etapes = ['1 Page de commande', '2 Formule choisie', '3 Détails complets', '4 Commande créée', '5 Moyen de paiement choisi', '6 Envoi confirmé'].map(n => ({ nom: n.slice(2), n: (d.etapes.find(e => e.nom === n) || {}).n || 0 }));
  const n = (x) => Number(x || 0).toLocaleString('fr-FR'), evol = d.avant.visites ? Math.round((d.total.visites / d.avant.visites - 1) * 100) : null;
  const barres = (liste, texte) => { const max = Math.max(1, ...liste.map(x => x.n)); return liste.length ? `<ul class="vi-barres">${liste.map(x => `<li><span>${adminEsc(x.nom)}</span><i style="width:${Math.max(1, x.n / max * 100)}%"></i><b>${texte ? texte(x) : n(x.n)}</b></li>`).join('')}</ul>` : '<p class="vide">Pas encore de données.</p>'; };
  const carte = (titre, sous, corps, large) => `<section class="admin-card${large ? ' vi-large' : ''}"><h2>${titre}</h2>${sous ? `<p class="card-sub">${sous}</p>` : ''}${corps}</section>`;
  const jours = [], parJour = Object.fromEntries(d.parJour.map(x => [x.jour, x.n]));
  for(let i = d.jours - 1; i >= 0; i--){ const t = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10); jours.push({ jour: t, n: parJour[t] || 0 }); }
  const max = Math.max(1, ...jours.map(x => x.n));
  const graphe = `<div class="vi-graphe" role="img" aria-label="Visites par jour, maximum ${max}"><span class="vi-max">${n(max)}</span>${jours.map(x => `<div class="vi-jour" tabindex="0" data-info="${adminEsc(adminJour(x.jour))} : ${n(x.n)} visite${x.n > 1 ? 's' : ''}"><i style="height:${x.n / max * 100}%"></i></div>`).join('')}</div><p class="vi-axe"><span>${adminJour(jours[0].jour)}</span><span>${adminJour(jours[jours.length - 1].jour)}</span></p>`;
  boite.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card"><span>Visites</span><b>${n(d.total.visites)}</b>${evol === null ? '' : `<small>${evol >= 0 ? '+' : ''}${evol}% par rapport aux ${d.jours} jours d'avant</small>`}</div>
      <div class="kpi-card"><span>Pages vues</span><b>${n(d.total.vues)}</b></div>
      <div class="kpi-card"><span>Boutons touchés</span><b>${n(d.total.clics)}</b></div>
      <div class="kpi-card"><span>Visites qui confirment un paiement</span><b>${d.total.visites ? (etapes[5].n / d.total.visites * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : 0}%</b></div>
    </div>
    <div class="vi-grille">
      ${carte('Visites par jour', '', graphe, true)}
      ${carte('Parcours de commande', 'Nombre de visites qui atteignent chaque étape. La plus grosse chute montre où agir.', barres(etapes, x => `${n(x.n)}${etapes[0].n ? ` (${Math.round(x.n / etapes[0].n * 100)}%)` : ''}`))}
      ${carte('Boutons les plus touchés', '', barres(d.clics.slice(0, 12).map(x => ({ nom: `${x.nom}, ${adminPageLabel(x.page)}`, n: x.n }))))}
      ${carte('Pages', 'Le temps est la médiane passée sur la page.', d.pages.length ? `<div class="table-defile"><table class="data-table"><thead><tr><th>Page</th><th>Vues</th><th>Visites</th><th>Temps</th></tr></thead><tbody>${d.pages.map(p => `<tr><td>${adminEsc(adminPageLabel(p.nom))}</td><td>${n(p.vues)}</td><td>${n(p.n)}</td><td>${adminDuree(p.secondes)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="vide">Pas encore de données.</p>')}
      ${carte('Messages d\'erreur vus', 'Ce qui bloque les visiteurs dans les formulaires.', barres(d.erreurs))}
      ${carte('Provenance', '', barres(d.sources))}
      ${carte('Budgets recherchés', '', barres(d.recherches))}
      ${carte('Appareils', '', barres(d.appareils.map(x => ({ ...x, nom: ADMIN_APPAREILS[x.nom] || x.nom }))))}
      ${carte('Pays', '', barres(d.pays.map(x => ({ ...x, nom: adminPaysNom(x.nom) }))))}
    </div>`;
  const lignes = (t, l) => `\n${t}\n${l.length ? l.join('\n') : 'Aucune donnée'}`;
  const rapport = [`Rapport d'audience de CUISINE CARITATIVE, ${d.jours} derniers jours, au ${new Date().toLocaleDateString('fr-FR')}`,
    `Visites : ${d.total.visites} (période d'avant : ${d.avant.visites}). Pages vues : ${d.total.vues}. Boutons touchés : ${d.total.clics}.`,
    lignes('Parcours de commande (visites par étape)', etapes.map(x => `${x.nom} : ${x.n}`)),
    lignes('Boutons touchés', d.clics.map(x => `${x.nom} (${adminPageLabel(x.page)}) : ${x.n} fois, ${x.visites} visites`)),
    lignes('Pages', d.pages.map(x => `${adminPageLabel(x.nom)} : ${x.vues} vues, ${x.n} visites, ${adminDuree(x.secondes) || 'temps inconnu'}`)),
    lignes("Messages d'erreur", d.erreurs.map(x => `${x.nom} (${adminPageLabel(x.page)}) : ${x.n}`)),
    lignes('Budgets recherchés', d.recherches.map(x => `${x.nom} : ${x.n}`)),
    lignes('Provenance', d.sources.map(x => `${x.nom} : ${x.n}`)), lignes('Appareils', d.appareils.map(x => `${x.nom} : ${x.n}`)), lignes('Pays', d.pays.map(x => `${adminPaysNom(x.nom)} : ${x.n}`))].join('\n');
  $id('visites-copier').onclick = async () => { try{ await navigator.clipboard.writeText(rapport); adminToast('Rapport copié. Collez-le à votre agent Product Manager.'); }catch(e){ ccDownloadText('rapport-visites.txt', rapport); } };
  $id('visites-fichier').onclick = () => ccDownloadText(`rapport-visites-${ccLocalDateString(new Date())}.txt`, rapport);
}

/* ---------- Avis clients ---------- */
function adminRenderAvis(){
  const tbody = document.getElementById('avis-body');
  const list = ccStore.getAvis(false);
  tbody.innerHTML = list.length ? list.map(a => `
    <tr>
      <td><b>${adminEsc(a.nom)}</b><br><span class="hint">${adminEsc(a.ref||'')}</span></td>
      <td style="max-width:360px;">${adminEsc(a.texte)}</td>
      <td>${'★'.repeat(a.note||5)}</td>
      <td><span class="status-pill ${a.publie?'status-realisee':'status-recue'}">${a.publie?'Publié':'En attente'}</span></td>
      <td><button class="btn btn-sm ${a.publie?'btn-outline':'btn-bleu'}" data-id="${a.id}" data-next="${!a.publie}">${a.publie?'Dépublier':'Publier'}</button></td>
    </tr>`).join('') : '<tr><td colspan="5" class="hint">Aucun avis pour le moment.</td></tr>';

  tbody.querySelectorAll('button[data-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      ccStore.setAvisPublie(btn.getAttribute('data-id'), btn.getAttribute('data-next') === 'true');
      adminRenderAvis();
    });
  });
}

/* ---------- Export ---------- */
function adminExportAll(){ ccDownloadJson('cuisine-caritative-export-complet.json', ccStore.exportAll()); }
function adminExportCommandes(){ ccDownloadCsv('commandes.csv', ccStore.getCommandes()); }
function adminExportPackages(){ ccDownloadCsv('packages.csv', ccStore.getPackages(false)); }
function adminExportAvis(){ ccDownloadCsv('avis.csv', ccStore.getAvis(false)); }

/* ---------- Cagnottes (causes du don "1h de mon salaire") ---------- */
function adminRenderCagnottes(){
  const tbody = document.getElementById('cagnottes-body');
  const list = ccStore.getCagnottes(false);
  tbody.innerHTML = list.map(cg => `
    <tr data-id="${cg.id}">
      <td><input type="text" class="f-nom" value="${adminEsc(cg.nom)}"></td>
      <td><input type="text" class="f-desc" value="${adminEsc(cg.description||'')}" style="min-width:220px;"></td>
      <td><input type="number" class="f-objectif" value="${cg.objectif}" min="0" step="10000"></td>
      <td><input type="number" class="f-collecte" value="${cg.collecte}" min="0" step="1000"></td>
      <td><input type="number" class="f-contrib" value="${cg.contributeurs}" min="0"></td>
      <td style="text-align:center;"><input type="checkbox" class="f-actif" ${cg.actif?'checked':''}></td>
      <td>
        <button class="btn btn-sm btn-bleu f-save">Enregistrer</button>
        <button class="btn btn-sm btn-outline f-delete">Suppr.</button>
      </td>
    </tr>`).join('');

  tbody.querySelectorAll('tr').forEach(row => {
    const id = row.getAttribute('data-id');
    row.querySelector('.f-save').addEventListener('click', () => {
      const original = list.find(c => c.id === id);
      const updated = {
        ...original,
        nom: row.querySelector('.f-nom').value,
        description: row.querySelector('.f-desc').value,
        objectif: parseInt(row.querySelector('.f-objectif').value, 10) || 0,
        collecte: parseInt(row.querySelector('.f-collecte').value, 10) || 0,
        contributeurs: parseInt(row.querySelector('.f-contrib').value, 10) || 0,
        actif: row.querySelector('.f-actif').checked,
      };
      ccStore.saveCagnotte(updated);
      adminToast(`« ${updated.nom} » enregistrée.`);
    });
    row.querySelector('.f-delete').addEventListener('click', () => {
      if(confirm('Supprimer cette cagnotte ?')){
        ccStore.deleteCagnotte(id);
        adminRenderCagnottes();
      }
    });
  });
}

function adminAddCagnotte(){
  const id = 'cg-custom-' + Date.now();
  ccStore.saveCagnotte({
    id, nom:'Nouvelle cagnotte', description:'Décrivez cette cause.',
    objectif:500000, collecte:0, contributeurs:0, actif:true,
  });
  adminRenderCagnottes();
}

/* ---------- Agenda (disponibilités) ---------- */
function adminRenderAgenda(){
  if(typeof ccRenderCalendar === 'undefined') return;
  ccRenderCalendar('admin-calendar', {
    mode: 'admin',
    onChange: adminRenderAgendaList,
  });
  adminRenderAgendaList();
}

function adminRenderAgendaList(){
  const box = document.getElementById('agenda-list');
  if(!box) return;
  const db = ccStore.get();
  const todayIso = ccLocalDateString(new Date());
  const entries = Object.entries(db.disponibilites)
    .filter(([iso]) => iso >= todayIso)
    .sort(([a], [b]) => a.localeCompare(b));
  box.innerHTML = entries.length ? entries.map(([iso, cap]) => {
    const pris = ccStore.prisLe(iso);
    return `<div class="bar-row">
      <span class="label">${iso}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.round(pris/cap*100))}%;"></div></div>
      <span class="val">${pris}/${cap}</span>
    </div>`;
  }).join('') : '<p class="hint">Aucun jour ouvert pour l\'instant. Cliquez sur le calendrier pour en ouvrir.</p>';
}

/* ---------- Paramètres ---------- */
function adminRenderSettings(){
  document.getElementById('set-whatsapp').value = ccStore.getSettings().whatsapp_paiement || '';
  const auto = ccStore.get()._whatsapp_auto;
  $id('auto-etat').textContent = auto ? 'Activés : le client reçoit un message à chaque changement de statut.' : 'Pas encore activés : à chaque changement de statut, le message est prêt et vous appuyez sur « Envoyer sur WhatsApp ».';
  $id('auto-aide').hidden = !!auto;
  const p = ccStore.getPaiement();
  $id('set-frais').value = p.frais;
  ['mtn', 'moov'].forEach(m => { $id(`set-${m}-code`).value = p[m].code; $id(`set-${m}-numero`).value = p[m].numero; });
}

function adminSaveSettings(){
  const whatsapp = document.getElementById('set-whatsapp').value.trim();
  if(!/^https:\/\/wa\.me\/\d{8,15}$/.test(whatsapp)){ adminToast('Lien non reconnu. Exemple : https://wa.me/22995047907'); return; }
  const frais = Number($id('set-frais').value), lire = (m) => ({ code: $id(`set-${m}-code`).value.trim(), numero: $id(`set-${m}-numero`).value.replace(/\s/g, '') });
  const mtn = lire('mtn'), moov = lire('moov');
  if(!(frais >= 0 && frais <= 30)){ adminToast('Les frais doivent être entre 0 et 30%.'); return; }
  for(const m of [mtn, moov]){
    if(!/^\*[\d*]+#$/.test(m.code)){ adminToast('Code non reconnu. Exemple : *880#'); return; }
    if(!/^\+?\d{8,15}$/.test(m.numero)){ adminToast('Numéro non reconnu. Exemple : 0196429075'); return; }
  }
  ccStore.saveSettings({ whatsapp_paiement: whatsapp, paiement: { frais, mtn, moov } });
  adminToast('Paramètres enregistrés.');
}

async function adminReinitialiser(){
  const box = document.getElementById('reinit-resultat');
  try{
    const r = await ccServeur.appel('POST', 'reinitialiser', { contact: document.getElementById('reinit-contact').value });
    box.textContent = `Nouveau mot de passe de ${r.nom} : ${r.provisoire}. Transmettez-le par WhatsApp, il ne sera plus affiché.`;
  }catch(e){ box.textContent = e.message; }
}

/* ---------- Petit toast de confirmation ---------- */
function adminToast(msg){
  let t = document.getElementById('admin-toast');
  if(!t){
    t = document.createElement('div');
    t.id = 'admin-toast';
    t.style.cssText = 'position:fixed;bottom:24px;right:24px;background:var(--ink);color:#fff;padding:14px 22px;border-radius:12px;font-size:.9rem;z-index:999;max-width:340px;box-shadow:0 10px 30px rgba(0,0,0,.3);';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.opacity = '1';
  clearTimeout(t._timer);
  t._timer = setTimeout(() => { t.style.opacity = '0'; }, 3200);
}
