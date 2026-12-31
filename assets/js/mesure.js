/* ============================================================
   CUISINE CARITATIVE : mesure d'audience du site
   Pages vues, boutons touchés, étapes de commande et erreurs, pour
   améliorer le site. Ni cookie, ni adresse IP, ni nom, ni numéro.
   Rien n'est mesuré chez le gérant, ni si le navigateur refuse le suivi.
   ============================================================ */
const ccMesure = (function(){
  const refuse = navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true;
  let gerant = false, visite = '', source = '';
  try{
    gerant = !!localStorage.getItem('cc_gerant_vu');
    visite = sessionStorage.getItem('cc_visite') || '';
    source = sessionStorage.getItem('cc_source') || '';
    if(!visite){
      visite = Array.from(crypto.getRandomValues(new Uint8Array(8)), o => o.toString(16).padStart(2, '0')).join('');
      const venu = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : '';
      source = new URLSearchParams(location.search).get('utm_source') || (venu && venu !== location.hostname ? venu : 'Accès direct');
      sessionStorage.setItem('cc_visite', visite); sessionStorage.setItem('cc_source', source);
    }
  }catch(e){}
  const actif = !refuse && !gerant && !!visite && !/\/admin(\/|$)/.test(location.pathname);
  const page = location.pathname.replace(/^\/|\.html$/g, '').replace(/\/$/, '/index').replace(/^$/, 'index');
  const appareil = innerWidth < 700 ? 'telephone' : innerWidth < 1100 ? 'tablette' : 'ordinateur';
  // Aucun numéro de commande, téléphone ou email ne doit partir dans un libellé
  const propre = (t) => String(t || '').replace(/\s+/g, ' ').replace(/CCH?-\d+/g, 'commande').replace(/\S+@\S+/g, 'email').replace(/\+?\d[\d ]{7,}/g, 'numéro').trim().slice(0, 70);
  let file = [], arrivee = Date.now(), dureeEnvoyee = false;

  function envoyer(){
    if(!file.length) return;
    const faits = file.splice(0, 40);
    fetch('/api/site?a=trace', { method: 'POST', keepalive: true, headers: { 'x-cc': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ visite, source, appareil, faits }) }).catch(() => {});
  }
  function noter(t, c, v){
    if(!actif) return;
    file.push({ t, p: page, c: propre(c), v });
    if(file.length >= 15) envoyer();
  }
  if(actif){
    noter('vue');
    document.addEventListener('click', (e) => {
      const b = e.target.closest('a, button, summary, .puce, .coche');
      if(!b) return;
      if(b.matches('.puce, .coche') && e.target.tagName === 'INPUT') return; // l'étiquette a déjà compté
      noter('clic', b.dataset.mesure || b.getAttribute('aria-label') || (b.querySelector('b') || b).textContent || b.querySelector('img')?.alt);
    }, true);
    setInterval(envoyer, 10000);
    const partir = () => {
      if(document.visibilityState !== 'hidden') return;
      if(!dureeEnvoyee){ dureeEnvoyee = true; noter('duree', '', Math.min(1800, (Date.now() - arrivee) / 1000)); }
      envoyer();
    };
    document.addEventListener('visibilitychange', partir);
  }
  return { etape: (nom) => noter('etape', nom), erreur: (texte) => texte && noter('erreur', texte), recherche: (nom, valeur) => noter('recherche', nom, valeur) };
})();
