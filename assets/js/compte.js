/* ============================================================
   CUISINE CARITATIVE : espace client
   Compte, dons, photos et avis viennent de la base en ligne.
   ============================================================ */
const compteEsc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const compteDate = (iso) => iso ? iso.split('-').reverse().join('/') : '';

// Commande dont le client vient de confirmer l'envoi sur WhatsApp
function compteEnvoi(){ try{ return JSON.parse(sessionStorage.getItem('cc_envoi')); }catch(e){ return null; } }

/* ---------- Connexion et création ---------- */
function compteInitAcces(){
  ccMotsDePasse();
  // Le bouton de création s'active quand la case est cochée et le mot de passe assez sûr
  const passe = document.getElementById('re-pass'), accord = document.getElementById('re-accord'), regles = { longueur: (p) => p.length >= 8, lettre: (p) => /\p{L}/u.test(p), chiffre: (p) => /\d/.test(p) };
  const controler = () => {
    let tout = true;
    Object.entries(regles).forEach(([nom, ok]) => { const bon = ok(passe.value); tout = tout && bon; document.querySelector(`[data-regle="${nom}"]`).classList.toggle('ok', bon); });
    document.getElementById('re-envoyer').disabled = !(tout && accord.checked);
  };
  passe.addEventListener('input', controler); accord.addEventListener('change', controler); controler();
  const formulaires = { login: document.getElementById('login-form'), register: document.getElementById('register-form') };
  const montrer = (nom) => ['login', 'register'].forEach(n => {
    const onglet = document.getElementById('tab-' + n);
    onglet.classList.toggle('btn-outline', n !== nom);
    onglet.style.border = n === nom ? '' : 'none';
    formulaires[n].style.display = n === nom ? 'block' : 'none';
  });
  const brancher = (form, erreurId, action, lire) => form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const erreur = document.getElementById(erreurId), bouton = form.querySelector('[type="submit"]');
    erreur.style.display = 'none'; bouton.disabled = true;
    try{
      // Les aumônes faites sur cet appareil sont ajoutés à l'espace grâce à leur clé secrète
      await ccServeur.appel('POST', action, { ...lire(), cles: ccServeur.mesDons() });
      ccServeur.oublierDons();
      try{ localStorage.setItem('cc_compte', lire().contact); }catch(e){}
      location.href = '/compte/tableau-de-bord.html';
    }catch(err){ erreur.textContent = err.message; erreur.style.display = 'block'; bouton.disabled = false; }
  });
  const v = (id) => document.getElementById(id).value;
  document.getElementById('tab-login').addEventListener('click', () => montrer('login'));
  document.getElementById('tab-register').addEventListener('click', () => montrer('register'));
  brancher(formulaires.login, 'login-error', 'connexion-donateur', () => ({ contact: v('li-contact'), motdepasse: v('li-pass') }));
  brancher(formulaires.register, 'register-error', 'inscription', () => ({ nom: v('re-nom'), contact: v('re-contact'), motdepasse: v('re-pass'), consentement: accord.checked }));
  let connu = {};
  try{ connu = JSON.parse(localStorage.getItem('cc_moi')) || {}; }catch(e){}
  if(connu.nom) document.getElementById('re-nom').value = connu.nom;
  if(connu.contact) ['re-contact', 'li-contact'].forEach(id => { document.getElementById(id).value = connu.contact; });
  // Déjà venu sur cet appareil : connexion. Sinon, création.
  let habitue = '';
  try{ habitue = localStorage.getItem('cc_compte') || ''; }catch(e){}
  if(habitue) document.getElementById('li-contact').value = habitue;
  const envoi = compteEnvoi();
  if(envoi){
    const box = document.getElementById('envoi-fait');
    box.innerHTML = `<p><b>Commande ${compteEsc(envoi.ref)} enregistrée.</b></p><p>${habitue ? 'Connectez-vous' : 'Créez votre espace ou connectez-vous'} pour la suivre et recevoir vos preuves.</p>${envoi.cle ? `<p><a class="lien" href="/suivi#${encodeURIComponent(envoi.cle)}.${encodeURIComponent(envoi.ref)}">Voir ma commande sans compte</a></p>` : ''}`;
    box.hidden = false;
  }
  if(ccServeur.mesDons().length){
    montrer(habitue ? 'login' : 'register');
    document.getElementById('dons-en-attente').hidden = !!envoi;
  }
  ccServeur.moi().then(m => { if(m) location.href = '/compte/tableau-de-bord.html'; });
}

/* ---------- Tableau de bord ---------- */
const compteFormule = (d) => ccStore.getPackages(false).find(p => p.nom === d.package) || { categorie: d.type === 'heure' ? 'religieux' : 'surmesure' };
const COMPTE_ETAPES = [['Reçue', 'Demande reçue'], ['Confirmée', 'Paiement vérifié, date confirmée'], ['En préparation', 'Repas en préparation'], ['Réalisée', 'Distribution réalisée']];

function compteAfficherFormules(){ renderPackageGrid('compte-pkg-grid', { featuredOnly: true, limit: 2 }); }
document.addEventListener('cc:maj', compteAfficherFormules);

// Panneau de droite : le don en cours, ou à défaut le dernier
function compteAfficherSuivi(){
  const box = document.getElementById('don-suivi'), dons = compteDonnees.dons;
  const d = dons.find(x => x.statut !== 'Réalisée') || dons[0];
  if(!d){ box.hidden = true; return; }
  const statut = ({ 'Reçu':'Reçue', 'Confirmé':'Confirmée', 'Réalisé':'Réalisée' })[d.statut] || d.statut;
  const rang = Math.max(0, COMPTE_ETAPES.findIndex(e => e[0] === statut));
  const ligne = (icone, texte) => texte ? `<li>${ccIcone(icone)}<span>${compteEsc(texte)}</span></li>` : '';
  box.innerHTML = `
    <h2>${rang === 3 ? 'Ma dernière aumône' : 'Mon aumône en cours'}</h2>
    <div class="aside-photo" ${ccPhotoFormule(compteFormule(d))}></div>
    <h3>${compteEsc(compteTitre(d))}</h3>
    <ul>${ligne('tag', d.ref)}${ligne('calendar-days', compteDate(d.date))}${ligne('map-pin', d.pays || d.zone)}</ul>
    <ol class="suivi-etapes">${COMPTE_ETAPES.map((e, i) => `<li class="${i <= rang ? 'fait' : ''}"${i === rang ? ' aria-current="step"' : ''}>${e[1]}</li>`).join('')}</ol>
    <p class="aside-total"><span>Total</span><b>${ccFormatFcfa(compteMontant(d))}</b></p>`;
  ccMedia.applySlots(box);
}

let compteDonnees = null;

async function compteOuvrir(){
  try{
    if(ccServeur.mesDons().length){
      await ccServeur.appel('POST', 'rattacher', { cles: ccServeur.mesDons() });
      ccServeur.oublierDons();
    }
    compteDonnees = await ccServeur.appel('GET', 'espace');
  }catch(e){
    if([401, 404, 503].includes(e.code)){ location.href = '/compte/index.html'; return; }
    document.getElementById('historique').innerHTML = `<div class="don-vide"><p>${compteEsc(e.message)}</p></div>`;
    return;
  }
  document.getElementById('client-name').textContent = compteDonnees.nom;
  document.getElementById('client-prenom').textContent = (compteDonnees.nom || '').trim().split(/\s+/)[0];
  document.getElementById('client-initiale').textContent = (compteDonnees.nom || '').trim().charAt(0).toUpperCase();
  document.getElementById('client-email').textContent = compteDonnees.contact;
  const envoi = compteEnvoi(), vient = envoi && compteDonnees.dons.find(d => d.ref === envoi.ref);
  if(vient){
    sessionStorage.removeItem('cc_envoi');
    const dit = vient.paiementDeclare || compteConfirme(vient);
    document.querySelector('.espace-colonnes').insertAdjacentHTML('beforebegin', `<div class="envoi-fait" role="status"><p><b>Commande ${compteEsc(vient.ref)} enregistrée.</b> ${dit ? 'Nous vérifions votre paiement, puis nous vous écrivons sur WhatsApp à chaque étape.' : "Votre envoi n'a pas pu être noté."}</p><p><a class="lien" href="${compteLien(vient)}">${dit ? 'Message pas encore parti ? Le renvoyer' : 'Confirmer à nouveau'}</a></p></div>`);
  }
  compteAfficherDons();
  compteAfficherSuivi();
  compteInitAvis();
  compteAfficherFormules();
  document.getElementById('logout-link').addEventListener('click', async (e) => {
    e.preventDefault();
    await ccServeur.appel('POST', 'deconnexion-donateur', {}).catch(() => {});
    location.href = '/compte/index.html';
  });
  document.getElementById('delete-link').addEventListener('click', async (e) => {
    e.preventDefault();
    if(!confirm('Supprimer votre espace et vos avis ? Vos aumônes restent dans la comptabilité de Cuisine Caritative.')) return;
    try{ await ccServeur.appel('POST', 'supprimer-compte', {}); localStorage.removeItem('cc_compte'); location.href = '/'; }catch(err){ alert(err.message); }
  });
}

const compteLien = (d) => d.cle ? `/suivi#${d.cle}.${d.ref}` : '/suivi';
const compteMontant = (d) => Number(d.type === 'heure' ? d.montant : d.prix) || 0;
const compteTitre = (d) => d.type === 'heure' ? `1h de mon salaire${d.cagnotteNom ? ' : ' + d.cagnotteNom : ''}` : d.package;
const compteStatut = (s) => ({ 'Confirmée':'status-confirmee', 'Confirmé':'status-confirmee', 'En préparation':'status-preparation', 'Réalisée':'status-realisee' }[s] || 'status-recue');
// Une demande reçue n'est pas encore une aumône payée : elle ne compte pas dans les totaux
const compteConfirme = (d) => !['Reçue', 'Reçu'].includes(d.statut);

function compteAfficherDons(){
  const { dons, medias } = compteDonnees, confirmes = dons.filter(compteConfirme);
  document.getElementById('stat-dons').textContent = dons.length;
  document.getElementById('stat-montant').textContent = ccFormatFcfa(confirmes.reduce((s, d) => s + compteMontant(d), 0));
  document.getElementById('stat-personnes').textContent = dons.filter(d => d.statut === 'Réalisée').reduce((s, d) => s + (Number(d.beneficiaires) || 0), 0);

  document.getElementById('historique').innerHTML = dons.length ? dons.map(d => {
    const photos = medias.filter(m => m.ref === d.ref).length;
    return `<article class="don-card">
      <div class="don-photo" ${ccPhotoFormule(compteFormule(d))}></div>
      <div class="don-infos">
        <h3>${compteEsc(compteTitre(d))}</h3>
        <p>${compteEsc(d.ref)}${d.date ? ' · prévu le ' + compteDate(d.date) : ' · demandé le ' + compteDate(d.creeLe)}</p>
        <p style="margin-top:10px;"><span class="status-pill ${compteStatut(d.statut)}">${compteConfirme(d) ? compteEsc(d.statut) : d.paiementDeclare ? 'Paiement à vérifier' : 'À régler'}</span></p>
      </div>
      <div>
        <p class="don-montant">${ccFormatFcfa(compteMontant(d))}</p>
        <div class="don-actions" style="margin-top:10px;">
          <button type="button" class="btn btn-sm btn-outline" data-recu="${compteEsc(d.ref)}">${compteConfirme(d) ? 'Reçu' : 'Récapitulatif'}</button>
          ${compteConfirme(d) ? '' : `<a class="btn btn-sm btn-accent" href="${compteLien(d)}">${d.paiementDeclare ? 'Voir le paiement' : 'Régler'}</a>`}
          ${photos ? `<a class="btn btn-sm btn-bleu" href="#media-section">${photos} photo${photos > 1 ? 's' : ''} ou vidéo${photos > 1 ? 's' : ''}</a>` : ''}
        </div>
      </div>
    </article>`;
  }).join('') : `<div class="don-vide"><h3>Aucune aumône pour le moment</h3><p>Vos prochaines aumônes apparaîtront ici dès que vous les ferez en étant connecté.</p><a href="/commande.html" class="btn btn-accent">Faire une première aumône</a></div>`;
  ccMedia.applySlots(document.getElementById('historique'));
  document.querySelectorAll('[data-recu]').forEach(b => b.addEventListener('click', () => compteRecu(b.getAttribute('data-recu'))));

  const gal = document.getElementById('client-media-gallery');
  gal.innerHTML = medias.length ? medias.map(m => {
    const u = ccServeur.urlMedia(m.id);
    return m.type.startsWith('video')
      ? `<figure class="preuve"><video src="${u}" controls playsinline preload="metadata"></video><figcaption>${compteEsc(m.label)}</figcaption></figure>`
      : `<figure class="preuve"><a href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="${compteEsc(m.label)}" loading="lazy"></a><figcaption>${compteEsc(m.label)}</figcaption></figure>`;
  }).join('') : '<p class="hint">Vos photos et vidéos apparaîtront ici dès que votre distribution aura été réalisée.</p>';
}

function compteRecu(ref){
  const d = compteDonnees.dons.find(x => x.ref === ref);
  if(!d) return;
  const ok = compteConfirme(d), e = compteEsc;
  const ligne = (a, b) => b ? `<tr><td>${a}</td><td>${e(b)}</td></tr>` : '';
  ccDownloadText(`${ok ? 'recu' : 'recapitulatif'}-${ref}.html`, `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><title>${ok ? 'Reçu' : 'Récapitulatif'} ${e(ref)}</title>
<style>body{font-family:Arial,sans-serif;color:#1C1A16;max-width:700px;margin:40px auto;padding:0 20px}h1{color:#123F59;font-size:1.4rem}table{width:100%;border-collapse:collapse;margin-top:24px}td{padding:10px;border-bottom:1px solid #eee}.total td{font-weight:bold;font-size:1.1rem;color:#123F59}</style></head><body>
<h1>Cuisine Caritative</h1><p>Cotonou, Bénin<br>contact@cuisinecaritative.bj</p>
<p><b>${ok ? "Reçu d'aumône" : "Récapitulatif de demande d'aumône"}</b><br>Numéro de suivi de commande ${e(ref)}, le ${compteDate(d.creeLe)}</p>
<table>${ligne('Aumône', compteTitre(d))}${ligne('Date de distribution', compteDate(d.date))}${ligne('Occasion', d.occasion)}${ligne('Zone', d.zone)}${ligne('Pays de commande', d.pays)}${ligne('Nom', d.nom)}${ligne('Statut', d.statut)}${d.total ? ligne('Frais de retrait', ccFormatFcfa(d.frais)) + ligne('Total envoyé', ccFormatFcfa(d.total)) : ''}<tr class="total"><td>Montant</td><td>${ccFormatFcfa(compteMontant(d))}</td></tr></table>
<p style="margin-top:30px;color:#666;font-size:.85rem">${ok ? 'Merci pour votre générosité.' : 'Ce document résume votre demande. Il ne prouve pas un paiement.'}</p></body></html>`, 'text/html;charset=utf-8;');
}

function compteInitAvis(){
  const form = document.getElementById('client-avis-form');
  document.getElementById('ca-ref').innerHTML = '<option value="">Aucun en particulier</option>' + compteDonnees.dons.map(d => `<option value="${compteEsc(d.ref)}">${compteEsc(d.ref + ', ' + compteTitre(d))}</option>`).join('');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const etat = document.getElementById('client-avis-confirm');
    try{
      await ccServeur.appel('POST', 'avis', { ref: document.getElementById('ca-ref').value, note: document.getElementById('ca-note').value, texte: document.getElementById('ca-texte').value });
      etat.textContent = 'Merci ! Votre avis sera publié après vérification.';
      form.reset();
    }catch(err){ etat.textContent = err.message; }
    etat.style.display = 'block';
  });
}
