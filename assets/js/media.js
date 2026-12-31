/* ============================================================
   CUISINE CARITATIVE : photos et vidéos
   ------------------------------------------------------------
   Enregistrées dans la base en ligne quand elle est branchée,
   sinon dans le navigateur (IndexedDB).
   ============================================================ */

// Emplacements d'images que le gérant peut remplacer. `defaut` = photo d'illustration
// (crédits dans mentions-legales.html), chemin depuis la racine du site.
const CC_IMAGE_SLOTS = [
  { id:'hero-accueil', label:"Accueil : grand plat", page:'index.html', defaut:'assets/img/photos/plat-riz-poulet.webp' },
  { id:'formule-enfance', label:"Formules : repas pour enfants", page:'packages.html', defaut:'assets/img/photos/riz-haricots.webp' },
  { id:'formule-famille', label:"Formules : vivres pour une famille", page:'packages.html', defaut:'assets/img/photos/haricots-secs.webp' },
  { id:'formule-deuil', label:"Formules : funérailles", page:'packages.html', defaut:'assets/img/photos/plats-partages.webp' },
  { id:'formule-religieux', label:"Formules : occasions religieuses", page:'packages.html', defaut:'assets/img/photos/dattes.webp' },
  { id:'formule-surmesure', label:"Formules : sur mesure", page:'packages.html', defaut:'assets/img/photos/legumes-marche.webp' },
  { id:'hero-don-horaire', label:"1h de mon salaire : visuel principal", page:'heure-de-salaire.html', defaut:'assets/img/photos/haricots-tomate.webp' },
  { id:'hero-organisations', label:"Entreprises : visuel principal", page:'organisations.html', defaut:'assets/img/photos/racines.webp' },
  { id:'hero-a-propos', label:"À propos : visuel principal", page:'a-propos.html', defaut:'assets/img/photos/tomates.webp' },
  { id:'compte-login', label:"Espace client : panneau de connexion", page:'compte/index.html', defaut:'assets/img/photos/legumes-marche.webp' },
  { id:'admin-login', label:"Espace gérant : fond de connexion", page:'admin/index.html', defaut:'assets/img/photos/legumes-marche.webp' },
];

// Attributs de la photo d'une formule, selon sa catégorie
function ccPhotoFormule(p){
  const slot = CC_IMAGE_SLOTS.find(s => s.id === 'formule-' + p.categorie) || CC_IMAGE_SLOTS.find(s => s.id === 'formule-surmesure');
  // Deux formules voisines de la même catégorie n'ont pas la même photo d'illustration
  const rang = ccStore.getPackages(false).filter(x => x.categorie === p.categorie).findIndex(x => x.id === p.id);
  const autre = { enfance:'haricots-tomate', famille:'racines', deuil:'plat-riz-poulet', religieux:'brochettes' }[p.categorie];
  const image = rang % 2 === 1 && autre ? `assets/img/photos/${autre}.webp` : slot.defaut;
  return `data-slot="${slot.id}" style="background:url('${ccRacine()}${image}') center/cover"`;
}

const ccMedia = (function(){
  const DB_NAME = 'cc_media_v1';
  const STORE = 'blobs';
  const MAX_VIDEO_MB = 4; // limite d'envoi de l'hébergeur
  let dbPromise = null;
  const urlCache = {};

  function open(){
    if(dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if(typeof indexedDB === 'undefined'){ reject(new Error("IndexedDB n'est pas disponible dans ce navigateur.")); return; }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function put(id, blob){
    if(ccServeur.actif()) return ccServeur.envoyerMedia(id, blob);
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(blob, id);
      tx.oncomplete = () => resolve(id);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Écriture annulée (espace de stockage insuffisant ?)'));
    });
  }

  async function get(id){
    if(!id) return null;
    const db = await open();
    return new Promise((resolve, reject) => {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function remove(id){
    if(!id) return;
    if(ccServeur.actif()) return ccServeur.appel('DELETE', 'media', null, { id });
    if(urlCache[id]){ try{ URL.revokeObjectURL(urlCache[id]); }catch(e){} delete urlCache[id]; }
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function url(id){
    if(!id) return '';
    if(ccServeur.actif()) return ccServeur.urlMedia(id);
    if(urlCache[id]) return urlCache[id];
    try{
      const blob = await get(id);
      if(!blob) return '';
      urlCache[id] = URL.createObjectURL(blob);
      return urlCache[id];
    }catch(e){
      return '';
    }
  }

  function newId(){ return 'm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  function loadImage(file){
    return new Promise((resolve, reject) => {
      const u = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(u); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(u); reject(new Error('Image illisible')); };
      img.src = u;
    });
  }

  // Redimensionne (max 1600 px) et recompresse en JPEG pour garder le site léger
  async function compressImage(file, opts){
    opts = opts || {};
    if(/gif/.test(file.type)) return file;
    const img = await loadImage(file);
    const max = opts.max || 1600;
    const ratio = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * ratio));
    const h = Math.max(1, Math.round(img.naturalHeight * ratio));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return new Promise(resolve => canvas.toBlob(b => resolve(b || file), 'image/jpeg', opts.quality || 0.82));
  }

  // Première image d'une vidéo, pour servir de vignette
  function videoThumb(file){
    return new Promise(resolve => {
      const v = document.createElement('video');
      v.preload = 'metadata'; v.muted = true; v.playsInline = true;
      const u = URL.createObjectURL(file);
      let finished = false;
      const done = (blob) => { if(finished) return; finished = true; try{ URL.revokeObjectURL(u); }catch(e){} resolve(blob); };
      v.onloadeddata = () => { try{ v.currentTime = Math.min(1, (v.duration || 2) / 2); }catch(e){ done(null); } };
      v.onseeked = () => {
        try{
          const ratio = Math.min(1, 960 / (Math.max(v.videoWidth, v.videoHeight) || 960));
          const c = document.createElement('canvas');
          c.width = Math.round(v.videoWidth * ratio) || 640;
          c.height = Math.round(v.videoHeight * ratio) || 360;
          c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
          c.toBlob(b => done(b), 'image/jpeg', 0.8);
        }catch(e){ done(null); }
      };
      v.onerror = () => done(null);
      setTimeout(() => done(null), 8000);
      v.src = u;
    });
  }

  // Enregistre un fichier choisi par l'admin. Retourne { id, kind, thumbId? }
  async function saveFile(file, opts){
    if(!file) throw new Error('Aucun fichier');
    const isVideo = (file.type || '').startsWith('video/');
    const isImage = (file.type || '').startsWith('image/');
    if(!isVideo && !isImage) throw new Error('Format non pris en charge (images ou vidéos uniquement).');
    if(isVideo){
      if(file.size > MAX_VIDEO_MB * 1024 * 1024) throw new Error(`Vidéo trop lourde (max ${MAX_VIDEO_MB} Mo). Mettez-la sur YouTube ou Vimeo et collez son lien.`);
      const id = newId();
      await put(id, file);
      let thumbId = '';
      const thumb = await videoThumb(file);
      if(thumb){ thumbId = newId(); await put(thumbId, thumb); }
      return { id, kind:'video', thumbId };
    }
    const blob = await compressImage(file, opts);
    const id = newId();
    await put(id, blob);
    return { id, kind:'image' };
  }

  // Lien vidéo externe → { type:'embed'|'file', src } ou null
  function parseVideoUrl(raw){
    const u = (raw || '').trim();
    if(!u) return null;
    let m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if(m) return { type:'embed', src:'https://www.youtube-nocookie.com/embed/' + m[1] };
    m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if(m) return { type:'embed', src:'https://player.vimeo.com/video/' + m[1] };
    if(/^https:\/\/.+\.(mp4|webm|ogg)(\?.*)?$/i.test(u)) return { type:'file', src:u };
    return null;
  }

  // Applique les images personnalisées aux éléments [data-slot]
  async function applySlots(root){
    if(typeof ccStore === 'undefined') return;
    const custom = ccStore.getSiteImages();
    const els = (root || document).querySelectorAll('[data-slot]');
    for(const el of els){
      const d = custom[el.getAttribute('data-slot')];
      if(!d || !d.mediaId) continue;
      const u = await url(d.mediaId);
      if(!u) continue;
      if(el.tagName === 'IMG'){ el.src = u; }
      else { el.style.background = "url('" + u + "') center/cover"; }
      if(d.alt) el.setAttribute('aria-label', d.alt);
      el.classList.add('has-custom-image');
    }
  }

  // Place l'image d'un média dans un élément (fond) ; retourne true si trouvé
  async function paint(el, mediaId){
    const u = await url(mediaId);
    if(!u) return false;
    el.style.background = "url('" + u + "') center/cover";
    return true;
  }

  return { put, get, remove, url, newId, saveFile, compressImage, videoThumb, parseVideoUrl, applySlots, paint, MAX_VIDEO_MB };
})();
