/* ============================================================
   CUISINE CARITATIVE, espace gérant : gestion du contenu du site
   Nos actions (galerie), images du site, statistiques, À propos /
   contacts / réseaux / pied de page, articles du blog.
   Dépend de : store.js, media.js, admin.js
   ============================================================ */

function adminUid(prefix){ return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

/* ---------- Éditeur de lignes générique (ajouter / modifier / supprimer) ---------- */
function adminFieldHtml(f, r){
  const v = r[f.key] == null ? '' : r[f.key];
  let input;
  if(f.type === 'textarea'){
    input = `<textarea data-key="${f.key}" rows="${f.rows || 2}" placeholder="${adminEsc(f.placeholder || '')}">${adminEsc(v)}</textarea>`;
  } else if(f.type === 'select'){
    input = `<select data-key="${f.key}">${f.options.map(o => `<option value="${adminEsc(o[0])}" ${String(o[0]) === String(v) ? 'selected' : ''}>${adminEsc(o[1])}</option>`).join('')}</select>`;
  } else {
    input = `<input type="${f.type === 'number' ? 'number' : 'text'}" data-key="${f.key}" value="${adminEsc(v)}" placeholder="${adminEsc(f.placeholder || '')}">`;
  }
  return `<label class="row-field" style="flex:${f.flex || 1} 1 ${f.basis || 140}px;"><span>${adminEsc(f.label)}</span>${input}</label>`;
}

function adminRowEditor(containerId, items, schema, makeNew, addLabel){
  const box = $id(containerId);
  let rows = (items || []).map(x => ({ ...x }));
  function readDom(){
    box.querySelectorAll('.row-item').forEach((el, i) => {
      schema.forEach(f => {
        const inp = el.querySelector(`[data-key="${f.key}"]`);
        if(inp && rows[i]) rows[i][f.key] = (f.type === 'number') ? (inp.value === '' ? '' : Number(inp.value)) : inp.value;
      });
    });
  }
  function render(){
    box.innerHTML = rows.map((r, i) => `
      <div class="row-item">${schema.map(f => adminFieldHtml(f, r)).join('')}
        <button type="button" class="row-del" title="Supprimer cette ligne" aria-label="Supprimer" data-del="${i}">✕</button>
      </div>`).join('') +
      `<button type="button" class="btn btn-sm btn-outline row-add">+ ${adminEsc(addLabel || 'Ajouter')}</button>`;
    box.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      readDom(); rows.splice(Number(b.getAttribute('data-del')), 1); render();
    }));
    box.querySelector('.row-add').addEventListener('click', () => { readDom(); rows.push(makeNew()); render(); });
  }
  render();
  return { get(){ readDom(); return rows.map(r => ({ ...r })); } };
}

function adminTabs(){
  const btns = document.querySelectorAll('[data-tab]');
  btns.forEach(b => b.addEventListener('click', () => {
    btns.forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    document.querySelectorAll('[data-panel]').forEach(p => { p.style.display = p.getAttribute('data-panel') === b.getAttribute('data-tab') ? '' : 'none'; });
  }));
}

function adminPreviewFile(inputId, previewId){
  const input = $id(inputId), prev = $id(previewId);
  if(!input || !prev) return;
  input.addEventListener('change', () => {
    const f = input.files[0];
    if(f && f.type.startsWith('image/')){ prev.style.background = `url('${URL.createObjectURL(f)}') center/cover`; prev.style.display = 'block'; }
    else if(f){ prev.style.background = ''; prev.style.display = 'none'; }
  });
}

/* ============================================================
   NOS ACTIONS (galerie photos / vidéos)
   ============================================================ */
function adminInitActions(){
  adminRenderActionList();
  $id('ac-type').addEventListener('change', adminToggleActionType);
  $id('ac-save').addEventListener('click', adminSaveAction);
  $id('ac-cancel').addEventListener('click', adminResetActionForm);
  adminPreviewFile('ac-file', 'ac-preview');
  adminResetActionForm();
}

function adminToggleActionType(){
  const isVideo = $id('ac-type').value === 'video';
  $id('ac-url-wrap').style.display = isVideo ? '' : 'none';
  $id('ac-thumb-wrap').style.display = isVideo ? '' : 'none';
  $id('ac-file').setAttribute('accept', isVideo ? 'video/*,image/*' : 'image/*,video/*');
}

function adminResetActionForm(){
  ['ac-id', 'ac-titre', 'ac-lieu', 'ac-periode', 'ac-url'].forEach(i => { $id(i).value = ''; });
  $id('ac-annee').value = String(new Date().getFullYear());
  $id('ac-type').value = 'photo';
  $id('ac-file').value = ''; $id('ac-thumb').value = '';
  $id('ac-preview').style.display = 'none';
  $id('ac-current').textContent = '';
  $id('ac-form-title').textContent = 'Ajouter une photo ou une vidéo';
  $id('ac-save').textContent = 'Ajouter à la galerie';
  $id('ac-cancel').style.display = 'none';
  adminToggleActionType();
}

function adminEditAction(id){
  const a = ccStore.getActionById(id);
  if(!a) return;
  $id('ac-id').value = a.id;
  $id('ac-type').value = a.type || 'photo';
  $id('ac-titre').value = a.titre || '';
  $id('ac-lieu').value = a.lieu || '';
  $id('ac-periode').value = a.periode || '';
  $id('ac-annee').value = a.annee || '';
  $id('ac-url').value = a.videoUrl || '';
  $id('ac-file').value = ''; $id('ac-thumb').value = '';
  $id('ac-current').textContent = a.mediaId ? 'Un fichier est déjà enregistré. Choisissez-en un nouveau seulement pour le remplacer.' : (a.videoUrl ? 'Vidéo en ligne (lien).' : "Pas encore de fichier : l'image d'illustration d'origine est affichée.");
  $id('ac-form-title').textContent = 'Modifier « ' + (a.titre || '') + ' »';
  $id('ac-save').textContent = 'Enregistrer les modifications';
  $id('ac-cancel').style.display = '';
  const prev = $id('ac-preview');
  const cover = a.type === 'video' ? a.thumbId : a.mediaId;
  prev.style.display = 'none';
  if(cover) ccMedia.paint(prev, cover).then(ok => { if(ok) prev.style.display = 'block'; });
  adminToggleActionType();
  $id('ac-form-card').scrollIntoView({ behavior:'smooth', block:'start' });
}

async function adminSaveAction(){
  const btn = $id('ac-save');
  const id = $id('ac-id').value;
  const existing = id ? ccStore.getActionById(id) : null;
  const titre = $id('ac-titre').value.trim();
  const type = $id('ac-type').value;
  const file = $id('ac-file').files[0];
  const thumbFile = $id('ac-thumb').files[0];
  const url = $id('ac-url').value.trim();

  if(!titre){ adminToast('Donnez un titre à cette action.'); return; }
  if(!existing && !file && !(type === 'video' && url)){ adminToast('Ajoutez un fichier (ou un lien vidéo).'); return; }
  if(url && type === 'video' && !ccMedia.parseVideoUrl(url)){
    adminToast('Lien vidéo non reconnu : utilisez YouTube, Vimeo ou un fichier .mp4/.webm en https.');
    return;
  }

  const label = btn.textContent;
  btn.disabled = true; btn.textContent = 'Enregistrement en cours';
  const created = [], toRemove = [];
  try{
    const rec = existing ? { ...existing } : { id: adminUid('ac'), tone: 1 + Math.floor(Math.random() * 6), mediaId:'', thumbId:'', videoUrl:'' };
    rec.titre = titre;
    rec.lieu = $id('ac-lieu').value.trim();
    rec.periode = $id('ac-periode').value.trim();
    rec.annee = String($id('ac-annee').value || '').trim();
    rec.type = type;

    if(file){
      const r = await ccMedia.saveFile(file);
      created.push(r.id); if(r.thumbId) created.push(r.thumbId);
      if(rec.mediaId) toRemove.push(rec.mediaId);
      if(rec.thumbId) toRemove.push(rec.thumbId);
      rec.mediaId = r.id;
      rec.thumbId = r.kind === 'video' ? (r.thumbId || '') : '';
      rec.type = r.kind === 'video' ? 'video' : 'photo';
    }
    if(thumbFile){
      const t = await ccMedia.saveFile(thumbFile);
      created.push(t.id);
      if(t.kind !== 'image') throw new Error('La vignette doit être une image.');
      if(rec.thumbId) toRemove.push(rec.thumbId);
      rec.thumbId = t.id;
    }
    rec.videoUrl = rec.type === 'video' ? url : '';

    if(ccStore.saveAction(rec) === false) throw new Error("Enregistrement impossible : l'espace de stockage du navigateur est plein.");
    for(const m of toRemove){ try{ await ccMedia.remove(m); }catch(e){} }
    adminToast(existing ? 'Action modifiée.' : 'Action ajoutée à la galerie.');
    adminResetActionForm();
    adminRenderActionList();
  }catch(e){
    for(const m of created){ try{ await ccMedia.remove(m); }catch(_){} }
    adminToast(e.message || "Erreur lors de l'enregistrement.");
  }finally{
    btn.disabled = false;
    if(btn.textContent === 'Enregistrement en cours') btn.textContent = label;
  }
}

async function adminDeleteAction(id){
  const a = ccStore.getActionById(id);
  if(!a || !confirm('Supprimer « ' + (a.titre || 'cette action') + ' » de la galerie ?')) return;
  for(const m of [a.mediaId, a.thumbId]){ if(m){ try{ await ccMedia.remove(m); }catch(e){} } }
  ccStore.deleteAction(id);
  adminToast('Action supprimée.');
  adminRenderActionList();
}

function adminRenderActionList(){
  const box = $id('actions-list');
  const list = ccStore.getActions();
  box.innerHTML = list.length ? list.map(a => `
    <div class="media-card">
      <div class="media-card-thumb tone-${a.tone || 1}" data-cover="${adminEsc(a.type === 'video' ? (a.thumbId || '') : (a.mediaId || ''))}">
        ${a.type === 'video' ? '<i class="play-badge">▶</i>' : ''}
      </div>
      <div class="media-card-body">
        <b>${adminEsc(a.titre)}</b>
        <span class="hint">${adminEsc([a.lieu, a.periode].filter(Boolean).join(' · ') || '')}</span>
        <span class="status-pill ${a.type === 'video' ? 'status-preparation' : 'status-confirmee'}">${a.type === 'video' ? 'Vidéo' : 'Photo'}${a.annee ? ' · ' + adminEsc(a.annee) : ''}${(a.mediaId || a.videoUrl) ? '' : ' · illustration'}</span>
        <div class="media-card-actions">
          <button type="button" class="btn btn-sm btn-bleu" onclick="adminEditAction('${a.id}')">Modifier</button>
          <button type="button" class="btn btn-sm btn-outline" onclick="adminDeleteAction('${a.id}')">Supprimer</button>
        </div>
      </div>
    </div>`).join('') : '<p class="hint">Aucune action pour le moment. Ajoutez votre première photo ou vidéo ci-dessus.</p>';
  box.querySelectorAll('.media-card-thumb[data-cover]').forEach(el => { const m = el.getAttribute('data-cover'); if(m) ccMedia.paint(el, m); });
}

/* ============================================================
   IMAGES DU SITE (emplacements des photos d'illustration)
   ============================================================ */
function adminInitImages(){
  const custom = ccStore.getSiteImages();
  $id('slots-list').innerHTML = CC_IMAGE_SLOTS.map(s => {
    const c = custom[s.id];
    return `
    <div class="slot-card" id="slot-${s.id}">
      <div class="slot-preview" id="prev-${s.id}" style="background:url('../${s.defaut}') center/cover;"></div>
      <div class="slot-body">
        <h3>${adminEsc(s.label)}</h3>
        <p class="hint">Page : <a href="../${s.page}" target="_blank" rel="noopener" style="color:var(--bleu-nuit);font-weight:600;">${adminEsc(s.page)}</a> ·
          <span id="state-${s.id}">${c ? 'Image personnalisée' : 'Photo d\'illustration'}</span></p>
        <div class="field" style="margin-bottom:12px;">
          <label for="alt-${s.id}">Texte alternatif (pour les lecteurs d'écran)</label>
          <input type="text" id="alt-${s.id}" value="${adminEsc((c && c.alt) || '')}" placeholder="Décrivez l'image en quelques mots">
        </div>
        <div class="slot-actions">
          <label class="btn btn-sm btn-bleu" for="file-${s.id}">Choisir une image</label>
          <input type="file" id="file-${s.id}" accept="image/*" hidden>
          <button type="button" class="btn btn-sm btn-outline" id="reset-${s.id}" ${c ? '' : 'disabled'}>Rétablir l'image d'origine</button>
        </div>
      </div>
    </div>`;
  }).join('');

  CC_IMAGE_SLOTS.forEach(s => {
    const c = custom[s.id];
    if(c && c.mediaId) ccMedia.paint($id('prev-' + s.id), c.mediaId);
    $id('file-' + s.id).addEventListener('change', (e) => adminSetSlotImage(s.id, e.target.files[0]));
    $id('reset-' + s.id).addEventListener('click', () => adminResetSlot(s.id));
    $id('alt-' + s.id).addEventListener('change', () => {
      const cur = ccStore.getSiteImages()[s.id];
      if(cur){ ccStore.setSiteImage(s.id, { ...cur, alt: $id('alt-' + s.id).value.trim() }); adminToast('Texte alternatif enregistré.'); }
    });
  });
}

async function adminSetSlotImage(slotId, file){
  if(!file) return;
  try{
    const r = await ccMedia.saveFile(file, { max:1800 });
    if(r.kind !== 'image'){ await ccMedia.remove(r.id); throw new Error('Choisissez une image (pas une vidéo).'); }
    const old = ccStore.getSiteImages()[slotId];
    if(ccStore.setSiteImage(slotId, { mediaId:r.id, alt: $id('alt-' + slotId).value.trim() }) === false){
      await ccMedia.remove(r.id);
      throw new Error("Espace de stockage du navigateur plein.");
    }
    if(old && old.mediaId){ try{ await ccMedia.remove(old.mediaId); }catch(e){} }
    await ccMedia.paint($id('prev-' + slotId), r.id);
    $id('state-' + slotId).textContent = 'Image personnalisée';
    $id('reset-' + slotId).disabled = false;
    adminToast('Image mise à jour, visible sur le site en moins d\'une minute.');
  }catch(e){
    adminToast(e.message || "Impossible d'enregistrer l'image.");
  }
}

async function adminResetSlot(slotId){
  const slot = CC_IMAGE_SLOTS.find(s => s.id === slotId);
  const old = ccStore.getSiteImages()[slotId];
  if(old && old.mediaId){ try{ await ccMedia.remove(old.mediaId); }catch(e){} }
  ccStore.setSiteImage(slotId, null);
  $id('prev-' + slotId).style.background = `url('../${slot.defaut}') center/cover`;
  $id('state-' + slotId).textContent = "Photo d'illustration";
  $id('alt-' + slotId).value = '';
  $id('reset-' + slotId).disabled = true;
  adminToast("Image d'origine rétablie.");
}

/* ============================================================
   STATISTIQUES AFFICHÉES (accueil, nos actions, transparence)
   ============================================================ */
let adminStEditors = {};

function adminInitStats(){
  const st = ccStore.getStats() || {};
  const numSchema = [
    { key:'valeur', label:'Valeur', type:'number', basis:120 },
    { key:'suffixe', label:'Suffixe (ex. +, FCFA)', type:'text', basis:130 },
    { key:'libelle', label:'Libellé affiché', type:'text', flex:3, basis:220 },
  ];
  adminStEditors.accueil = adminRowEditor('st-accueil', st.accueil || [], numSchema, () => ({ id:adminUid('sa'), valeur:0, suffixe:'', libelle:'Nouveau chiffre' }), 'Ajouter un chiffre');
  adminStEditors.galerie = adminRowEditor('st-galerie', st.galerie || [], numSchema, () => ({ id:adminUid('sg'), valeur:0, suffixe:'', libelle:'Nouveau chiffre' }), 'Ajouter un chiffre');
  const tr = st.transparence || { titre:'Rapport trimestriel', periode:'', lignes:[] };
  $id('st-tr-titre').value = tr.titre || '';
  $id('st-tr-periode').value = tr.periode || '';
  adminStEditors.tr = adminRowEditor('st-tr-lignes', tr.lignes || [], [
    { key:'libelle', label:'Libellé', type:'text', flex:2, basis:200 },
    { key:'valeur', label:'Valeur (texte libre)', type:'text', flex:3, basis:260 },
  ], () => ({ id:adminUid('st'), libelle:'Nouvelle ligne', valeur:'' }), 'Ajouter une ligne');
}

function adminSaveStats(){
  const cleanNum = (list) => list.filter(r => String(r.libelle || '').trim()).map(r => ({
    id: r.id || adminUid('s'), valeur: Number(r.valeur) || 0, suffixe: r.suffixe || '', libelle: String(r.libelle).trim(),
  }));
  const lignes = adminStEditors.tr.get().filter(r => String(r.libelle || '').trim()).map(r => ({
    id: r.id || adminUid('st'), libelle: String(r.libelle).trim(), valeur: String(r.valeur || '').trim(),
  }));
  const ok = ccStore.saveStats({
    accueil: cleanNum(adminStEditors.accueil.get()),
    galerie: cleanNum(adminStEditors.galerie.get()),
    transparence: { titre: $id('st-tr-titre').value.trim() || 'Rapport', periode: $id('st-tr-periode').value.trim(), lignes },
  });
  adminToast(ok === false ? 'Enregistrement impossible (stockage plein).' : 'Statistiques enregistrées, visibles sur le site en moins d\'une minute.');
}

/* ============================================================
   À PROPOS, CONTACTS, RÉSEAUX, PIED DE PAGE
   ============================================================ */
let adminCtEditors = {};
const ADMIN_BADGE_OPTIONS = [['shield', 'Bouclier'], ['heart', 'Cœur'], ['eye', 'Œil'], ['star', 'Étoile']];
const ADMIN_SOCIAL_OPTIONS = [['whatsapp', 'WhatsApp'], ['facebook', 'Facebook'], ['instagram', 'Instagram'], ['youtube', 'YouTube'], ['tiktok', 'TikTok'], ['x', 'X (Twitter)'], ['linkedin', 'LinkedIn'], ['lien', 'Autre lien']];

function adminInitContenu(){
  adminTabs();
  const c = ccStore.getContenu() || {};
  const ap = c.apropos || {};
  const set = (id, v) => { $id(id).value = v == null ? '' : v; };
  set('ap-badge', ap.hero_badge); set('ap-titre', ap.hero_titre); set('ap-texte', ap.hero_texte);
  adminCtEditors.timeline = adminRowEditor('ap-timeline-rows', ap.timeline || [], [
    { key:'annee', label:'Année / période', type:'text', basis:130 },
    { key:'texte', label:'Texte', type:'textarea', flex:4, basis:300, rows:2 },
  ], () => ({ id:adminUid('tl'), annee:'', texte:'' }), 'Ajouter une étape');
  set('ap-mission-titre', ap.mission_titre);
  adminCtEditors.mission = adminRowEditor('ap-mission-rows', (ap.mission_paragraphes || []).map((t, i) => ({ id:'mp' + i, texte:t })), [
    { key:'texte', label:'Paragraphe', type:'textarea', flex:1, basis:300, rows:3 },
  ], () => ({ id:adminUid('mp'), texte:'' }), 'Ajouter un paragraphe');
  set('ap-eng-titre', ap.engagements_titre);
  adminCtEditors.engagements = adminRowEditor('ap-eng-rows', ap.engagements || [], [
    { key:'icone', label:'Icône', type:'select', options:ADMIN_BADGE_OPTIONS, basis:110 },
    { key:'titre', label:'Titre', type:'text', flex:2, basis:180 },
    { key:'texte', label:'Texte', type:'textarea', flex:4, basis:260, rows:2 },
  ], () => ({ id:adminUid('en'), icone:'shield', titre:'', texte:'' }), 'Ajouter un engagement');
  set('ap-equipe-titre', ap.equipe_titre); set('ap-equipe-texte', ap.equipe_texte);
  set('ap-signal-badge', ap.signalement_badge); set('ap-signal-titre', ap.signalement_titre); set('ap-signal-texte', ap.signalement_texte);

  adminCtEditors.contacts = adminRowEditor('ct-rows', c.contacts || [], [
    { key:'libelle', label:'Intitulé', type:'text', basis:150 },
    { key:'valeur', label:'Valeur affichée', type:'text', flex:2, basis:190 },
    { key:'lien', label:'Lien (tel:…, mailto:…, https://…)', type:'text', flex:2, basis:200 },
    { key:'description', label:'Petit texte (facultatif)', type:'text', flex:2, basis:200 },
    { key:'affichage', label:'Où afficher', type:'select', basis:170, options:[['tous', 'Pied de page + page Contact'], ['pied', 'Pied de page seulement'], ['contact', 'Page Contact seulement']] },
  ], () => ({ id:adminUid('ct'), libelle:'', valeur:'', lien:'', description:'', affichage:'tous' }), 'Ajouter un contact');

  adminCtEditors.reseaux = adminRowEditor('rs-rows', c.reseaux || [], [
    { key:'nom', label:'Nom', type:'text', basis:140 },
    { key:'icone', label:'Icône', type:'select', options:ADMIN_SOCIAL_OPTIONS, basis:140 },
    { key:'url', label:'Adresse du profil (https://…)', type:'text', flex:3, basis:260 },
  ], () => ({ id:adminUid('rs'), nom:'', icone:'lien', url:'https://' }), 'Ajouter un réseau');

  const ft = c.footer || {};
  set('ft-description', ft.description); set('ft-copyright', ft.copyright); set('ft-signature', ft.signature);
}

function adminSaveContenu(){
  const v = (id) => $id(id).value.trim();
  const keep = (list, req) => list.filter(r => String(r[req] || '').trim() !== '');
  const contenu = {
    contacts: keep(adminCtEditors.contacts.get(), 'valeur').map(r => ({ ...r, id: r.id || adminUid('ct') })),
    reseaux: keep(adminCtEditors.reseaux.get(), 'nom').map(r => ({ ...r, id: r.id || adminUid('rs') })),
    footer: { description: v('ft-description'), copyright: v('ft-copyright'), signature: v('ft-signature') },
    apropos: {
      hero_badge: v('ap-badge'), hero_titre: v('ap-titre'), hero_texte: v('ap-texte'),
      timeline: keep(adminCtEditors.timeline.get(), 'texte').map(r => ({ ...r, id: r.id || adminUid('tl') })),
      mission_titre: v('ap-mission-titre'),
      mission_paragraphes: keep(adminCtEditors.mission.get(), 'texte').map(r => String(r.texte).trim()),
      engagements_titre: v('ap-eng-titre'),
      engagements: keep(adminCtEditors.engagements.get(), 'titre').map(r => ({ ...r, id: r.id || adminUid('en') })),
      equipe_titre: v('ap-equipe-titre'), equipe_texte: v('ap-equipe-texte'),
      signalement_badge: v('ap-signal-badge'), signalement_titre: v('ap-signal-titre'), signalement_texte: v('ap-signal-texte'),
    },
  };
  const ok = ccStore.saveContenu(contenu);
  adminToast(ok === false ? 'Enregistrement impossible (stockage plein).' : 'Contenu enregistré, visible sur le site en moins d\'une minute.');
}

/* ============================================================
   BLOG (articles)
   ============================================================ */
function adminInitArticles(){
  adminRenderArticleList();
  $id('ar-save').addEventListener('click', adminSaveArticle);
  $id('ar-cancel').addEventListener('click', adminResetArticleForm);
  adminPreviewFile('ar-file', 'ar-preview');
  adminResetArticleForm();
}

function adminResetArticleForm(){
  ['ar-id', 'ar-titre', 'ar-extrait', 'ar-contenu'].forEach(i => { $id(i).value = ''; });
  $id('ar-date').value = (typeof ccLocalDateString === 'function') ? ccLocalDateString() : new Date().toISOString().slice(0, 10);
  $id('ar-auteur').value = 'Équipe Cuisine Caritative';
  $id('ar-publie').checked = true;
  $id('ar-file').value = '';
  $id('ar-cover-remove').checked = false;
  $id('ar-cover-remove-wrap').style.display = 'none';
  $id('ar-preview').style.display = 'none';
  $id('ar-form-title').textContent = 'Écrire un nouvel article';
  $id('ar-save').textContent = "Publier l'article";
  $id('ar-cancel').style.display = 'none';
}

function adminEditArticle(id){
  const a = ccStore.getArticleById(id);
  if(!a) return;
  $id('ar-id').value = a.id;
  $id('ar-titre').value = a.titre || '';
  $id('ar-date').value = a.date || '';
  $id('ar-auteur').value = a.auteur || '';
  $id('ar-extrait').value = a.extrait || '';
  $id('ar-contenu').value = a.contenu || '';
  $id('ar-publie').checked = !!a.publie;
  $id('ar-file').value = '';
  $id('ar-cover-remove').checked = false;
  $id('ar-cover-remove-wrap').style.display = a.mediaId ? '' : 'none';
  const prev = $id('ar-preview');
  prev.style.display = 'none';
  if(a.mediaId) ccMedia.paint(prev, a.mediaId).then(ok => { if(ok) prev.style.display = 'block'; });
  $id('ar-form-title').textContent = 'Modifier l\'article';
  $id('ar-save').textContent = 'Enregistrer les modifications';
  $id('ar-cancel').style.display = '';
  $id('ar-form-card').scrollIntoView({ behavior:'smooth', block:'start' });
}

async function adminSaveArticle(){
  const btn = $id('ar-save');
  const id = $id('ar-id').value;
  const existing = id ? ccStore.getArticleById(id) : null;
  const titre = $id('ar-titre').value.trim();
  const contenu = $id('ar-contenu').value.trim();
  let extrait = $id('ar-extrait').value.trim();
  if(!titre){ adminToast("Donnez un titre à l'article."); return; }
  if(!contenu && !extrait){ adminToast("Écrivez le contenu de l'article."); return; }
  if(!extrait) extrait = contenu.replace(/\s+/g, ' ').slice(0, 170) + (contenu.length > 170 ? '…' : '');

  const label = btn.textContent;
  btn.disabled = true; btn.textContent = 'Enregistrement en cours';
  let created = '', toRemove = '';
  try{
    const rec = existing ? { ...existing } : { id: adminUid('ar'), tone: 1 + Math.floor(Math.random() * 6), mediaId:'' };
    rec.titre = titre; rec.extrait = extrait; rec.contenu = contenu || extrait;
    rec.date = $id('ar-date').value || ((typeof ccLocalDateString === 'function') ? ccLocalDateString() : '');
    rec.auteur = $id('ar-auteur').value.trim();
    rec.publie = $id('ar-publie').checked;

    const file = $id('ar-file').files[0];
    if(file){
      const r = await ccMedia.saveFile(file, { max:1600 });
      created = r.id;
      if(r.kind !== 'image') throw new Error('La couverture doit être une image.');
      if(rec.mediaId) toRemove = rec.mediaId;
      rec.mediaId = r.id;
    } else if($id('ar-cover-remove').checked && rec.mediaId){
      toRemove = rec.mediaId; rec.mediaId = '';
    }
    if(ccStore.saveArticle(rec) === false) throw new Error("Enregistrement impossible : l'espace de stockage du navigateur est plein.");
    if(toRemove){ try{ await ccMedia.remove(toRemove); }catch(e){} }
    adminToast(existing ? 'Article modifié.' : (rec.publie ? 'Article publié.' : 'Brouillon enregistré.'));
    adminResetArticleForm();
    adminRenderArticleList();
  }catch(e){
    if(created){ try{ await ccMedia.remove(created); }catch(_){} }
    adminToast(e.message || "Erreur lors de l'enregistrement.");
  }finally{
    btn.disabled = false;
    if(btn.textContent === 'Enregistrement en cours') btn.textContent = label;
  }
}

async function adminDeleteArticle(id){
  const a = ccStore.getArticleById(id);
  if(!a || !confirm('Supprimer définitivement « ' + (a.titre || 'cet article') + ' » ?')) return;
  if(a.mediaId){ try{ await ccMedia.remove(a.mediaId); }catch(e){} }
  ccStore.deleteArticle(id);
  adminToast('Article supprimé.');
  adminRenderArticleList();
}

function adminToggleArticle(id){
  const a = ccStore.getArticleById(id);
  if(!a) return;
  a.publie = !a.publie;
  ccStore.saveArticle(a);
  adminToast(a.publie ? 'Article publié.' : 'Article repassé en brouillon.');
  adminRenderArticleList();
}

function adminRenderArticleList(){
  const box = $id('articles-list');
  const list = ccStore.getArticles(false);
  const fmt = (iso) => { const d = new Date((iso || '') + 'T00:00:00'); return isNaN(d) ? adminEsc(iso || '') : d.toLocaleDateString('fr-FR', { day:'numeric', month:'long', year:'numeric' }); };
  box.innerHTML = list.length ? list.map(a => `
    <div class="media-card">
      <div class="media-card-thumb tone-${a.tone || 1}" data-cover="${adminEsc(a.mediaId || '')}"></div>
      <div class="media-card-body">
        <b>${adminEsc(a.titre)}</b>
        <span class="hint">${fmt(a.date)}${a.auteur ? ' · ' + adminEsc(a.auteur) : ''}</span>
        <span class="status-pill ${a.publie ? 'status-realisee' : 'status-recue'}">${a.publie ? 'Publié' : 'Brouillon'}</span>
        <div class="media-card-actions">
          <button type="button" class="btn btn-sm btn-bleu" onclick="adminEditArticle('${a.id}')">Modifier</button>
          <button type="button" class="btn btn-sm btn-outline" onclick="adminToggleArticle('${a.id}')">${a.publie ? 'Dépublier' : 'Publier'}</button>
          <a class="btn btn-sm btn-outline" href="../article.html?id=${encodeURIComponent(a.id)}" target="_blank" rel="noopener">Voir</a>
          <button type="button" class="btn btn-sm btn-outline" onclick="adminDeleteArticle('${a.id}')">Supprimer</button>
        </div>
      </div>
    </div>`).join('') : '<p class="hint">Aucun article. Écrivez le premier ci-dessus.</p>';
  box.querySelectorAll('.media-card-thumb[data-cover]').forEach(el => { const m = el.getAttribute('data-cover'); if(m) ccMedia.paint(el, m); });
}
