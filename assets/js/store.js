/* ============================================================
   CUISINE CARITATIVE : données du site
   ------------------------------------------------------------
   Contenu de départ (CC_SEED) et accès aux données (ccStore).
   Quand la base en ligne est branchée, serveur.js apporte le vrai
   contenu et enregistre les changements du gérant pour tous les
   visiteurs. Sans elle, le site affiche le contenu de départ et les
   demandes partent par WhatsApp.
   ============================================================ */

const CC_DB_KEY = 'cc_db_v2';

// À augmenter quand les textes publics ci-dessous changent : les visiteurs déjà venus reçoivent
// alors la nouvelle version, sans toucher à leurs aumônes enregistrées.
const CC_CONTENU_VERSION = 2;
const CC_CONTENU_CLES = ['stats', 'contenu', 'articles', 'actions', 'packages', 'cagnottes', 'settings', 'site_images'];

const CC_SEED = {
  packages: [
    { id:'pk-enfants-50', categorie:'enfance', tag:'Le plus demandé', nom:'Panier repas x50 enfants', prix:45000, unite:'/ opération', beneficiaires:50, delai:'5 à 7 jours', description:"Un repas chaud complet préparé et distribué à 50 enfants dans le quartier de votre choix.", actif:true, vedette:true },
    { id:'pk-enfants-100', categorie:'enfance', tag:'Panier repas', nom:'Panier repas x100 enfants', prix:85000, unite:'/ opération', beneficiaires:100, delai:'7 à 10 jours', description:"Le format double pour les écoles, orphelinats ou grands quartiers.", actif:true, vedette:false },
    { id:'pk-famille-1m', categorie:'famille', tag:'Aide durable', nom:'Vivres pour 1 famille / 1 mois', prix:35000, unite:'/ mois', beneficiaires:6, delai:'3 à 5 jours', description:"Un panier de vivres de base livré à une famille pour tenir un mois.", actif:true, vedette:false },
    { id:'pk-famille-3m', categorie:'famille', tag:'Aide durable', nom:'Vivres pour 1 famille / 3 mois', prix:95000, unite:'/ trimestre', beneficiaires:6, delai:'3 à 5 jours', description:"Un accompagnement plus long pour une famille suivie avec nos partenaires de quartier.", actif:true, vedette:false },
    { id:'pk-deuil', categorie:'deuil', tag:'Hommage', nom:'Aumône funérailles', prix:60000, unite:'/ opération', beneficiaires:15, delai:'5 à 7 jours', description:"Distribution de vivres au nom d'un défunt, avec dédicace lue aux familles bénéficiaires.", actif:true, vedette:true },
    { id:'pk-deuil-xl', categorie:'deuil', tag:'Hommage', nom:'Aumône funérailles, grand format', prix:120000, unite:'/ opération', beneficiaires:30, delai:'7 à 10 jours', description:"Pour honorer une mémoire à plus grande échelle.", actif:true, vedette:false },
    { id:'pk-ramadan', categorie:'religieux', tag:'Occasion religieuse', nom:'Aumône Ramadan', prix:70000, unite:'/ opération', beneficiaires:20, delai:'Avant l\'Iftar', description:"Panier repas pour la rupture du jeûne, distribué aux familles du quartier de votre choix.", actif:true, vedette:false },
    { id:'pk-tabaski', categorie:'religieux', tag:'Occasion religieuse', nom:'Aumône Tabaski', prix:80000, unite:'/ opération', beneficiaires:20, delai:'Le jour J', description:"Distribution de viande et vivres à l'occasion de la Tabaski.", actif:true, vedette:false },
    { id:'pk-surmesure', categorie:'surmesure', tag:'Sur-mesure', nom:'Formule sur-mesure', prix:10000, unite:'dès', beneficiaires:0, delai:'Variable', description:"Indiquez votre budget : nous calculons ce qu'il permet de réaliser.", actif:true, vedette:true },
  ],
  commandes: [],
  medias: [],
  avis: [],
  cagnottes: [
    { id:'cg-ramadan', nom:'Ramadan 2027 : 50 familles', description:"Panier repas pour la rupture du jeûne, distribué à 50 familles du quartier.", objectif:500000, collecte:0, contributeurs:0, actif:true },
  ],
  dons_horaire: [],
  regles_agenda: {},
  settings: {
    whatsapp_paiement: 'https://wa.me/22995047907',
paiement: {
      frais: 5, // frais de retrait, en pourcentage, ajoutés au montant
      mtn:  { nom:'MTN Mobile Money', code:'*880#', numero:'0196429075' },
      moov: { nom:'Moov Money', code:'*855#', numero:'0195047907' },
    },
  },
  // ----- Contenu éditable depuis l'admin -----
  actions: [],
  site_images: {},
  stats: {
    accueil: [
      { id:'sa-1', valeur:103400, suffixe:'+', libelle:'plats distribués depuis 2020' },
      { id:'sa-2', valeur:1280, suffixe:'+', libelle:'familles soutenues' },
    ],
    galerie: [
      { id:'sg-1', valeur:103400, suffixe:'+', libelle:'plats distribués' },
      { id:'sg-2', valeur:1280, suffixe:'+', libelle:'familles soutenues' },
    ],
    // Rempli par le gérant quand un rapport vérifié est prêt ; rien ne s'affiche tant que la liste est vide.
    transparence: { titre:'Rapport trimestriel', periode:'', lignes:[] },
  },
  contenu: {
    contacts: [
      { id:'ct-tel', libelle:'WhatsApp / téléphone', valeur:'+229 95 04 79 07', lien:'https://wa.me/22995047907', description:'Pour commander sans passer par le site, ou pour toute urgence.', affichage:'tous' },
      { id:'ct-mail', libelle:'Email', valeur:'contact@cuisinecaritative.bj', lien:'mailto:contact@cuisinecaritative.bj', description:'', affichage:'tous' },
      { id:'ct-zone', libelle:"Zone d'intervention", valeur:'Cotonou et périphérie proche, Bénin.', lien:'', description:'', affichage:'contact' },
      { id:'ct-ville', libelle:'Adresse', valeur:'Cotonou, Bénin', lien:'', description:'', affichage:'pied' },
    ],
    reseaux: [
      { id:'rs-wa', nom:'WhatsApp', icone:'whatsapp', url:'https://wa.me/22995047907' },
    ],
    footer: {
      description:"Depuis 2020, Cuisine Caritative prépare et distribue des repas et des vivres à Cotonou. Nous transformons ce service de terrain en un geste d'aumône simple, sécurisé et suivi, accessible à toute personne où qu'elle soit.",
      copyright:'© 2026 Cuisine Caritative. Tous droits réservés.',
      signature:'Fait avec soin à Cotonou 🇧🇯',
    },
    apropos: {
      hero_badge:'Notre histoire',
      hero_titre:"Née d'un geste de quartier, devenue un service accessible à tous",
      hero_texte:"Cuisine Caritative a démarré en 2020 comme un petit service artisanal : préparer des repas et distribuer des vivres à Cotonou, à la demande, par téléphone. Aujourd'hui, ce même geste se programme en ligne, où que vous soyez.",
      timeline:[
        { id:'tl-1', annee:'2020', texte:"Premiers paniers repas distribués dans le quartier d'Akpakpa, sur demande directe de familles et de proches endeuillés." },
        { id:'tl-2', annee:'2021 – 2022', texte:"Le bouche-à-oreille et WhatsApp deviennent le principal canal de commande ; la demande dépasse la capacité de coordination manuelle." },
        { id:'tl-3', annee:'2023 – 2025', texte:"Structuration de l’entreprise, mise en place d'un suivi photo systématique et premiers partenariats avec des écoles et leaders de quartier." },
        { id:'tl-4', annee:'2026', texte:"Lancement de la plateforme en ligne : commande en trois étapes, échange sur WhatsApp, numéro de suivi et fonctionnalité « 1h de mon salaire »." },
      ],
      mission_titre:"Rendre l'aumône aussi simple qu'un geste du quotidien",
      mission_paragraphes:[
        "Nous croyons que la générosité ne devrait jamais être freinée par le manque de temps, de contacts ou d'organisation. Notre rôle est de porter cette logistique à votre place, avec la même rigueur que si vous étiez sur place.",
        "Nos valeurs : dignité des bénéficiaires, transparence sur l'usage des fonds, et respect des traditions religieuses et culturelles qui donnent son sens à l'aumône.",
      ],
      engagements_titre:'Comment nous protégeons la confiance qui nous est accordée',
      engagements:[
        { id:'en-1', icone:'shield', titre:'Transparence financière', texte:"Vous savez ce que votre aumône finance, et vous recevez la preuve de sa réalisation." },
        { id:'en-2', icone:'heart', titre:'Dignité des bénéficiaires', texte:'Aucune image misérabiliste ; visages floutés sans autorisation explicite.' },
        { id:'en-3', icone:'eye', titre:'Vérification humaine', texte:'Familles identifiées via des leaders de quartier, écoles et ONG locales.' },
      ],
      equipe_titre:'Une petite équipe de terrain, présente depuis le premier jour',
      equipe_texte:"Fondée par une équipe basée à Cotonou, Cuisine Caritative reste avant tout une entreprise de terrain : ce sont les mêmes personnes qui cuisinent, distribuent et prennent les photos de vos aumônes.",
      signalement_badge:'Signaler une famille',
      signalement_titre:'Vous connaissez une famille dans le besoin ?',
      signalement_texte:"Le site n'est pas qu'une boutique d'aumônes : c'est aussi un outil communautaire. Signalez-nous une situation dans votre quartier, en toute confidentialité.",
    },
  },
  articles: [
    { id:'ar-1', titre:"Pourquoi l'aumône garde tout son sens même donnée à distance", date:'2026-09-05', auteur:'Équipe Cuisine Caritative', tone:1, mediaId:'', publie:true,
      extrait:"Un proche loin de Cotonou peut-il vraiment « faire » une aumône sans y être ? Retour sur ce que la tradition en dit, et ce que la technologie change ou pas.",
      contenu:"Un proche loin de Cotonou peut-il vraiment « faire » une aumône sans y être ? Retour sur ce que la tradition en dit, et ce que la technologie change ou pas." },
    { id:'ar-3', titre:'Comment nous identifions les familles réellement dans le besoin', date:'2026-08-02', auteur:'Équipe Cuisine Caritative', tone:3, mediaId:'', publie:true,
      extrait:"Ni au hasard, ni sur simple déclaration : notre méthode de vérification s'appuie sur des relais de quartier, des écoles et des ONG locales.",
      contenu:"Ni au hasard, ni sur simple déclaration : notre méthode de vérification s'appuie sur des relais de quartier, des écoles et des ONG locales." },
    { id:'ar-5', titre:"Ce qu'une entreprise gagne à structurer son action caritative", date:'2026-07-01', auteur:'Équipe Cuisine Caritative', tone:5, mediaId:'', publie:true,
      extrait:"Budget RSE, rapport d'impact, image de marque : pourquoi de plus en plus d'entreprises locales choisissent de sous-traiter leur générosité.",
      contenu:"Budget RSE, rapport d'impact, image de marque : pourquoi de plus en plus d'entreprises locales choisissent de sous-traiter leur générosité." },
    { id:'ar-6', titre:'Photographier la pauvreté sans l\'exploiter', date:'2026-06-18', auteur:'Équipe Cuisine Caritative', tone:6, mediaId:'', publie:true,
      extrait:"Nos règles internes pour raconter une distribution sans misérabilisme : cadrage, consentement, floutage des visages d'enfants.",
      contenu:"Nos règles internes pour raconter une distribution sans misérabilisme : cadrage, consentement, floutage des visages d'enfants." },
  ],
};

function ccLocalDateString(date = new Date()){
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

// Jours ouverts : 4 dons par jour, sauf le dimanche, de 3 à 60 jours à l'avance.
// Les jours modifiés par le gérant (regles) passent avant ; 0 ferme la date.
function ccDisponibilites(regles){
  const dates = {};
  const today = new Date();
  for(let i = 3; i <= 60; i++){
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    if(d.getDay() !== 0) dates[ccLocalDateString(d)] = 4;
  }
  Object.entries(regles || {}).forEach(([iso, cap]) => { if(cap > 0) dates[iso] = Number(cap); else delete dates[iso]; });
  return dates;
}

// Rempli par serveur.js dans l'espace gérant : les données viennent alors du serveur, pas du navigateur
let ccMemoire = null;

function ccLoadDb(){
  if(ccMemoire) return ccMemoire;
  let db;
  try{ db = JSON.parse(localStorage.getItem(CC_DB_KEY)); }catch(e){ console.error('Erreur de lecture du store', e); }
  if(!db || typeof db !== 'object') db = {};
  // Complète les collections manquantes si le schéma évolue
  Object.keys(CC_SEED).forEach(k => { if(!(k in db)) db[k] = JSON.parse(JSON.stringify(CC_SEED[k])); });
  if(!db._en_ligne && db._contenu_version !== CC_CONTENU_VERSION){
    CC_CONTENU_CLES.forEach(k => { db[k] = JSON.parse(JSON.stringify(CC_SEED[k])); });
    db._contenu_version = CC_CONTENU_VERSION;
  }
  db.disponibilites = ccDisponibilites(db.regles_agenda);
  return db;
}

function ccSaveDb(db){
  if(ccMemoire){ ccServeur.pousser(); return true; }
  try{
    localStorage.setItem(CC_DB_KEY, JSON.stringify(db));
    return true;
  } catch(e){
    console.error('Erreur d\'écriture du store (quota localStorage dépassé ?)', e);
    return false;
  }
}

const ccStore = {
  get(){ return ccLoadDb(); },

  // ---------- Packages ----------
  getPackages(onlyActive){
    const db = ccLoadDb();
    return onlyActive ? db.packages.filter(p => p.actif) : db.packages;
  },
  savePackage(pkg){
    const db = ccLoadDb();
    const i = db.packages.findIndex(p => p.id === pkg.id);
    if(i >= 0) db.packages[i] = pkg; else db.packages.push(pkg);
    ccSaveDb(db);
  },
  deletePackage(id){
    const db = ccLoadDb();
    db.packages = db.packages.filter(p => p.id !== id);
    ccSaveDb(db);
  },

  // ---------- Commandes ----------
  getCommandes(){ return ccLoadDb().commandes; },
  getCommandeByRef(ref){ return ccLoadDb().commandes.find(c => c.ref === ref); },
  getCommandesByContact(contact){
    const c = (contact || '').trim().toLowerCase();
    return ccLoadDb().commandes.filter(cm => (cm.contact || '').toLowerCase() === c);
  },
  addCommande(cmd){
    const db = ccLoadDb();
    db.commandes.unshift(cmd);
    ccSaveDb(db);
  },
  updateCommandeStatut(ref, statut){
    const db = ccLoadDb();
    const c = db.commandes.find(c => c.ref === ref);
    if(c){ c.statut = statut; if(ccMemoire) return ccServeur.statut(ref, statut); ccSaveDb(db); }
  },

  // ---------- Cagnottes (dons "1h de mon salaire") ----------
  getCagnottes(onlyActive){
    const db = ccLoadDb();
    return onlyActive ? db.cagnottes.filter(c => c.actif) : db.cagnottes;
  },
  getCagnotteById(id){ return ccLoadDb().cagnottes.find(c => c.id === id); },
  saveCagnotte(cagnotte){
    const db = ccLoadDb();
    const i = db.cagnottes.findIndex(c => c.id === cagnotte.id);
    if(i >= 0) db.cagnottes[i] = cagnotte; else db.cagnottes.push(cagnotte);
    ccSaveDb(db);
  },
  deleteCagnotte(id){
    const db = ccLoadDb();
    db.cagnottes = db.cagnottes.filter(c => c.id !== id);
    ccSaveDb(db);
  },

  // ---------- Aumônes "1h de mon salaire" ----------
  getDonsHoraire(){ return ccLoadDb().dons_horaire; },
  getDonHoraireByRef(ref){ return ccLoadDb().dons_horaire.find(d => d.ref === ref); },
  getDonsHoraireByContact(contact){
    const c = (contact || '').trim().toLowerCase();
    return ccLoadDb().dons_horaire.filter(d => (d.contact || '').toLowerCase() === c);
  },
  addDonHoraire(don){
    const db = ccLoadDb();
    db.dons_horaire.unshift(don);
    ccSaveDb(db);
  },
  updateDonHoraireStatut(ref, statut){
    const db = ccLoadDb();
    const d = db.dons_horaire.find(d => d.ref === ref);
    if(d){ d.statut = statut; if(ccMemoire) return ccServeur.statut(ref, statut); ccSaveDb(db); }
  },

  // ---------- Disponibilités (agenda admin) ----------
  getDisponibilites(){ return ccLoadDb().disponibilites; },
  setDateCapacite(dateIso, capacite){
    const db = ccLoadDb();
    db.regles_agenda[dateIso] = Math.max(0, Number(capacite) || 0);
    db.disponibilites = ccDisponibilites(db.regles_agenda);
    ccSaveDb(db);
  },
  // Dons déjà prévus ce jour-là (compte du serveur quand il est branché)
  prisLe(dateIso){
    const db = ccLoadDb();
    return db._pris ? (db._pris[dateIso] || 0) : db.commandes.filter(c => c.date === dateIso).length;
  },
  isDateDisponible(dateIso){ return this.getPlacesRestantes(dateIso) > 0; },
  getPlacesRestantes(dateIso){ return Math.max(0, (ccLoadDb().disponibilites[dateIso] || 0) - this.prisLe(dateIso)); },

  // ---------- Paramètres (lien WhatsApp de paiement, etc.) ----------
  getPaiement(){
    const d = CC_SEED.settings.paiement, p = (ccLoadDb().settings || {}).paiement || {};
    return { frais: p.frais ?? d.frais, mtn: { ...d.mtn, ...p.mtn }, moov: { ...d.moov, ...p.moov } };
  },
  getSettings(){ return ccLoadDb().settings; },
  saveSettings(settings){
    const db = ccLoadDb();
    db.settings = { ...db.settings, ...settings };
    ccSaveDb(db);
  },

  // ---------- Médias ----------
  getMedias(){ return ccLoadDb().medias; },
  getMediasByRef(ref){ return ccLoadDb().medias.filter(m => m.ref === ref); },
  addMedia(media){
    const db = ccLoadDb();
    db.medias.push(media);
    return ccSaveDb(db);
  },

  // ---------- Avis ----------
  getAvis(onlyPublished){
    const db = ccLoadDb();
    return onlyPublished ? db.avis.filter(a => a.publie) : db.avis;
  },
  addAvis(avis){
    const db = ccLoadDb();
    db.avis.unshift(avis);
    ccSaveDb(db);
  },
  setAvisPublie(id, publie){
    const db = ccLoadDb();
    const a = db.avis.find(a => a.id === id);
    if(a){ a.publie = publie; if(ccMemoire) return ccServeur.publierAvis(id, publie); ccSaveDb(db); }
  },

  // ---------- Nos actions (galerie photos / vidéos) ----------
  getActions(){ return ccLoadDb().actions; },
  getActionById(id){ return ccLoadDb().actions.find(a => a.id === id); },
  saveAction(action){
    const db = ccLoadDb();
    const i = db.actions.findIndex(a => a.id === action.id);
    if(i >= 0) db.actions[i] = action; else db.actions.unshift(action);
    return ccSaveDb(db);
  },
  deleteAction(id){
    const db = ccLoadDb();
    db.actions = db.actions.filter(a => a.id !== id);
    return ccSaveDb(db);
  },

  // ---------- Images personnalisées du site (emplacements) ----------
  getSiteImages(){ return ccLoadDb().site_images || {}; },
  setSiteImage(slotId, data){
    const db = ccLoadDb();
    if(!db.site_images) db.site_images = {};
    if(data) db.site_images[slotId] = data; else delete db.site_images[slotId];
    return ccSaveDb(db);
  },

  // ---------- Statistiques éditables ----------
  getStats(){ return ccLoadDb().stats; },
  saveStats(stats){
    const db = ccLoadDb();
    db.stats = stats;
    return ccSaveDb(db);
  },

  // ---------- Contenu éditorial (contacts, réseaux, À propos, pied de page) ----------
  getContenu(){ return ccLoadDb().contenu; },
  saveContenu(contenu){
    const db = ccLoadDb();
    db.contenu = contenu;
    return ccSaveDb(db);
  },

  // ---------- Articles du blog ----------
  getArticles(onlyPublished){
    const list = ccLoadDb().articles.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return onlyPublished ? list.filter(a => a.publie) : list;
  },
  getArticleById(id){ return ccLoadDb().articles.find(a => a.id === id); },
  saveArticle(article){
    const db = ccLoadDb();
    const i = db.articles.findIndex(a => a.id === article.id);
    if(i >= 0) db.articles[i] = article; else db.articles.unshift(article);
    return ccSaveDb(db);
  },
  deleteArticle(id){
    const db = ccLoadDb();
    db.articles = db.articles.filter(a => a.id !== id);
    return ccSaveDb(db);
  },

  // ---------- Export ----------
  exportAll(){ return ccLoadDb(); },
};

// ---------- Utilitaires ----------
// Les espaces client et gérant sont dans un sous-dossier
const ccRacine = () => /\/(compte|admin)(\/|$)/.test(location.pathname) ? '../' : '';
const ccIcone = (nom) => `<svg class="ico" aria-hidden="true"><use href="${ccRacine()}assets/img/icones.svg#${nom}"/></svg>`;
function ccFormatFcfa(n){ return (Number(n) || 0).toLocaleString('fr-FR') + ' FCFA'; }
// Bouton « voir le mot de passe » sur chaque champ de mot de passe
function ccMotsDePasse(){
  document.querySelectorAll('input[type=password]').forEach(champ => {
    const boite = document.createElement('span');
    boite.className = 'champ-mdp';
    champ.replaceWith(boite); boite.append(champ);
    const b = document.createElement('button');
    b.type = 'button';
    const dire = () => {
      const cache = champ.type === 'password';
      b.innerHTML = ccIcone(cache ? 'eye' : 'eye-off');
      b.setAttribute('aria-label', cache ? 'Afficher le mot de passe' : 'Masquer le mot de passe');
    };
    b.addEventListener('click', () => { champ.type = champ.type === 'password' ? 'text' : 'password'; dire(); champ.focus(); });
    dire(); boite.append(b);
  });
}
function ccDownloadJson(filename, data){
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}
function ccDownloadCsv(filename, rows){
  if(!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = v => `"${String(v ?? '').replace(/"/g,'""')}"`;
  const csv = [headers.join(','), ...rows.map(r => headers.map(h => escape(r[h])).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}
function ccDownloadText(filename, text, mime){
  const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}
