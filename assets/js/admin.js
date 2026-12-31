/* ============================================================
   CUISINE CARITATIVE — Espace admin (démo front-end)
   ============================================================ */

const $id = (id) => document.getElementById(id);

const ADMIN_NAV = [
  { group:'Activité' },
  { href:'dashboard.html', label:'Tableau de bord', icon:'layout-dashboard' },
  { href:'commandes.html', label:'Commandes', icon:'receipt-text' },
  { href:'dons-horaire.html', label:'Dons "1h de salaire"', icon:'clock' },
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

function adminRenderShell(activeHref, title, subtitle){
  const navHtml = ADMIN_NAV.map(item => item.group
    ? `<div class="admin-group">${item.group}</div>`
    : `<a href="${item.href}" class="${item.href===activeHref?'active':''}">${ccIcone(item.icon)} ${item.label}</a>`).join('');
  document.getElementById('admin-sidebar').innerHTML = `
    <div class="brand-mini"><img src="../assets/img/logo-icone.png" alt=""><span>Espace gérant</span></div>
    <nav class="admin-nav">${navHtml}</nav>
    <div class="admin-foot">
      <p id="admin-etat" class="admin-etat" role="status"></p>
      <a href="#" id="admin-logout">${ccIcone('log-out')} Se déconnecter</a>
    </div>`;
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
  'index':'Accueil', 'comment-ca-marche':'Comment ça marche', 'packages':'Nos packages', 'commande':'Faire un don',
  'don-horaire':'1h de mon salaire', 'galerie':'Nos actions', 'organisations':'Entreprises', 'a-propos':'À propos',
  'blog':'Blog', 'article':'Article de blog', 'contact':'Contact', 'suivi':'Suivi de don', 'mentions-legales':'Transparence',
  'avis':'Avis des donateurs', 'compte-index':'Espace donateur (connexion)', 'compte-tableau-de-bord':'Espace donateur (tableau de bord)',
};
// Les anciennes données stockaient « index.html » ; les nouvelles « index »
function adminNormPage(p){ return String(p || '').replace(/\.html$/, '') || 'index'; }
function adminPageLabel(key){ return ADMIN_PAGE_NAMES[adminNormPage(key)] || adminNormPage(key); }
function adminEsc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])); }

function adminRenderDashboard(){
  const db = ccStore.get();
  const dh = db.dons_horaire || [];
  const totalDons = db.commandes.length + dh.length;
  const montantTotal = db.commandes.reduce((s,c) => s + (Number(c.prix)||0), 0) + dh.reduce((s,d) => s + (Number(d.montant)||0), 0);
  const familles = db.commandes.reduce((s,c) => {
    const pkg = db.packages.find(p => p.nom === c.package);
    return s + (pkg ? (pkg.beneficiaires||0) : 0);
  }, 0);

  document.getElementById('kpi-dons').textContent = totalDons;
  document.getElementById('kpi-montant').textContent = ccFormatFcfa(montantTotal);
  document.getElementById('kpi-beneficiaires').textContent = familles;

  const recent = db.commandes.slice(0, 6);
  document.getElementById('recent-orders').innerHTML = recent.length ? recent.map(c => `
    <tr>
      <td><b>${adminEsc(c.ref)}</b></td>
      <td>${adminEsc(c.nom || '—')}</td>
      <td>${adminEsc(c.package)}</td>
      <td>${ccFormatFcfa(c.prix)}</td>
      <td><span class="status-pill ${adminStatusClass(c.statut)}">${adminEsc(c.statut)}</span></td>
    </tr>`).join('') : '<tr><td colspan="5" class="hint">Aucune commande pour le moment.</td></tr>';
}

function adminStatusClass(s){
  return { 'Reçue':'status-recue', 'Confirmée':'status-confirmee', 'En préparation':'status-preparation', 'Réalisée':'status-realisee' }[s] || 'status-recue';
}

/* ---------- Commandes ---------- */
function adminRenderCommandes(){
  const tbody = document.getElementById('commandes-body');
  const db = ccStore.get();
  if(!db.commandes.length){ tbody.innerHTML = '<tr><td colspan="7" class="hint">Aucune commande.</td></tr>'; return; }
  tbody.innerHTML = db.commandes.map(c => `
    <tr>
      <td><b>${adminEsc(c.ref)}</b></td>
      <td>${adminEsc(c.nom||'—')}<br><span class="hint">${adminEsc(c.contact||'')}</span></td>
      <td>${adminEsc(c.package)}</td>
      <td>${ccFormatFcfa(c.prix)}</td>
      <td>${adminEsc(c.date||'—')}</td>
      <td>
        <select data-ref="${adminEsc(c.ref)}" class="statut-select">
          ${['Reçue','Confirmée','En préparation','Réalisée'].map(s => `<option value="${s}" ${s===c.statut?'selected':''}>${s}</option>`).join('')}
        </select>
      </td>
      <td><a href="medias.html?ref=${encodeURIComponent(c.ref)}" class="btn btn-sm btn-outline">Envoyer médias</a></td>
    </tr>`).join('');

  tbody.querySelectorAll('.statut-select').forEach(sel => {
    sel.addEventListener('change', () => {
      ccStore.updateCommandeStatut(sel.getAttribute('data-ref'), sel.value);
      adminToast('Statut mis à jour.');
    });
  });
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
        <button class="btn btn-sm btn-vert f-save">Enregistrer</button>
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
  select.innerHTML = commandes.map(c => `<option value="${adminEsc(c.ref)}">${adminEsc(c.ref)} — ${adminEsc(c.nom || 'client')} (${adminEsc(c.package)})</option>`).join('');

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
    if(!confirm('Supprimer ce fichier ? Le donateur ne le verra plus.')) return;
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
      adminToast('Fichier ajouté : visible dans l\'espace du donateur.');
    }catch(e){ adminToast(e.message); }
    adminRenderMediaList();
  }
}

async function adminSendToClient(){
  const ref = document.getElementById('media-ref-select').value;
  const c = ref && ccStore.getCommandeByRef(ref);
  if(!c){ adminToast('Choisissez une commande.'); return; }
  if(!(await ccStore.updateCommandeStatut(ref, 'Réalisée'))) return;
  const message = `Bonjour ${c.nom}, votre don ${ref} a été réalisé. Vos photos et vidéos sont dans votre espace : ${location.origin}/compte`;
  const tel = String(c.contact || '').replace(/\D/g, '');
  const mail = /@/.test(c.contact || '');
  const lien = document.getElementById('send-link');
  lien.href = mail ? `mailto:${encodeURIComponent(c.contact)}?subject=${encodeURIComponent('Votre don ' + ref)}&body=${encodeURIComponent(message)}` : `https://wa.me/${tel}?text=${encodeURIComponent(message)}`;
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
      <td><button class="btn btn-sm ${a.publie?'btn-outline':'btn-vert'}" data-id="${a.id}" data-next="${!a.publie}">${a.publie?'Dépublier':'Publier'}</button></td>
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

/* ---------- Dons "1h de mon salaire" ---------- */
function adminRenderDonsHoraire(){
  const tbody = document.getElementById('dons-horaire-body');
  const list = ccStore.getDonsHoraire();
  tbody.innerHTML = list.length ? list.map(d => `
    <tr>
      <td><b>${adminEsc(d.ref)}</b></td>
      <td>${adminEsc(d.nom||'—')}<br><span class="hint">${adminEsc(d.contact||'')}</span></td>
      <td>${adminEsc(d.cagnotteNom||'—')}</td>
      <td>${ccFormatFcfa(d.montant)}${d.recurrent ? ' <span class="hint">/mois</span>' : ''}</td>
      <td>${d.creeLe||'—'}</td>
      <td>
        <select data-ref="${adminEsc(d.ref)}" class="hw-statut-select">
          ${['Reçu','Confirmé'].map(s => `<option value="${s}" ${s===d.statut?'selected':''}>${s}</option>`).join('')}
        </select>
      </td>
    </tr>`).join('') : '<tr><td colspan="6" class="hint">Aucun don « 1h de salaire » pour le moment.</td></tr>';

  tbody.querySelectorAll('.hw-statut-select').forEach(sel => {
    sel.addEventListener('change', () => {
      ccStore.updateDonHoraireStatut(sel.getAttribute('data-ref'), sel.value);
      adminToast('Statut mis à jour.');
    });
  });
}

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
        <button class="btn btn-sm btn-vert f-save">Enregistrer</button>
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
  }).join('') : '<p class="hint">Aucun jour ouvert pour l\'instant — cliquez sur le calendrier pour en ouvrir.</p>';
}

/* ---------- Paramètres ---------- */
function adminRenderSettings(){
  document.getElementById('set-whatsapp').value = ccStore.getSettings().whatsapp_paiement || '';
}

function adminSaveSettings(){
  const whatsapp = document.getElementById('set-whatsapp').value.trim();
  if(!/^https:\/\/wa\.me\/\d{8,15}$/.test(whatsapp)){ adminToast('Lien non reconnu. Exemple : https://wa.me/22995047907'); return; }
  ccStore.saveSettings({ whatsapp_paiement: whatsapp });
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
