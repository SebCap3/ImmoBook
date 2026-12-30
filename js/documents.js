// Photos et PDF, dans IndexedDB : bien plus de place que localStorage. Les photos sont réduites avant d'être gardées.
import { base, tousDocs, nettoyageSur, nouvelId, normalise, enregistre } from './donnees.js';
let db;
const attend = r => new Promise((ok, non) => { r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
async function table(mode) {
  if (!db) {
    const r = indexedDB.open('immobook', 1); r.onupgradeneeded = () => r.result.createObjectStore('docs');
    db = await attend(r); db.onclose = db.onversionchange = () => { db?.close(); db = null; };
  }
  try { return db.transaction('docs', mode).objectStore('docs'); } catch { db = null; return table(mode); }
}
export const lis = async id => attend((await table('readonly')).get(id));
async function garde(id, doc) {
  const t = await table('readwrite');
  return new Promise((ok, non) => { t.transaction.oncomplete = ok; t.transaction.onabort = () => non(t.transaction.error || new Error('Stockage plein')); t.put(doc, id); });
}

async function reduit(img, cote, qualite) {
  const e = Math.min(1, cote / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * e)); c.height = Math.max(1, Math.round(img.naturalHeight * e));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', qualite)); c.width = c.height = 0;
  if (!b) throw new Error('photo'); return b.arrayBuffer();
}
const enAjout = new Set();
export async function ajoute(fichier, objet, cible) {
  const pdf = fichier.type === 'application/pdf', id = nouvelId(); let doc;
  if (pdf) {
    if (fichier.size > 20e6) throw new Error(`${fichier.name} dépasse 20 Mo.`);
    doc = { type: 'application/pdf', donnees: await fichier.arrayBuffer() };
  } else {
    const url = URL.createObjectURL(fichier), img = new Image();
    try { img.src = url; await img.decode(); doc = { type: 'image/jpeg', donnees: await reduit(img, 1600, .75), vignette: await reduit(img, 320, .7) }; }
    catch { throw new Error(`${fichier.name} n'est ni une photo ni un PDF lisible.`); } finally { URL.revokeObjectURL(url); }
  }
  enAjout.add(id);
  try {
    try { await garde(id, doc); } catch { throw new Error("Pas assez de place sur l'appareil pour ce document."); }
    cible.docs.push({ id, nom: pdf ? fichier.name.slice(0, 200) : `Photo ${new Date().toLocaleDateString('fr-FR')}`, type: doc.type });
    enregistre(objet);
  } finally { enAjout.delete(id); }
}
// Efface les photos qui ne sont plus rattachées à aucune fiche.
export async function nettoie() {
  if (!nettoyageSur()) return;
  const cles = await attend((await table('readonly')).getAllKeys()), t = await table('readwrite'), gardes = new Set(tousDocs().map(d => d.id));
  for (const k of cles) if (!gardes.has(k) && !enAjout.has(k)) t.delete(k);
}

let urls = [];
export const libere = () => { urls.forEach(u => URL.revokeObjectURL(u)); urls = []; };
export async function montre(racine) {
  for (const i of racine.querySelectorAll('img[data-img]')) {
    const d = await lis(i.dataset.img).catch(() => null);
    if (!i.isConnected) return;
    if (!d) { i.replaceWith(Object.assign(document.createElement('span'), { textContent: 'Photo absente de cet appareil' })); continue; }
    const u = URL.createObjectURL(new Blob([d.vignette || d.donnees], { type: d.type })); urls.push(u); i.src = u;
  }
}

// Sauvegarde : un seul fichier JSON, photos comprises si demandé. Assemblé par morceaux pour ménager la mémoire.
const enTexte = b => new Promise((ok, non) => { const f = new FileReader(); f.onload = () => ok(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = () => non(f.error); f.readAsDataURL(new Blob([b])); });
const enOctets = t => { const s = atob(t), o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o.buffer; };
export async function sauvegarde(avecPhotos) {
  const m = [`{"app":"ImmoBook","version":1,"donnees":${JSON.stringify(base)},"docs":{`]; let n = 0;
  if (avecPhotos) for (const { id } of tousDocs()) {
    const d = await lis(id); if (!d) continue;
    m.push(new Blob([`${n++ ? ',' : ''}${JSON.stringify(id)}:${JSON.stringify({ type: d.type, donnees: await enTexte(d.donnees), vignette: d.vignette ? await enTexte(d.vignette) : undefined })}`]));
  }
  m.push('}}'); return new Blob(m, { type: 'application/json' });
}
export function lisSauvegarde(texte) {
  const f = JSON.parse(texte);
  if (f?.app !== 'ImmoBook' || !f.donnees) throw new Error('format');
  return { donnees: normalise(f.donnees), docs: f.docs && typeof f.docs === 'object' ? f.docs : {} };
}
export async function poseDocs(docs, utiles) {
  for (const { id } of utiles) {
    const d = docs[id]; if (!d || typeof d.donnees !== 'string' || await lis(id)) continue;
    await garde(id, { type: d.type === 'application/pdf' ? d.type : 'image/jpeg', donnees: enOctets(d.donnees), ...(d.vignette ? { vignette: enOctets(d.vignette) } : {}) });
  }
}

// Feuille de partage d'iOS (Fichiers, Mail, Imprimer…), sinon téléchargement. Renvoie false si la personne annule.
export async function partage(f) {
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return true; }
    catch (e) { if (e.name === 'AbortError') return false; if (e.name === 'NotAllowedError') throw e; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true;
}
