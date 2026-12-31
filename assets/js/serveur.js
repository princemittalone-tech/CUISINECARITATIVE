/* ============================================================
   CUISINE CARITATIVE : lien entre les pages et la base en ligne
   (voir api/site.js). À charger juste après store.js.
   ============================================================ */
const ccServeur = (function(){
  const RACINE = '/api/site';
  const CLE_ACTIF = 'cc_en_ligne', CLE_DONS = 'cc_mes_dons', CLE_GERANT = 'cc_gerant_vu';
  // nom côté serveur -> nom dans le store
  const CLES = { packages:'packages', cagnottes:'cagnottes', stats:'stats', contenu:'contenu', articles:'articles', actions:'actions', site_images:'site_images', settings:'settings', disponibilites:'regles_agenda' };

  const lire = (k) => { try{ return localStorage.getItem(k); }catch(e){ return null; } };
  const ecrire = (k, v) => { try{ v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); }catch(e){} };
  const actif = () => lire(CLE_ACTIF) === '1';

  async function appel(methode, action, corps, params){
    let r;
    try{
      r = await fetch(`${RACINE}?${new URLSearchParams({ a: action, ...(params || {}) })}`, {
        method: methode, credentials: 'same-origin',
        headers: { 'x-cc': '1', ...(corps ? { 'Content-Type': corps instanceof Blob ? 'application/octet-stream' : 'application/json' } : {}) },
        body: corps ? (corps instanceof Blob ? corps : JSON.stringify(corps)) : undefined,
      });
    }catch(e){ throw Object.assign(new Error('Connexion impossible. Vérifiez votre réseau internet.'), { code: 0 }); }
    let d = null;
    try{ d = await r.json(); }catch(e){}
    if(!r.ok || !d) throw Object.assign(new Error((d && d.erreur) || 'Service indisponible pour le moment.'), { code: r.ok ? 404 : r.status });
    return d;
  }

  function verser(db, contenu){
    Object.entries(CLES).forEach(([serveur, local]) => {
      db[local] = JSON.parse(JSON.stringify(contenu[serveur] || CC_SEED[local]));
    });
  }

  /* ---------- Pages publiques ---------- */
  async function actualiser(){
    let d;
    try{ d = await appel('GET', 'public', null, lire(CLE_GERANT) ? { t: Date.now() } : null); }
    catch(e){ if(e.code === 503 || e.code === 404) ecrire(CLE_ACTIF, null); return false; }
    ecrire(CLE_ACTIF, '1');
    const avant = localStorage.getItem(CC_DB_KEY);
    const db = ccLoadDb();
    verser(db, d.contenu);
    db.avis = d.avis.map(a => ({ ...a, publie: true }));
    db._pris = d.pris; db._en_ligne = true;
    db.disponibilites = ccDisponibilites(db.regles_agenda);
    ccSaveDb(db);
    if(localStorage.getItem(CC_DB_KEY) !== avant) document.dispatchEvent(new CustomEvent('cc:maj'));
    return true;
  }

  /* ---------- Dons et espace client ---------- */
  const mesDons = () => { try{ return JSON.parse(lire(CLE_DONS)) || []; }catch(e){ return []; } };
  async function enregistrerDon(don){
    const r = await appel('POST', 'don', don);
    ecrire(CLE_DONS, JSON.stringify([{ ref: r.ref, cle: r.cle }, ...mesDons()].slice(0, 50)));
    return r;
  }

  /* ---------- Espace gérant ---------- */
  let envoye = {}, file = Promise.resolve(), attente = 0;
  function indicateur(texte, erreur){
    const s = document.getElementById('admin-etat');
    if(s){ s.textContent = texte; s.classList.toggle('erreur', !!erreur); }
  }
  function enFile(tache){
    attente++; indicateur('Enregistrement en cours');
    const p = file.then(tache).then(
      () => { attente--; if(!attente) indicateur('Tout est enregistré en ligne'); return true; },
      (e) => {
        attente--; indicateur('Non enregistré : ' + e.message, true);
        if(typeof adminToast === 'function') adminToast('Non enregistré : ' + e.message);
        if(e.code === 401) setTimeout(() => { location.href = '/admin/index.html'; }, 1800);
        return false;
      });
    file = p; return p;
  }
  function pousser(){
    Object.entries(CLES).forEach(([serveur, local]) => {
      const v = JSON.stringify(ccMemoire[local]);
      if(v === envoye[local]) return;
      const avant = envoye[local]; envoye[local] = v;
      enFile(() => appel('PUT', 'contenu', { cle: serveur, valeur: JSON.parse(v) }).catch(e => { if(envoye[local] === v) envoye[local] = avant; throw e; }));
    });
  }
  async function ouvrirGerant(){
    const d = await appel('GET', 'gerant');
    ecrire(CLE_ACTIF, '1'); ecrire(CLE_GERANT, '1');
    const db = JSON.parse(JSON.stringify(CC_SEED));
    verser(db, d.contenu);
    db.commandes = d.dons.filter(x => x.type === 'don');
    db.dons_horaire = d.dons.filter(x => x.type === 'heure');
    db._whatsapp_auto = d.whatsappAuto; db.medias = d.medias; db.avis = d.avis; db._pris = d.pris; db._en_ligne = true;
    db.disponibilites = ccDisponibilites(db.regles_agenda);
    ccMemoire = db;
    Object.values(CLES).forEach(k => { envoye[k] = JSON.stringify(db[k]); });
  }
  window.addEventListener('beforeunload', (e) => { if(attente){ e.preventDefault(); e.returnValue = ''; } });

  // Le client connecté, ou null. Une seule question au serveur par page.
  let moiPromesse = null;
  const moi = () => moiPromesse || (moiPromesse = appel('GET', 'moi').then(m => m.connecte ? m : null, () => null));

  return {
    moi, appel, actif, actualiser, enregistrerDon, mesDons, ouvrirGerant, pousser,
    oublierGerant(){ ecrire(CLE_GERANT, null); },
    garderDon(ref, cle){ if(!mesDons().some(d => d.ref === ref)) ecrire(CLE_DONS, JSON.stringify([{ ref, cle }, ...mesDons()].slice(0, 50))); },
    async preuve(ref, cle, id){
      const r = await fetch(`${RACINE}?a=preuve`, { method: 'POST', credentials: 'same-origin', headers: { 'x-cc': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ ref, cle, id }) });
      if(!r.ok) throw new Error('Preuve indisponible.');
      return URL.createObjectURL(await r.blob());
    },
    oublierDons(){ ecrire(CLE_DONS, null); },
    // Renvoie le message destiné au client, ou null
    async statut(ref, statut){
      let r = null;
      await enFile(async () => { r = await appel('PUT', 'statut', { ref, statut }); });
      return r;
    },
    prevenu: (ref) => enFile(() => appel('POST', 'prevenu', { ref })),
    publierAvis: (id, publie) => enFile(() => appel('PUT', 'avis', { id, publie })),
    urlMedia: (id) => `${RACINE}?a=media&id=${encodeURIComponent(id)}`,
    async envoyerMedia(id, blob, plus){
      await appel('POST', 'media', new Blob([blob], { type: 'application/octet-stream' }), { id, type: blob.type, ...(plus || {}) });
      return id;
    },
  };
})();
