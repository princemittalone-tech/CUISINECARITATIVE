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

/* Panneau de paiement, utilisé par la commande, « 1h de mon salaire » et la page de suivi */
function ccPaiement(box, c, apres){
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
  }));
  confirmer.addEventListener('click', async () => {
    confirmer.disabled = true;
    // Si le serveur ne répond pas, le message WhatsApp part quand même
    const maj = await ccServeur.appel('POST', 'paiement', { ref: c.ref, cle: c.cle, moyen: choisi }).catch(() => null);
    confirmer.disabled = false;
    if(apres && maj) apres(maj);
    ccOpenWhatsApp(ppMessage(c, moyens, choisi));
  });
  box.querySelector('[data-aide]').addEventListener('click', (e) => {
    e.preventDefault();
    ccOpenWhatsApp(["Bonjour Cuisine Caritative, je n'ai ni MTN Mobile Money ni Moov Money. Comment puis-je régler mon aumône ?", `Numéro de suivi de commande : ${c.ref}`, ppLien(c) ? `Voir la commande : ${ppLien(c)}` : '']);
  });
}

/* ---------- Pays ---------- */
const PP_PROCHES = 'BJ TG NG CI SN GH BF NE ML CM GA CG FR BE CH CA US';
const PP_AUTRES = 'AF ZA AL DZ DE AD AO AG SA AR AM AU AT AZ BS BH BD BB BY BZ BT BO BA BW BR BN BG BI KH CV CF CL CN CY CO KM CD KP KR CR HR CU DK DJ DM EG AE EC ER ES EE SZ ET FJ FI GM GE GR GD GT GN GQ GW GY HT HN HK HU IN ID IQ IR IE IS IL IT JM JP JO KZ KE KG KI KW LA LS LV LB LR LY LI LT LU MK MG MY MW MV MT MA MH MU MR MX FM MD MC MN ME MZ MM NA NR NP NI NO NZ OM UG UZ PK PW PS PA PG PY NL PE PH PL PT QA DO CZ RO GB RU RW KN LC VC SB SV WS SM ST RS SC SL SG SK SI SO SD SS LK SE SR SY TJ TW TZ TD TH TL TO TT TN TM TR TV UA UY VU VA VE VN YE ZM ZW GP MQ GF RE YT';
function ccRemplirPays(select, choisi){
  const noms = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['fr'], { type:'region' }) : { of: (c) => c };
  const option = (n) => `<option${n === choisi ? ' selected' : ''}>${n}</option>`;
  const proches = PP_PROCHES.split(' ').map(c => noms.of(c));
  const autres = PP_AUTRES.split(' ').map(c => noms.of(c)).sort((a, b) => a.localeCompare(b, 'fr'));
  select.innerHTML = `<option value="">Choisissez votre pays</option><optgroup label="Les plus fréquents">${proches.map(option).join('')}</optgroup><optgroup label="Tous les autres pays">${autres.map(option).join('')}</optgroup>`;
}

/* Champs « qui commande » : pays obligatoire, nom et contact sauf si le client est connecté */
const ccClient = {
  compte: null, form: null,
  async preparer(form){
    this.form = form;
    let garde = {};
    try{ garde = JSON.parse(localStorage.getItem('cc_moi')) || {}; }catch(e){}
    ccRemplirPays(form.querySelector('[data-pays]'), garde.pays);
    if(garde.nom) form.querySelector('[data-nom]').value = garde.nom;
    if(garde.contact) form.querySelector('[data-contact]').value = garde.contact;
    this.compte = await ccServeur.moi();
    if(!this.compte) return;
    if(this.compte.pays && !form.querySelector('[data-pays]').value) ccRemplirPays(form.querySelector('[data-pays]'), this.compte.pays);
    form.querySelector('[data-anonyme]').hidden = true;
    const qui = form.querySelector('[data-connecte]');
    qui.hidden = false;
    qui.innerHTML = `${ccIcone('shield-check')}<span>Vous commandez en tant que <b>${ppEsc(this.compte.nom)}</b>, ${ppEsc(this.compte.contact)}.</span>`;
  },
  // Renvoie { nom, contact, pays } ou affiche ce qui manque
  lire(erreur){
    const champ = (n) => this.form.querySelector(`[data-${n}]`);
    const c = this.compte ? { nom: this.compte.nom, contact: this.compte.contact } : { nom: champ('nom').value.trim(), contact: champ('contact').value.trim() };
    c.pays = champ('pays').value;
    const manque = !c.pays ? ['pays', 'Indiquez de quel pays vous commandez.'] : !c.nom ? ['nom', 'Indiquez votre nom.'] : !c.contact ? ['contact', 'Indiquez votre email ou votre numéro WhatsApp.'] : null;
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
      <div class="wizard-panel" id="suivi-paiement"></div>
    </div>`;
  const cote = document.getElementById('suivi-paiement');
  if(aPayer) ccPaiement(cote, c, ppAfficherCommande);
  else if(rang === 0){
    cote.innerHTML = `<h2 class="pay-titre">Paiement à vérifier</h2><p>Vous avez déclaré un envoi de <b>${ccFormatFcfa(c.total)}</b> par ${ppEsc(nomMoyen)}. Notre équipe vérifie la réception, puis confirme votre commande.</p>
      <button type="button" class="btn btn-accent btn-block" data-renvoyer>Renvoyer la confirmation sur WhatsApp</button><button type="button" class="btn btn-outline btn-block" data-refaire>Je n'ai pas encore payé</button>`;
    cote.querySelector('[data-renvoyer]').addEventListener('click', () => ccOpenWhatsApp(ppMessage(c, ccStore.getPaiement(), c.moyen)));
    cote.querySelector('[data-refaire]').addEventListener('click', () => ccPaiement(cote, c, ppAfficherCommande));
  } else {
    cote.innerHTML = `<h2 class="pay-titre">Paiement vérifié</h2><p>${rang === etapes.length - 1 && c.type !== 'heure' ? 'Votre aumône est réalisée. Les photos sont dans votre espace.' : 'Merci. Nous vous écrivons à chaque étape importante.'}</p><a class="btn btn-bleu btn-block" href="compte/index.html">Ouvrir mon espace</a>`;
  }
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
