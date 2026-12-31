/* ============================================================
   CUISINE CARITATIVE : espace gérant
   ============================================================ */

const $id = (id) => document.getElementById(id);

const ADMIN_NAV = [
  { group:'Activité' },
  { href:'dashboard.html', label:'Tableau de bord', icon:'layout-dashboard' },
  { href:'commandes.html', label:'Commandes', icon:'receipt-text' },
  { href:'dons-horaire.html', label:'1h de salaire', icon:'clock' },
  { href:'agenda.html', label:'Agenda', icon:'calendar-days' },
  { group:'Offre' },
  { href:'packages.html', label:'Packages & prix', icon:'tag' },
  { href:'cagnottes.html', label:'Cagnottes (1h)', icon:'hand-coins' },
  { group:'Contenu du site' },
  { href:'actions.html', label:'Nos actions (galerie)', icon:'camera' },
  { href:'articles.html', label:'Blog', icon:'newspaper' },
  { href:'statistiques.html', label:'Statistiques affichées', icon:'chart-column' },
  { href:'contenu.html', label:'À propos, contacts, réseaux', icon:'pencil' },
  { href:'images.html', label:'Images du site', icon:'image' },
  { group:'Relation clients' },
  { href:'medias.html', label:'Preuves aux clients', icon:'send' },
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
  [['commandes.html', false], ['dons-horaire.html', true]].forEach(([page, heure]) => {
    const n = adminToutes().filter(c => adminEtat(c) === 'verifier' && (c.type === 'heure') === heure).length;
    if(n) document.querySelector(`.admin-lien[href="${page}"]`).insertAdjacentHTML('beforeend', `<span class="admin-badge" aria-label="${n} à vérifier">${n}</span>`);
  });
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
  document.getElementById('admin-title').textContent = title;
  if(subtitle) document.getElementById('admin-subtitle').textContent = subtitle;
  document.getElementById('admin-logout')?.addEventListener('click', (e) => {
    e.preventDefault();
    ccServeur.oublierGerant();
    ccServeur.appel('POST', 'deconnexion', {}).finally(() => { location.href = '/admin/index.html'; });
  });
}

/* ---------- Tableau de bord ---------- */
const ADMIN_PAGE_NAMES = {
  'index':'Accueil', 'comment-ca-marche':'Comment ça marche', 'packages':'Nos packages', 'commande':'Faire une aumône',
  'heure-de-salaire':'1h de mon salaire', 'don-horaire':'1h de mon salaire', 'galerie':'Nos actions', 'organisations':'Entreprises', 'a-propos':'À propos',
  'blog':'Blog', 'article':'Article de blog', 'contact':'Contact', 'suivi':'Suivi de commande', 'mentions-legales':'Transparence',
  'avis':'Avis de nos clients', 'compte-index':'Espace client (connexion)', 'compte-tableau-de-bord':'Espace client (tableau de bord)',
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

function adminCarte(c){
  const etat = adminEtat(c), e = adminEsc, contact = adminLienWhatsApp(c), heure = c.type === 'heure';
  const statuts = heure ? ['Reçu', 'Confirmé'] : ['Reçue', 'Confirmée', 'En préparation', 'Réalisée'];
  const info = (a, b) => b ? `<div><dt>${a}</dt><dd>${e(b)}</dd></div>` : '';
  const moyen = c.moyen ? ccStore.getPaiement()[c.moyen].nom : '';
  return `<article class="cmd-carte etat-${etat}" data-ref="${e(c.ref)}">
    <header><div><h3>${e(c.nom || 'Client')}</h3><p>${e(c.ref)}, reçue le ${e(adminJour(c.creeLe))}</p></div><span class="status-pill etat">${ADMIN_ETATS[etat]}</span></header>
    <p class="cmd-formule">${e(adminTitre(c))}</p>
    <dl>
      ${info('Montant', ccFormatFcfa(adminMontant(c)))}${c.total ? info('À recevoir, frais compris', `${ccFormatFcfa(c.total)} par ${moyen}`) : ''}
      ${info('Distribution', adminJour(c.date))}${info('Occasion', c.occasion)}${info('Pays', c.pays)}${info('Zone', c.zone)}${info('Contact', c.contact)}${heure ? info('Chaque mois', c.recurrent ? 'Oui' : 'Non') : ''}${info('Message', c.message)}
    </dl>
    <footer>
      ${etat === 'verifier' || etat === 'regler' ? `<button type="button" class="btn btn-sm btn-accent" data-recu>Paiement reçu, confirmer</button>` : ''}
      ${contact ? `<a class="btn btn-sm btn-outline" href="${e(contact)}" target="_blank" rel="noopener">Écrire au client</a>` : ''}
      ${heure || etat === 'regler' || etat === 'verifier' ? '' : `<a href="medias.html?ref=${encodeURIComponent(c.ref)}" class="btn btn-sm btn-outline">Envoyer les photos</a>`}
      <label>Statut <select data-statut>${statuts.map(s => `<option${s === c.statut ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
    </footer>
  </article>`;
}

function adminBrancherCartes(box, redessiner){
  const changer = (ref, statut) => {
    const c = adminToutes().find(x => x.ref === ref);
    if(c.type === 'heure') ccStore.updateDonHoraireStatut(ref, statut); else ccStore.updateCommandeStatut(ref, statut);
    adminToast(`${ref} : ${statut}.`);
    adminBadges();
    redessiner();
  };
  box.querySelectorAll('.cmd-carte').forEach(k => {
    const ref = k.getAttribute('data-ref');
    k.querySelector('[data-recu]')?.addEventListener('click', () => changer(ref, /^CCH/.test(ref) ? 'Confirmé' : 'Confirmée'));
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
function adminRenderListe(type){
  const box = $id('cmd-liste'), filtres = $id('cmd-filtres'), cherche = $id('cmd-cherche');
  let filtre = 'toutes';
  const dessiner = () => {
    const base = adminToutes().filter(c => (c.type === 'heure') === (type === 'heure'));
    const etats = ['toutes', 'verifier', 'regler', 'confirmee', ...(type === 'heure' ? [] : ['preparation', 'realisee'])];
    filtres.innerHTML = etats.map(k => `<button type="button" class="filter-chip${k === filtre ? ' active' : ''}" data-k="${k}">${k === 'toutes' ? 'Toutes' : ADMIN_ETATS[k]} (${k === 'toutes' ? base.length : base.filter(c => adminEtat(c) === k).length})</button>`).join('');
    filtres.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { filtre = b.getAttribute('data-k'); dessiner(); }));
    const mot = cherche.value.trim().toLowerCase();
    const vues = base.filter(c => (filtre === 'toutes' || adminEtat(c) === filtre) && (!mot || [c.ref, c.nom, c.contact, c.pays, adminTitre(c)].join(' ').toLowerCase().includes(mot)));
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

/* ---------- Médias : envoi de photos/vidéos aux clients ---------- */
function adminRenderMedias(){
  const select = document.getElementById('media-ref-select');
  const commandes = ccStore.getCommandes();
  select.innerHTML = commandes.map(c => `<option value="${adminEsc(c.ref)}">${adminEsc(c.ref)}, ${adminEsc(c.nom || 'client')} (${adminEsc(c.package)})</option>`).join('');

  const params = new URLSearchParams(location.search);
  const presetRef = params.get('ref');
  if(presetRef) select.value = presetRef;

  adminRenderMediaList();
  select.addEventListener('change', adminRenderMediaList);
}

function adminRenderMediaList(){
  const ref = document.getElementById('media-ref-select').value;
  const list = ccStore.getMediasByRef(ref);
  const el = document.getElementById('media-thumb-row');
  el.innerHTML = list.length ? list.map(m => (m.type.startsWith('image')
      ? `<img class="media-thumb" src="${ccServeur.urlMedia(m.id)}" alt="${adminEsc(m.label)}" title="${adminEsc(m.label)}">`
      : `<video class="media-thumb" src="${ccServeur.urlMedia(m.id)}" controls playsinline></video>`)
      + `<button type="button" class="btn btn-sm btn-outline" data-suppr="${adminEsc(m.id)}">Supprimer</button>`
    ).join('') : '<p class="hint">Aucun média envoyé pour cette commande.</p>';
  el.querySelectorAll('[data-suppr]').forEach(b => b.addEventListener('click', async () => {
    if(!confirm('Supprimer ce fichier ? Le client ne le verra plus.')) return;
    const id = b.getAttribute('data-suppr');
    try{ await ccMedia.remove(id); }catch(e){ adminToast(e.message); return; }
    const db = ccStore.get(); db.medias = db.medias.filter(m => m.id !== id);
    adminRenderMediaList();
  }));
}

async function adminHandleMediaUpload(files){
  const ref = document.getElementById('media-ref-select').value;
  if(!ref){ adminToast('Choisissez une commande.'); return; }
  const label = document.getElementById('media-label').value.trim() || 'Preuve de distribution';
  for(const file of [...files]){
    adminToast('Envoi en cours');
    try{
      const video = file.type.startsWith('video/');
      if(!video && !file.type.startsWith('image/')) throw new Error('Choisissez une photo ou une vidéo.');
      if(video && file.size > ccMedia.MAX_VIDEO_MB * 1024 * 1024) throw new Error(`Vidéo trop lourde (${ccMedia.MAX_VIDEO_MB} Mo maximum). Envoyez-la plutôt sur WhatsApp.`);
      const blob = video ? file : await ccMedia.compressImage(file);
      const id = ccMedia.newId();
      await ccServeur.envoyerMedia(id, blob, { ref, label });
      ccStore.get().medias.push({ id, type: blob.type, ref, label });
      adminToast('Fichier ajouté : visible dans l\'espace du client.');
    }catch(e){ adminToast(e.message); }
    adminRenderMediaList();
  }
}

async function adminSendToClient(){
  const ref = document.getElementById('media-ref-select').value;
  const c = ref && ccStore.getCommandeByRef(ref);
  if(!c){ adminToast('Choisissez une commande.'); return; }
  if(!(await ccStore.updateCommandeStatut(ref, 'Réalisée'))) return;
  const message = `Bonjour ${c.nom}, votre aumône ${ref} a été réalisée. Vos photos et vidéos sont dans votre espace : ${location.origin}/compte`;
  const tel = String(c.contact || '').replace(/\D/g, '');
  const mail = /@/.test(c.contact || '');
  const lien = document.getElementById('send-link');
  lien.href = mail ? `mailto:${encodeURIComponent(c.contact)}?subject=${encodeURIComponent('Votre aumône ' + ref)}&body=${encodeURIComponent(message)}` : `https://wa.me/${tel}?text=${encodeURIComponent(message)}`;
  lien.textContent = mail ? 'Ouvrir l\'email à envoyer' : 'Ouvrir le message WhatsApp à envoyer';
  lien.style.display = '';
  adminToast('Statut passé à « Réalisée ». Il reste à envoyer le message.');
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
