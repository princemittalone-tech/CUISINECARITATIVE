/* ============================================================
   CUISINE CARITATIVE : paiement et page de suivi d'une commande
   100% à l'avance par MTN Mobile Money ou Moov Money, plus les frais
   de retrait. Le client envoie l'argent lui-même, puis confirme sur
   WhatsApp ; le gérant vérifie avant de confirmer la commande.
   À charger après main.js.
   ============================================================ */
const ppEsc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const ppMontant = (c) => Number(c.type === 'heure' ? c.montant : c.prix) || 0;
const ppTitre = (c) => c.type === 'heure' ? `1h de mon salaire${c.cagnotteNom ? ' : ' + c.cagnotteNom : ''}` : c.package;
const ppDate = (iso) => iso ? new Date(iso + 'T00:00:00').toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long' }) : '';
// La clé est placée après le # : elle n'est jamais transmise dans les journaux du serveur
const ppLien = (c) => c.cle ? `${location.origin}/suivi#${c.cle}.${c.ref}` : '';

function ppCalcul(c, moyens){
  const montant = ppMontant(c), frais = Math.round(montant * moyens.frais / 100);
  return { montant, frais, total: montant + frais };
}

function ppMessage(c, moyens, id){
  const m = moyens[id], k = ppCalcul(c, moyens);
  return [
    "Bonjour Cuisine Caritative, je confirme l'envoi du paiement de mon aumône.",
    `Numéro de suivi de commande : ${c.ref}`,
    `Formule : ${ppTitre(c)}`,
    `Montant : ${ccFormatFcfa(k.montant)}`,
    `Frais de retrait (${moyens.frais}%) : ${ccFormatFcfa(k.frais)}`,
    `Total envoyé : ${ccFormatFcfa(k.total)}`,
    `Moyen de paiement : ${m.nom}, vers le ${m.numero}`,
    c.date ? `Date souhaitée : ${c.date.split('-').reverse().join('/')}` : '',
    c.occasion ? `Occasion : ${c.occasion}` : '',
    c.type === 'heure' ? `Chaque mois : ${c.recurrent ? 'oui' : 'non'}` : '',
    c.pays ? `Pays de commande : ${c.pays}` : '',
    c.message ? `Message : ${c.message}` : '',
    `Nom : ${c.nom}`,
    `Contact : ${c.contact}`,
    ppLien(c) ? `Voir la commande : ${ppLien(c)}` : '',
  ];
}

async function ppCopier(bouton, texte){
  try{ await navigator.clipboard.writeText(texte); }
  catch(e){
    const t = document.createElement('textarea');
    t.value = texte; t.style.cssText = 'position:fixed;opacity:0;'; document.body.appendChild(t); t.select();
    document.execCommand('copy'); t.remove();
  }
  const avant = bouton.textContent;
  bouton.textContent = 'Copié'; setTimeout(() => { bouton.textContent = avant; }, 1800);
}

// Après l'envoi WhatsApp, le client arrive dans son espace, ou sur la page de connexion s'il n'est pas connecté
function ccRetourEspace(){
  let envoi = null;
  try{ envoi = JSON.parse(sessionStorage.getItem('cc_envoi')); }catch(e){}
  if(!envoi || !envoi.aller) return;
  sessionStorage.setItem('cc_envoi', JSON.stringify({ ...envoi, aller: false }));
  location.href = '/compte/index.html';
}
// WhatsApp ouvert dans le même onglet : on y va dès que le client revient sur le site
window.addEventListener('pageshow', ccRetourEspace);
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') ccRetourEspace(); });

/* Panneau de paiement, utilisé par la commande, « 1h de mon salaire » et la page de suivi */
function ccPaiement(box, c){
  const moyens = ccStore.getPaiement(), k = ppCalcul(c, moyens);
  let choisi = null;
  box.innerHTML = `
    <h2 class="pay-titre">Réglez votre aumône</h2>
    <p class="pay-ref">Numéro de suivi de commande : <b>${ppEsc(c.ref)}</b></p>
    <div class="pay-total">
      <p><span>Montant de l'aumône</span><span>${ccFormatFcfa(k.montant)}</span></p>
      <p><span>Frais de retrait (${moyens.frais}%)</span><span>${ccFormatFcfa(k.frais)}</span></p>
      <p class="pay-somme"><span>Total à envoyer</span><b>${ccFormatFcfa(k.total)}</b></p>
    </div>
    <p class="pay-question" id="pay-question">Avec quel service envoyez-vous l'argent ?</p>
    <div class="pay-moyens" role="group" aria-labelledby="pay-question">
      ${['mtn', 'moov'].map(id => `<button type="button" class="pay-moyen pay-${id}" data-moyen="${id}" aria-pressed="false"><i aria-hidden="true"></i>${ppEsc(moyens[id].nom)}</button>`).join('')}
    </div>
    <div class="pay-guide" aria-live="polite"></div>
    <button type="button" class="btn btn-accent btn-block btn-lg" data-confirmer disabled>${ccIcone('send')} Confirmer l'envoi via WhatsApp</button>
    <p class="hint pay-note">Le paiement se fait en totalité, à l'avance. Notre équipe vérifie la réception, puis confirme votre commande.</p>
    <p class="hint pay-note">Vous n'avez ni MTN ni Moov ? <a class="lien" data-aide href="#">Écrivez-nous sur WhatsApp</a></p>`;
  const guide = box.querySelector('.pay-guide'), confirmer = box.querySelector('[data-confirmer]');
  box.querySelectorAll('[data-moyen]').forEach(b => b.addEventListener('click', () => {
    choisi = b.getAttribute('data-moyen');
    box.querySelectorAll('[data-moyen]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const m = moyens[choisi];
    guide.innerHTML = `
      <ol class="pay-etapes">
        <li><div><b>Appuyez le code <span class="pay-code">${ppEsc(m.code)}</span></b><span>puis suivez les instructions sur votre téléphone.</span></div><a class="btn btn-bleu btn-sm" href="tel:${encodeURIComponent(m.code).replace(/%2A/gi, '*')}">Appeler</a></li>
        <li><div><b>Numéro ${choisi === 'mtn' ? 'MTN' : 'Moov'} : <span class="pay-code">${ppEsc(m.numero)}</span></b><span>C'est le numéro qui reçoit votre envoi.</span></div><button type="button" class="btn btn-bleu btn-sm" data-copier="${ppEsc(m.numero)}">Copier</button></li>
        <li><div><b>Envoyez ${ccFormatFcfa(k.total)}</b><span>Frais de retrait compris.</span></div><button type="button" class="btn btn-bleu btn-sm" data-copier="${k.total}">Copier</button></li>
      </ol>`;
    guide.querySelectorAll('[data-copier]').forEach(x => x.addEventListener('click', () => ppCopier(x, x.getAttribute('data-copier'))));
    confirmer.disabled = false;
    ccMesure.etape('5 Moyen de paiement choisi');
  }));
  confirmer.addEventListener('click', async () => {
    confirmer.disabled = true;
    ccMesure.etape('6 Envoi confirmé');
    if(c.cle) ccServeur.garderDon(c.ref, c.cle);
    try{ sessionStorage.setItem('cc_envoi', JSON.stringify({ ref: c.ref, cle: c.cle, aller: true })); }catch(e){}
    // La déclaration part d'abord, WhatsApp s'ouvre dans le même geste (sinon le téléphone le bloque)
    const declarer = () => ccServeur.appel('POST', 'paiement', { ref: c.ref, cle: c.cle, moyen: choisi });
    const envoi = declarer().catch(() => null);
    const apart = ccOpenWhatsApp(ppMessage(c, moyens, choisi), true);
    if(!await envoi) await declarer().catch(() => null);
    confirmer.disabled = false;
    if(apart) ccRetourEspace();
  });
  box.querySelector('[data-aide]').addEventListener('click', (e) => {
    e.preventDefault();
    ccOpenWhatsApp(["Bonjour Cuisine Caritative, je n'ai ni MTN Mobile Money ni Moov Money. Comment puis-je régler mon aumône ?", `Numéro de suivi de commande : ${c.ref}`, ppLien(c) ? `Voir la commande : ${ppLien(c)}` : '']);
  });
}

/* ---------- Pays et indicatifs ---------- */
const PP_PROCHES = 'BJ229 TG228 NG234 CI225 SN221 GH233 BF226 NE227 ML223 CM237 GA241 CG242 FR33 BE32 CH41 CA1 US1';
const PP_AUTRES = 'AF93 ZA27 AL355 DZ213 DE49 AD376 AO244 AG1268 SA966 AR54 AM374 AU61 AT43 AZ994 BS1242 BH973 BD880 BB1246 BY375 BZ501 BT975 BO591 BA387 BW267 BR55 BN673 BG359 BI257 KH855 CV238 CF236 CL56 CN86 CY357 CO57 KM269 CD243 KP850 KR82 CR506 HR385 CU53 DK45 DJ253 DM1767 EG20 AE971 EC593 ER291 ES34 EE372 SZ268 ET251 FJ679 FI358 GM220 GE995 GR30 GD1473 GT502 GN224 GQ240 GW245 GY592 HT509 HN504 HK852 HU36 IN91 ID62 IQ964 IR98 IE353 IS354 IL972 IT39 JM1876 JP81 JO962 KZ7 KE254 KG996 KI686 KW965 LA856 LS266 LV371 LB961 LR231 LY218 LI423 LT370 LU352 MK389 MG261 MY60 MW265 MV960 MT356 MA212 MH692 MU230 MR222 MX52 FM691 MD373 MC377 MN976 ME382 MZ258 MM95 NA264 NR674 NP977 NI505 NO47 NZ64 OM968 UG256 UZ998 PK92 PW680 PS970 PA507 PG675 PY595 NL31 PE51 PH63 PL48 PT351 QA974 DO1 CZ420 RO40 GB44 RU7 RW250 KN1869 LC1758 VC1784 SB677 SV503 WS685 SM378 ST239 RS381 SC248 SL232 SG65 SK421 SI386 SO252 SD249 SS211 LK94 SE46 SR597 SY963 TJ992 TW886 TZ255 TD235 TH66 TL670 TO676 TT1868 TN216 TM993 TR90 TV688 UA380 UY598 VU678 VA39 VE58 VN84 YE967 ZM260 ZW263 GP590 MQ596 GF594 RE262 YT262';
const ppIndicatifs = {};
function ccRemplirPays(select, choisi){
  const noms = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['fr'], { type:'region' }) : { of: (c) => c };
  const lire = (liste) => liste.split(' ').map(x => { const n = noms.of(x.slice(0, 2)); ppIndicatifs[n] = x.slice(2); return n; });
  const option = (n) => `<option${n === choisi ? ' selected' : ''}>${n}</option>`;
  const proches = lire(PP_PROCHES), autres = lire(PP_AUTRES).sort((a, b) => a.localeCompare(b, 'fr'));
  select.innerHTML = `<option value="">Choisissez votre pays</option><optgroup label="Les plus fréquents">${proches.map(option).join('')}</optgroup><optgroup label="Tous les autres pays">${autres.map(option).join('')}</optgroup>`;
}
// Numéro complet : l'indicatif vient du pays, sauf s'il est déjà écrit (+229, 00229 ou 229)
function ppNumero(saisie, pays){
  const brut = saisie.trim(), code = ppIndicatifs[pays] || '';
  let n = brut.replace(/\D/g, '');
  if(/^\+/.test(brut)) return n;
  if(/^00/.test(n)) return n.slice(2);
  if(code && n.startsWith(code) && n.length >= code.length + 8) return n;
  // Le 0 de tête reste au Bénin, en Côte d'Ivoire, au Congo et en Italie ; ailleurs il disparaît à l'international
  if(!['229', '225', '242', '39'].includes(code)) n = n.replace(/^0/, '');
  return code + n;
}

/* Champs « qui commande » : pays obligatoire, nom et numéro WhatsApp sauf si le client est connecté */
const ccClient = {
  compte: null, form: null,
  async preparer(form){
    this.form = form;
    let garde = {};
    try{ garde = JSON.parse(localStorage.getItem('cc_moi')) || {}; }catch(e){}
    const pays = form.querySelector('[data-pays]'), prefixe = form.querySelector('[data-prefixe]');
    const montrerPrefixe = () => { const i = ppIndicatifs[pays.value]; prefixe.textContent = i ? '+' + i : '+'; };
    ccRemplirPays(pays, garde.pays);
    pays.addEventListener('change', montrerPrefixe);
    if(garde.nom) form.querySelector('[data-nom]').value = garde.nom;
    if(garde.contact && !garde.contact.includes('@')) form.querySelector('[data-contact]').value = garde.contact;
    montrerPrefixe();
    const tel = form.querySelector('[data-contact]');
    if(prefixe.textContent.length > 1 && tel.value.startsWith(prefixe.textContent)) tel.value = tel.value.slice(prefixe.textContent.length);
    this.compte = await ccServeur.moi();
    if(!this.compte) return;
    if(this.compte.pays && !pays.value){ ccRemplirPays(pays, this.compte.pays); montrerPrefixe(); }
    form.querySelector('[data-champ-nom]').hidden = true;
    form.querySelector('[data-champ-contact]').hidden = !!this.compte.whatsapp;
    const qui = form.querySelector('[data-connecte]');
    qui.hidden = false;
    qui.innerHTML = `${ccIcone('shield-check')}<span>Vous commandez en tant que <b>${ppEsc(this.compte.nom)}</b>.${this.compte.whatsapp ? ` Nous vous écrirons sur WhatsApp au +${ppEsc(this.compte.whatsapp)}.` : ' Ajoutez votre numéro WhatsApp une seule fois, nous le garderons.'}</span>`;
  },
  // Renvoie { nom, contact, pays } ou affiche ce qui manque
  lire(erreur){
    const champ = (n) => this.form.querySelector(`[data-${n}]`), saisie = champ('contact').value.trim();
    const c = { pays: champ('pays').value };
    c.nom = this.compte ? this.compte.nom : champ('nom').value.trim();
    c.contact = this.compte && this.compte.whatsapp ? '+' + this.compte.whatsapp : saisie ? '+' + ppNumero(saisie, c.pays) : '';
    const manque = !c.pays ? ['pays', 'Indiquez de quel pays vous commandez.'] : !c.nom ? ['nom', 'Indiquez votre nom.'] : !/^\+\d{8,15}$/.test(c.contact) ? ['contact', 'Indiquez votre numéro WhatsApp.'] : null;
    if(manque){ erreur(manque[1], champ(manque[0])); return null; }
    try{ localStorage.setItem('cc_moi', JSON.stringify(this.compte ? { pays: c.pays } : c)); }catch(e){}
    return c;
  },
};

/* ---------- Page de suivi ---------- */
const PP_ETAPES = [['Reçue', 'Commande reçue'], ['Confirmée', 'Paiement vérifié, date confirmée'], ['En préparation', 'Repas en préparation'], ['Réalisée', 'Distribution réalisée']];
const PP_ETAPES_HEURE = [['Reçu', 'Contribution reçue'], ['Confirmé', 'Paiement vérifié']];

function ppAfficherCommande(c){
  const zone = document.getElementById('suivi-commande'), etapes = c.type === 'heure' ? PP_ETAPES_HEURE : PP_ETAPES;
  const rang = Math.max(0, etapes.findIndex(e => e[0] === c.statut)), aPayer = rang === 0 && !c.paiementDeclare;
  const nomMoyen = c.moyen ? ccStore.getPaiement()[c.moyen].nom : '';
  const ligne = (a, b) => b ? `<div class="summary-row"><span>${a}</span><span>${ppEsc(b)}</span></div>` : '';
  document.getElementById('suivi-recherche').hidden = true;
  zone.hidden = false;
  zone.innerHTML = `
    <div class="suivi-grille">
      <div class="wizard-panel">
        <p class="pay-ref">Numéro de suivi de commande : <b>${ppEsc(c.ref)}</b></p>
        <h1 class="suivi-titre">${ppEsc(ppTitre(c))}</h1>
        <ol class="suivi-etapes">${etapes.map((e, i) => `<li class="${i <= rang ? 'fait' : ''}"${i === rang ? ' aria-current="step"' : ''}>${e[1]}</li>`).join('')}</ol>
        <div class="summary-box">
          ${ligne('Date souhaitée', ppDate(c.date))}${ligne('Occasion', c.occasion)}${ligne('Pays de commande', c.pays)}${ligne('Message', c.message)}${ligne('Nom', c.nom)}${ligne('Contact', c.contact)}
          ${ligne('Montant', ccFormatFcfa(ppMontant(c)))}${c.total ? ligne('Frais de retrait', ccFormatFcfa(c.frais)) + ligne('Total envoyé', ccFormatFcfa(c.total)) : ''}
        </div>
      </div>
      <div>
        <div class="wizard-panel" id="suivi-paiement"></div>
        <div class="wizard-panel suivi-espace"><h2>Mon espace</h2><p>Retrouvez toutes vos aumônes, vos reçus et vos preuves au même endroit.</p><button type="button" class="btn btn-outline btn-block" data-espace>Ouvrir mon espace</button></div>
      </div>
      ${c.type === 'heure' && !(c.medias || []).length ? '' : `<section class="wizard-panel suivi-preuves" id="preuves"><h2>Les preuves de votre aumône</h2><div class="preuves"></div></section>`}
    </div>`;
  // Ouvrir l'espace depuis ce lien y range aussi la commande
  zone.querySelector('[data-espace]').addEventListener('click', () => { if(c.cle) ccServeur.garderDon(c.ref, c.cle); location.href = 'compte/index.html'; });
  ppAfficherPreuves(zone.querySelector('.preuves'), c);
  const cote = document.getElementById('suivi-paiement');
  if(aPayer) ccPaiement(cote, c);
  else if(rang === 0){
    cote.innerHTML = `<h2 class="pay-titre">Paiement à vérifier</h2><p>Vous avez déclaré un envoi de <b>${ccFormatFcfa(c.total)}</b> par ${ppEsc(nomMoyen)}. Notre équipe vérifie la réception, puis confirme votre commande.</p>
      <button type="button" class="btn btn-accent btn-block" data-renvoyer>Renvoyer la confirmation sur WhatsApp</button><button type="button" class="btn btn-outline btn-block" data-refaire>Je n'ai pas encore payé</button>`;
    cote.querySelector('[data-renvoyer]').addEventListener('click', () => ccOpenWhatsApp(ppMessage(c, ccStore.getPaiement(), c.moyen)));
    cote.querySelector('[data-refaire]').addEventListener('click', () => ccPaiement(cote, c));
  } else {
    cote.innerHTML = `<h2 class="pay-titre">Paiement vérifié</h2><p>${rang === etapes.length - 1 && c.type !== 'heure' ? 'Votre aumône est réalisée. Merci pour votre générosité.' : 'Merci. Nous vous écrivons sur WhatsApp à chaque étape.'}</p>`;
  }
}

function ppAfficherPreuves(boite, c){
  if(!boite) return;
  const liste = c.medias || [];
  if(!liste.length){ boite.innerHTML = '<p class="hint">Les photos et vidéos de la distribution apparaîtront ici.</p>'; return; }
  boite.innerHTML = liste.map(m => `<figure class="preuve"><div class="preuve-cadre" aria-busy="true"></div><figcaption>${ppEsc(m.label)}</figcaption></figure>`).join('');
  liste.forEach(async (m, i) => {
    const cadre = boite.children[i].firstElementChild;
    try{
      const u = await ccServeur.preuve(c.ref, c.cle, m.id);
      cadre.innerHTML = m.type.startsWith('video') ? `<video src="${u}" controls playsinline></video>` : `<a href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="${ppEsc(m.label)}"></a>`;
    }catch(e){ cadre.textContent = 'Fichier indisponible pour le moment.'; }
    cadre.removeAttribute('aria-busy');
  });
}

function ccInitSuivi(){
  const form = document.getElementById('track-form');
  if(!form) return;
  const erreur = document.getElementById('track-erreur'), champ = document.getElementById('track-ref');
  const ouvrir = async (ref, cle) => {
    erreur.hidden = true;
    try{ ppAfficherCommande(await ccServeur.appel('POST', 'commande', { ref, cle })); }
    catch(e){
      champ.value = ref;
      erreur.hidden = false;
      erreur.innerHTML = `Pour protéger vos informations, cette commande s'ouvre avec le lien reçu sur WhatsApp ou depuis <a class="lien" href="compte/index.html">votre espace</a>. <a class="lien" href="#" id="track-wa">Demander des nouvelles sur WhatsApp</a>`;
      document.getElementById('track-wa').addEventListener('click', (ev) => { ev.preventDefault(); ccOpenWhatsApp(['Bonjour Cuisine Caritative, je souhaite savoir où en est mon aumône.', `Numéro de suivi de commande : ${ref}`]); });
    }
  };
  const depuisLien = () => {
    const m = location.hash.match(/^#([\w-]{10,60})\.(CCH?-\d{6})$/);
    if(m) ouvrir(m[2], m[1]);
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ref = champ.value.trim().toUpperCase();
    ouvrir(ref, (ccServeur.mesDons().find(d => d.ref === ref) || {}).cle);
  });
  const miennes = ccServeur.mesDons().slice(0, 4), liste = document.getElementById('track-miennes');
  if(miennes.length){
    liste.hidden = false;
    liste.insertAdjacentHTML('beforeend', miennes.map(d => `<button type="button" class="filter-chip">${ppEsc(d.ref)}</button>`).join(''));
    liste.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => ouvrir(miennes[i].ref, miennes[i].cle)));
  }
  window.addEventListener('hashchange', depuisLien);
  depuisLien();
}
