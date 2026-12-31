/* ============================================================
   CUISINE CARITATIVE : serveur du site (fonction Vercel)
   Une seule adresse, /api/site?a=<action>, et une base Postgres.
   Variables à définir dans Vercel, jamais dans le code :
   - DATABASE_URL   : ajoutée par l'intégration Neon
   - ADMIN_PASSWORD : mot de passe du gérant, 12 caractères minimum
   Facultatif, pour les messages WhatsApp automatiques (API de Meta) :
   - WHATSAPP_TOKEN, WHATSAPP_PHONE_ID : clé d'accès et identifiant du numéro
   - WHATSAPP_MODELE : nom du modèle approuvé (« statut_commande » par défaut)
   ============================================================ */
const crypto = require('crypto');
const { promisify } = require('util');
const { Pool } = require('pg');
const scrypt = promisify(crypto.scrypt);

// Le site d'essai et le site public ont chacun leurs tables : un test n'abîme jamais les vraies données.
const T = process.env.VERCEL_ENV === 'production' ? 'prod' : 'essai';
const CLES = ['packages', 'cagnottes', 'stats', 'contenu', 'articles', 'actions', 'site_images', 'disponibilites', 'settings'];
const STATUTS = { don: ['Reçue', 'Confirmée', 'En préparation', 'Réalisée'], heure: ['Reçu', 'Confirmé'] };
const MAX_MEDIA = 4 * 1024 * 1024;
const TYPES_MEDIA = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'];

class Refus extends Error { constructor(code, message){ super(message); this.code = code; } }

let pool, pret;
function base(){
  if(!process.env.DATABASE_URL) throw new Refus(503, "La base de données n'est pas encore branchée.");
  if(!pool) pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3, idleTimeoutMillis: 10000 });
  if(!pret){
    pret = pool.query(`
      CREATE TABLE IF NOT EXISTS ${T}_contenu (cle text PRIMARY KEY, valeur jsonb NOT NULL, maj timestamptz NOT NULL DEFAULT now());
      CREATE TABLE IF NOT EXISTS ${T}_comptes (id bigserial PRIMARY KEY, contact text UNIQUE NOT NULL, nom text NOT NULL, passe text NOT NULL, cree timestamptz NOT NULL DEFAULT now());
      CREATE TABLE IF NOT EXISTS ${T}_dons (ref text PRIMARY KEY, type text NOT NULL, data jsonb NOT NULL, statut text NOT NULL, jour text, cle text NOT NULL, compte bigint REFERENCES ${T}_comptes(id) ON DELETE SET NULL, cree timestamptz NOT NULL DEFAULT now());
      CREATE TABLE IF NOT EXISTS ${T}_medias (id text PRIMARY KEY, type text NOT NULL, octets bytea NOT NULL, ref text REFERENCES ${T}_dons(ref) ON DELETE CASCADE, label text, cree timestamptz NOT NULL DEFAULT now());
      CREATE TABLE IF NOT EXISTS ${T}_avis (id bigserial PRIMARY KEY, compte bigint REFERENCES ${T}_comptes(id) ON DELETE CASCADE, nom text NOT NULL, ref text, note int NOT NULL, texte text NOT NULL, publie boolean NOT NULL DEFAULT false, cree timestamptz NOT NULL DEFAULT now());
      CREATE TABLE IF NOT EXISTS ${T}_essais (qui text NOT NULL, quand timestamptz NOT NULL DEFAULT now());
      CREATE INDEX IF NOT EXISTS ${T}_essais_i ON ${T}_essais (qui, quand);
      CREATE INDEX IF NOT EXISTS ${T}_dons_compte ON ${T}_dons (compte);
      ALTER TABLE ${T}_comptes ADD COLUMN IF NOT EXISTS consentement timestamptz;
      ALTER TABLE ${T}_comptes ADD COLUMN IF NOT EXISTS whatsapp text;
      CREATE TABLE IF NOT EXISTS ${T}_visites (id bigserial PRIMARY KEY, quand timestamptz NOT NULL DEFAULT now(), visite text NOT NULL, type text NOT NULL, page text NOT NULL, cible text, valeur int, source text, appareil text, pays text);
      CREATE INDEX IF NOT EXISTS ${T}_visites_quand ON ${T}_visites (quand);
    `).catch(e => { pret = null; throw e; });
  }
  return pret;
}
const q = async (sql, args) => { await base(); return (await pool.query(sql, args)).rows; };

/* ---------- Sécurité ---------- */
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const egal = (a, b) => crypto.timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
function motGerant(){
  const m = process.env.ADMIN_PASSWORD || '';
  if(m.length < 12) throw new Refus(503, "Le mot de passe gérant n'est pas encore défini dans Vercel (ADMIN_PASSWORD, 12 caractères minimum).");
  return m;
}
const secret = () => sha('cc|' + T + '|' + process.env.DATABASE_URL + '|' + (process.env.ADMIN_PASSWORD || ''));
const signe = (v) => crypto.createHmac('sha256', secret()).update(v).digest('hex');
function jeton(role, id, heures){ const v = `${role}.${id}.${Date.now() + heures * 3600e3}`; return `${v}.${signe(v)}`; }
function lireJeton(req, role){
  const m = (req.headers.cookie || '').match(new RegExp('(?:^|;\\s*)cc_' + role + '=([^;]+)'));
  if(!m) return null;
  const [r, id, fin, sig] = m[1].split('.');
  if(r !== role || !sig || !egal(sig, signe(`${r}.${id}.${fin}`)) || Number(fin) < Date.now()) return null;
  return id;
}
function cookie(res, role, val, heures){
  const s = process.env.VERCEL ? ' Secure;' : '';
  res.setHeader('Set-Cookie', `cc_${role}=${val}; Path=/api; HttpOnly;${s} SameSite=Strict; Max-Age=${val ? heures * 3600 : 0}`);
}
function gerant(req){ motGerant(); if(!lireJeton(req, 'gerant')) throw new Refus(401, 'Connexion gérant requise.'); }
function donateur(req){ const id = lireJeton(req, 'donateur'); if(!id) throw new Refus(401, 'Connexion requise.'); return id; }

async function limite(req, quoi, max, minutes){
  const ip = req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0] || 'local';
  const qui = quoi + ':' + sha(secret() + ip).slice(0, 32);
  await q(`DELETE FROM ${T}_essais WHERE quand < now() - interval '1 day'`);
  const [{ n }] = await q(`SELECT count(*)::int n FROM ${T}_essais WHERE qui=$1 AND quand > now() - $2 * interval '1 minute'`, [qui, minutes]);
  if(n >= max) throw new Refus(429, 'Trop de tentatives. Réessayez dans quelques minutes.');
  await q(`INSERT INTO ${T}_essais (qui) VALUES ($1)`, [qui]);
  return () => q(`DELETE FROM ${T}_essais WHERE qui=$1`, [qui]);
}
async function hacher(p){ const sel = crypto.randomBytes(16).toString('hex'); return sel + ':' + (await scrypt(p, sel, 64)).toString('hex'); }
async function verifier(p, h){ const [sel, x] = h.split(':'); return crypto.timingSafeEqual(await scrypt(p, sel, 64), Buffer.from(x, 'hex')); }

/* ---------- Lecture des entrées ---------- */
async function octets(req, max){
  if(Buffer.isBuffer(req.body)) { if(req.body.length > max) throw new Refus(413, 'Fichier trop lourd.'); return req.body; }
  const bouts = []; let n = 0;
  for await(const b of req){ n += b.length; if(n > max) throw new Refus(413, 'Fichier trop lourd (4 Mo maximum).'); bouts.push(b); }
  return Buffer.concat(bouts);
}
async function json(req){
  let c = req.body;
  if(c === undefined || Buffer.isBuffer(c)) c = (await octets(req, 2e6)).toString('utf8');
  if(typeof c === 'string'){ try{ c = JSON.parse(c || '{}'); }catch(e){ throw new Refus(400, 'Données illisibles.'); } }
  if(!c || typeof c !== 'object') throw new Refus(400, 'Données illisibles.');
  return c;
}
// Les textes libres s'affichent dans les pages : ni balises, ni guillemets droits
const txt = (v, max) => String(v == null ? '' : v).replace(/</g, '‹').replace(/>/g, '›').replace(/"/g, '”').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, max);
function contactNorme(v){
  const s = txt(v, 120).toLowerCase();
  if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return s;
  const d = s.replace(/[\s().+-]/g, '').replace(/^00/, '');
  if(/^\d{8,15}$/.test(d)) return d;
  throw new Refus(400, 'Indiquez un email ou un numéro de téléphone valide.');
}
function mdpOk(p){ p = String(p || ''); if(p.length < 8 || p.length > 200 || !/\p{L}/u.test(p) || !/\d/.test(p)) throw new Refus(400, 'Choisissez un mot de passe de 8 caractères au moins, avec une lettre et un chiffre.'); return p; }

async function lireContenu(){
  const o = {};
  for(const r of await q(`SELECT cle, valeur FROM ${T}_contenu`)) o[r.cle] = r.valeur;
  return o;
}
async function joursPris(){
  const o = {};
  for(const r of await q(`SELECT jour, count(*)::int n FROM ${T}_dons WHERE type='don' AND jour IS NOT NULL GROUP BY jour`)) o[r.jour] = r.n;
  return o;
}
// Même règle que ccDisponibilites() dans store.js : 4 dons par jour, sauf dimanche, à partir de 3 jours
function placesDuJour(jour, regles){
  if(regles && regles[jour] !== undefined) return Number(regles[jour]) || 0;
  const dans = (Date.parse(jour) - Date.parse(new Date().toISOString().slice(0, 10))) / 864e5;
  return dans < 3 || dans > 60 || new Date(jour).getUTCDay() === 0 ? 0 : 4;
}
const donGerant = (r) => ({ ...r.data, ref: r.ref, type: r.type, statut: r.statut, creeLe: r.cree.toISOString().slice(0, 10) });
const donPublic = (r) => { const { messages, ...d } = donGerant(r); return d; };
function telephone(v){
  const d = txt(v, 40).replace(/[\s().+-]/g, '').replace(/^00/, '');
  return /^\d{8,15}$/.test(d) ? d : '';
}

/* ---------- Messages WhatsApp au client ---------- */
const ANNONCES = {
  'Confirmée': 'paiement reçu, commande confirmée', 'Confirmé': 'paiement reçu, contribution confirmée',
  'En préparation': 'repas en préparation', 'Réalisée': 'distribution réalisée',
};
async function annonce(req, d){
  const [{ n }] = await q(`SELECT count(*)::int n FROM ${T}_medias WHERE ref=$1`, [d.ref]);
  const hote = `https://${String(req.headers.host || '').replace(/[^\w.:-]/g, '')}`;
  return {
    statut: ANNONCES[d.statut] + (d.statut === 'Réalisée' ? (n ? ', vos preuves sont en ligne' : ', vos preuves arrivent bientôt') : ''),
    lien: d.data.cle ? `${hote}/suivi#${d.data.cle}.${d.ref}` : `${hote}/compte`,
  };
}
const whatsappPret = () => !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID);
// Hors conversation ouverte par le client, Meta n'accepte que des modèles approuvés
async function envoyerWhatsApp(vers, valeurs){
  const r = await fetch(`https://graph.facebook.com/v26.0/${encodeURIComponent(process.env.WHATSAPP_PHONE_ID)}/messages`, {
    method: 'POST', signal: AbortSignal.timeout(8000),
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}` },
    body: JSON.stringify({
      messaging_product: 'whatsapp', recipient_type: 'individual', to: vers, type: 'template',
      template: { name: process.env.WHATSAPP_MODELE || 'statut_commande', language: { code: 'fr' }, components: [{ type: 'body', parameters: valeurs.map(text => ({ type: 'text', text })) }] },
    }),
  });
  if(!r.ok) throw new Error(((await r.json().catch(() => ({}))).error || {}).message || `WhatsApp a répondu ${r.status}`);
}
const noterMessage = (ref, m) => q(`UPDATE ${T}_dons SET data = jsonb_set(data, '{messages}', COALESCE(data->'messages', '[]'::jsonb) || $2::jsonb) WHERE ref=$1`, [ref, JSON.stringify([{ ...m, quand: new Date().toISOString() }])]);

async function rattacher(compte, cles){
  if(!Array.isArray(cles)) return;
  for(const c of cles.slice(0, 50)) await q(`UPDATE ${T}_dons SET compte=$1 WHERE ref=$2 AND cle=$3 AND compte IS NULL`, [compte, txt(c && c.ref, 20), sha(txt(c && c.cle, 80))]);
}

async function commandeAutorisee(req, b){
  const [d] = await q(`SELECT * FROM ${T}_dons WHERE ref=$1`, [txt(b.ref, 20).toUpperCase()]);
  const moi = lireJeton(req, 'donateur');
  const permis = d && ((b.cle && egal(sha(txt(b.cle, 80)), d.cle)) || (moi && String(d.compte) === moi) || lireJeton(req, 'gerant'));
  if(!permis) throw new Refus(404, "Commande introuvable. Ouvrez le lien reçu avec votre commande.");
  return d;
}

/* ---------- Actions ---------- */
const actions = {
  'GET public': async (req, res) => {
    const contenu = await lireContenu();
    if(contenu.articles) contenu.articles = contenu.articles.filter(a => a.publie);
    const avis = await q(`SELECT id, nom, note, texte FROM ${T}_avis WHERE publie ORDER BY cree DESC LIMIT 100`);
    // Le gérant voit ses changements tout de suite (adresse avec &t=), les visiteurs en moins d'une minute.
    if(!req.query.t) res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=30');
    return { contenu, avis, pris: await joursPris() };
  },

  'POST don': async (req) => {
    await limite(req, 'don', 12, 60);
    const b = await json(req), contenu = await lireContenu(), compte = lireJeton(req, 'donateur');
    // Client connecté : son nom et son contact viennent de son espace, on ne les redemande pas
    const [moi] = compte ? await q(`SELECT nom, contact, whatsapp FROM ${T}_comptes WHERE id=$1`, [compte]) : [];
    const nom = txt(b.nom, 80) || (moi ? moi.nom : ''), contact = telephone(b.contact) || (moi ? moi.whatsapp || telephone(moi.contact) : ''), pays = txt(b.pays, 60);
    if(!nom) throw new Refus(400, 'Indiquez votre nom.');
    if(!contact) throw new Refus(400, "Indiquez votre numéro WhatsApp avec l'indicatif du pays.");
    if(!pays) throw new Refus(400, 'Indiquez le pays depuis lequel vous commandez.');
    let type, data, jour = null, statut;
    if(b.type === 'heure'){
      type = 'heure'; statut = 'Reçu';
      const montant = Math.round(Number(b.montant));
      if(!(montant > 0 && montant < 1e8)) throw new Refus(400, 'Montant invalide.');
      data = { nom, contact, pays, montant, cagnotteId: txt(b.cagnotteId, 60), cagnotteNom: txt(b.cagnotteNom, 120), recurrent: !!b.recurrent };
    } else {
      type = 'don'; statut = 'Reçue'; jour = txt(b.date, 10);
      if(!/^\d{4}-\d{2}-\d{2}$/.test(jour) || jour < new Date().toISOString().slice(0, 10)) throw new Refus(400, 'Date invalide.');
      const cap = placesDuJour(jour, contenu.disponibilites);
      if(((await joursPris())[jour] || 0) >= cap) throw new Refus(409, 'Cette date vient d\'être complétée. Choisissez un autre jour.');
      const formule = (contenu.packages || []).find(p => p.nom === b.package);
      const prix = formule && formule.categorie !== 'surmesure' ? formule.prix : Math.round(Number(b.prix));
      data = { nom, contact, pays, package: txt(b.package, 120), prix: prix > 0 && prix < 1e9 ? prix : 0, date: jour, occasion: txt(b.occasion, 80), message: txt(b.message, 1000), beneficiaires: formule ? Number(formule.beneficiaires) || 0 : Math.max(0, Math.min(1e5, Number(b.beneficiaires) || 0)) };
    }
    // La clé ouvre la page de la commande : elle figure dans le lien envoyé sur WhatsApp
    const cle = crypto.randomBytes(18).toString('base64url');
    data.cle = cle;
    if(moi && telephone(b.contact)) await q(`UPDATE ${T}_comptes SET whatsapp=$2 WHERE id=$1`, [compte, contact]);
    for(let i = 0; i < 6; i++){
      const ref = (type === 'heure' ? 'CCH-' : 'CC-') + crypto.randomInt(100000, 1000000);
      const r = await q(`INSERT INTO ${T}_dons (ref, type, data, statut, jour, cle, compte) VALUES ($1,$2,$3,$4,$5,$6,(SELECT id FROM ${T}_comptes WHERE id=$7)) ON CONFLICT DO NOTHING RETURNING *`, [ref, type, data, statut, jour, sha(cle), compte]);
      if(r.length) return donPublic(r[0]);
    }
    throw new Refus(500, 'Numéro de suivi indisponible, réessayez.');
  },

  // Page d'une commande : il faut sa clé secrète (lien WhatsApp), ou être son propriétaire connecté, ou le gérant
  'POST commande': async (req) => {
    await limite(req, 'commande', 60, 15);
    const d = await commandeAutorisee(req, await json(req));
    return { ...donPublic(d), medias: await q(`SELECT id, type, label FROM ${T}_medias WHERE ref=$1 ORDER BY cree`, [d.ref]) };
  },
  // Une preuve, ouverte depuis le lien secret de la commande
  'POST preuve': async (req, res) => {
    const b = await json(req), d = await commandeAutorisee(req, b);
    const [m] = await q(`SELECT type, octets FROM ${T}_medias WHERE id=$1 AND ref=$2`, [txt(b.id, 60), d.ref]);
    if(!m) throw new Refus(404, 'Introuvable.');
    res.setHeader('Content-Type', m.type); res.statusCode = 200; res.end(m.octets);
  },
  // Le client déclare son envoi. Ce n'est pas une preuve : le gérant vérifie avant de confirmer.
  'POST paiement': async (req) => {
    await limite(req, 'paiement', 30, 60);
    const b = await json(req), d = await commandeAutorisee(req, b);
    if(!['mtn', 'moov'].includes(b.moyen)) throw new Refus(400, 'Choisissez MTN Mobile Money ou Moov Money.');
    if(!['Reçue', 'Reçu'].includes(d.statut)) return donPublic(d);
    const reglage = (await lireContenu()).settings || {}, taux = Number((reglage.paiement || {}).frais ?? 5);
    const montant = Number(d.type === 'heure' ? d.data.montant : d.data.prix) || 0, frais = Math.round(montant * (taux >= 0 && taux <= 30 ? taux : 5) / 100);
    const plus = { moyen: b.moyen, frais, total: montant + frais, paiementDeclare: new Date().toISOString() };
    const [r] = await q(`UPDATE ${T}_dons SET data = data || $2::jsonb WHERE ref=$1 RETURNING *`, [d.ref, JSON.stringify(plus)]);
    return donPublic(r);
  },

  /* Espace client */
  'GET moi': async (req) => {
    const id = lireJeton(req, 'donateur');
    const [c] = id ? await q(`SELECT nom, contact, whatsapp, (SELECT data->>'pays' FROM ${T}_dons WHERE compte=c.id AND data ? 'pays' ORDER BY cree DESC LIMIT 1) pays FROM ${T}_comptes c WHERE id=$1`, [id]) : [];
    return c ? { connecte: true, ...c, whatsapp: c.whatsapp || telephone(c.contact) } : { connecte: false };
  },
  'POST inscription': async (req, res) => {
    await limite(req, 'compte', 10, 60);
    const b = await json(req), nom = txt(b.nom, 80), contact = contactNorme(b.contact), p = mdpOk(b.motdepasse);
    if(!nom) throw new Refus(400, 'Indiquez votre nom.');
    if(b.consentement !== true) throw new Refus(400, "Cochez la case sur l'utilisation de vos informations pour créer votre espace.");
    const r = await q(`INSERT INTO ${T}_comptes (contact, nom, passe, consentement) VALUES ($1,$2,$3,now()) ON CONFLICT DO NOTHING RETURNING id`, [contact, nom, await hacher(p)]);
    if(!r.length) throw new Refus(409, 'Un espace existe déjà avec ce contact. Connectez-vous.');
    await rattacher(r[0].id, b.cles);
    cookie(res, 'donateur', jeton('donateur', r[0].id, 720), 720);
    return { ok: true };
  },
  'POST connexion-donateur': async (req, res) => {
    const reussi = await limite(req, 'entree', 10, 15);
    const b = await json(req);
    const [c] = await q(`SELECT id, passe FROM ${T}_comptes WHERE contact=$1`, [contactNorme(b.contact)]);
    const ok = await verifier(String(b.motdepasse || '').slice(0, 200), c ? c.passe : '00:' + '0'.repeat(128));
    if(!c || !ok) throw new Refus(401, 'Contact ou mot de passe incorrect.');
    await reussi(); await rattacher(c.id, b.cles);
    cookie(res, 'donateur', jeton('donateur', c.id, 720), 720);
    return { ok: true };
  },
  'POST deconnexion-donateur': async (req, res) => { cookie(res, 'donateur', '', 0); return { ok: true }; },
  'GET espace': async (req) => {
    const id = donateur(req);
    const [c] = await q(`SELECT nom, contact FROM ${T}_comptes WHERE id=$1`, [id]);
    if(!c) throw new Refus(401, 'Connexion requise.');
    const dons = await q(`SELECT * FROM ${T}_dons WHERE compte=$1 ORDER BY cree DESC`, [id]);
    const medias = await q(`SELECT m.id, m.type, m.ref, m.label FROM ${T}_medias m JOIN ${T}_dons d ON d.ref=m.ref WHERE d.compte=$1 ORDER BY m.cree DESC`, [id]);
    return { nom: c.nom, contact: c.contact, dons: dons.map(donPublic), medias };
  },
  'POST rattacher': async (req) => { await rattacher(donateur(req), (await json(req)).cles); return { ok: true }; },
  'POST avis': async (req) => {
    const id = donateur(req); await limite(req, 'avis', 5, 60);
    const b = await json(req), texte = txt(b.texte, 1200), note = Math.max(1, Math.min(5, parseInt(b.note, 10) || 5));
    if(!texte) throw new Refus(400, 'Écrivez votre avis.');
    const [d] = await q(`SELECT ref FROM ${T}_dons WHERE ref=$1 AND compte=$2`, [txt(b.ref, 20), id]);
    await q(`INSERT INTO ${T}_avis (compte, nom, ref, note, texte) SELECT id, nom, $2, $3, $4 FROM ${T}_comptes WHERE id=$1`, [id, d ? d.ref : null, note, texte]);
    return { ok: true };
  },
  'POST supprimer-compte': async (req, res) => {
    await q(`DELETE FROM ${T}_comptes WHERE id=$1`, [donateur(req)]);
    cookie(res, 'donateur', '', 0); return { ok: true };
  },

  /* Médias : ceux du site sont publics, ceux d'un don sont réservés au donateur et au gérant */
  'GET media': async (req, res) => {
    const [m] = await q(`SELECT m.type, m.octets, m.ref, d.compte FROM ${T}_medias m LEFT JOIN ${T}_dons d ON d.ref=m.ref WHERE m.id=$1`, [txt(req.query.id, 60)]);
    const moi = lireJeton(req, 'donateur');
    if(!m || (m.ref && !(moi && String(m.compte) === moi) && !lireJeton(req, 'gerant'))) throw new Refus(404, 'Introuvable.');
    res.setHeader('Content-Type', m.type);
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.setHeader('Cache-Control', m.ref ? 'private, max-age=3600' : 'public, max-age=31536000, immutable');
    res.statusCode = 200; res.end(m.octets);
  },
  'POST media': async (req) => {
    gerant(req);
    const id = txt(req.query.id, 60), type = txt(req.query.type, 40);
    if(!/^m_[a-z0-9]{6,40}$/.test(id)) throw new Refus(400, 'Identifiant invalide.');
    if(!TYPES_MEDIA.includes(type)) throw new Refus(415, 'Format non pris en charge : utilisez une photo JPEG, PNG ou WebP, ou une vidéo MP4.');
    const corps = await octets(req, MAX_MEDIA);
    if(!corps.length) throw new Refus(400, 'Fichier vide.');
    await q(`INSERT INTO ${T}_medias (id, type, octets, ref, label) VALUES ($1,$2,$3,$4,$5)`, [id, type, corps, txt(req.query.ref, 20) || null, txt(req.query.label, 160)]);
    return { id };
  },
  'DELETE media': async (req) => { gerant(req); await q(`DELETE FROM ${T}_medias WHERE id=$1`, [txt(req.query.id, 60)]); return { ok: true }; },

  /* Espace gérant */
  'POST connexion': async (req, res) => {
    const attendu = motGerant(), reussi = await limite(req, 'gerant', 8, 15);
    if(!egal((await json(req)).motdepasse || '', attendu)) throw new Refus(401, 'Mot de passe incorrect.');
    await reussi();
    cookie(res, 'gerant', jeton('gerant', '1', 12), 12);
    return { ok: true };
  },
  'POST deconnexion': async (req, res) => { cookie(res, 'gerant', '', 0); return { ok: true }; },
  'GET gerant': async (req) => {
    gerant(req);
    const dons = await q(`SELECT * FROM ${T}_dons ORDER BY cree DESC LIMIT 2000`);
    return {
      contenu: await lireContenu(), pris: await joursPris(), dons: dons.map(donGerant), whatsappAuto: whatsappPret(),
      medias: await q(`SELECT id, type, ref, label FROM ${T}_medias WHERE ref IS NOT NULL ORDER BY cree`),
      avis: await q(`SELECT id, nom, ref, note, texte, publie FROM ${T}_avis ORDER BY cree DESC`),
    };
  },
  'PUT contenu': async (req) => {
    gerant(req);
    const b = await json(req);
    if(!CLES.includes(b.cle) || b.valeur == null || typeof b.valeur !== 'object') throw new Refus(400, 'Contenu non reconnu.');
    await q(`INSERT INTO ${T}_contenu (cle, valeur) VALUES ($1,$2) ON CONFLICT (cle) DO UPDATE SET valeur=$2, maj=now()`, [b.cle, JSON.stringify(b.valeur)]);
    return { ok: true };
  },
  'PUT statut': async (req) => {
    gerant(req);
    const b = await json(req), [avant] = await q(`SELECT type, statut FROM ${T}_dons WHERE ref=$1`, [txt(b.ref, 20)]);
    if(!avant) throw new Refus(404, 'Aumône introuvable.');
    if(!STATUTS[avant.type].includes(b.statut)) throw new Refus(400, 'Statut inconnu.');
    // Le client n'est prévenu que si le statut change vraiment, une seule fois même en cas de double appui
    const [d] = await q(`UPDATE ${T}_dons SET statut=$2 WHERE ref=$1 AND statut<>$2 RETURNING *`, [b.ref, b.statut]);
    if(!d || !ANNONCES[b.statut]) return { ok: true, message: null };
    const m = await annonce(req, d), vers = telephone(d.data.contact);
    if(whatsappPret() && vers){
      try{
        await envoyerWhatsApp(vers, [d.data.nom, d.ref, m.statut, m.lien]);
        await noterMessage(d.ref, { statut: d.statut, mode: 'auto' });
        return { ok: true, message: { ...m, etat: 'envoye' } };
      }catch(e){
        console.error('WhatsApp', e.message);
        return { ok: true, message: { ...m, etat: 'echec', erreur: txt(e.message, 200) } };
      }
    }
    return { ok: true, message: { ...m, etat: 'manuel' } };
  },
  'POST prevenu': async (req) => {
    gerant(req);
    const b = await json(req), [d] = await q(`SELECT ref, statut FROM ${T}_dons WHERE ref=$1`, [txt(b.ref, 20)]);
    if(!d) throw new Refus(404, 'Aumône introuvable.');
    await noterMessage(d.ref, { statut: d.statut, mode: 'manuel' });
    return { ok: true };
  },
  'PUT avis': async (req) => {
    gerant(req); const b = await json(req);
    await q(`UPDATE ${T}_avis SET publie=$2 WHERE id=$1`, [Number(b.id) || 0, !!b.publie]);
    return { ok: true };
  },
  /* Mesure d'audience : sans cookie, sans adresse IP, sans nom ni numéro */
  'POST trace': async (req) => {
    if(/bot|crawl|spider|preview|headless|lighthouse/i.test(req.headers['user-agent'] || '') && !process.env.TRACE_ESSAI) return { ok: true };
    await limite(req, 'trace', 240, 15);
    const b = await json(req), visite = txt(b.visite, 24);
    if(!/^[a-z0-9]{8,24}$/.test(visite) || !Array.isArray(b.faits)) throw new Refus(400, 'Mesure illisible.');
    const appareil = ['telephone', 'tablette', 'ordinateur'].includes(b.appareil) ? b.appareil : null, pays = txt(req.headers['x-vercel-ip-country'], 2) || null;
    const faits = b.faits.slice(0, 40).filter(f => f && ['vue', 'clic', 'etape', 'erreur', 'recherche', 'duree'].includes(f.t));
    for(const f of faits) await q(`INSERT INTO ${T}_visites (visite, type, page, cible, valeur, source, appareil, pays) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [visite, f.t, txt(f.p, 40), txt(f.c, 80) || null, Number.isFinite(f.v) ? Math.max(0, Math.min(1e8, Math.round(f.v))) : null, txt(b.source, 60) || null, appareil, pays]);
    return { ok: true };
  },
  'GET visites': async (req) => {
    gerant(req);
    await q(`DELETE FROM ${T}_visites WHERE quand < now() - interval '13 months'`);
    const jours = [7, 30, 90].includes(Number(req.query.jours)) ? Number(req.query.jours) : 30;
    const d = `quand > now() - interval '${jours} days'`, V = `${T}_visites`;
    const par = (col, n) => q(`SELECT ${col} nom, count(DISTINCT visite)::int n FROM ${V} WHERE ${d} AND type='vue' AND ${col} IS NOT NULL GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT ${n}`);
    const [[total], [avant], parJour, pages, clics, etapes, erreurs, recherches, sources, appareils, pays] = await Promise.all([
      q(`SELECT count(DISTINCT visite)::int visites, count(*) FILTER (WHERE type='vue')::int vues, count(*) FILTER (WHERE type='clic')::int clics FROM ${V} WHERE ${d}`),
      q(`SELECT count(DISTINCT visite)::int visites FROM ${V} WHERE quand > now() - interval '${jours * 2} days' AND quand <= now() - interval '${jours} days'`),
      q(`SELECT to_char(quand, 'YYYY-MM-DD') jour, count(DISTINCT visite)::int n FROM ${V} WHERE ${d} GROUP BY 1 ORDER BY 1`),
      q(`SELECT page nom, count(*) FILTER (WHERE type='vue')::int vues, count(DISTINCT visite)::int n, round(percentile_cont(0.5) WITHIN GROUP (ORDER BY valeur) FILTER (WHERE type='duree'))::int secondes FROM ${V} WHERE ${d} GROUP BY 1 ORDER BY 2 DESC LIMIT 20`),
      q(`SELECT cible nom, page, count(*)::int n, count(DISTINCT visite)::int visites FROM ${V} WHERE ${d} AND type='clic' AND cible IS NOT NULL GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 40`),
      q(`SELECT cible nom, count(DISTINCT visite)::int n FROM ${V} WHERE ${d} AND type='etape' GROUP BY 1`),
      q(`SELECT cible nom, page, count(*)::int n FROM ${V} WHERE ${d} AND type='erreur' GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 15`),
      q(`SELECT cible nom, count(*)::int n, round(avg(valeur))::int moyenne FROM ${V} WHERE ${d} AND type='recherche' GROUP BY 1 ORDER BY 2 DESC LIMIT 15`),
      par('source', 10), par('appareil', 3), par('pays', 10),
    ]);
    return { jours, total, avant, parJour, pages, clics, etapes, erreurs, recherches, sources, appareils, pays };
  },
  'POST reinitialiser': async (req) => {
    gerant(req);
    const provisoire = crypto.randomBytes(8).toString('base64url');
    const r = await q(`UPDATE ${T}_comptes SET passe=$2 WHERE contact=$1 RETURNING nom`, [contactNorme((await json(req)).contact), await hacher(provisoire)]);
    if(!r.length) throw new Refus(404, 'Aucun espace client avec ce contact.');
    return { nom: r[0].nom, provisoire };
  },
};

module.exports = async (req, res) => {
  if(!req.query) req.query = Object.fromEntries(new URL(req.url, 'http://x').searchParams);
  res.setHeader('Cache-Control', 'no-store');
  const repondre = (code, o) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(o)); };
  try{
    const f = actions[`${req.method} ${req.query.a}`];
    if(!f) throw new Refus(404, 'Action inconnue.');
    // Bloque les envois lancés depuis un autre site
    if(req.method !== 'GET' && req.headers['x-cc'] !== '1') throw new Refus(403, 'Requête refusée.');
    const r = await f(req, res);
    if(r !== undefined) repondre(200, r);
  }catch(e){
    res.setHeader('Cache-Control', 'no-store');
    if(e instanceof Refus) return repondre(e.code, { erreur: e.message });
    console.error(e);
    repondre(500, { erreur: 'Le serveur a rencontré un problème. Réessayez dans un instant.' });
  }
};
