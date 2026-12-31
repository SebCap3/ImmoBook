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
export async function ajoute(fichier, objet, infos = {}) {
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
    objet.docs.push({ id, nom: infos.nom || (pdf ? fichier.name.slice(0, 200) : `Photo ${new Date().toLocaleDateString('fr-FR')}`), type: doc.type, cat: infos.cat || '', date: infos.date || '' });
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

// Affiche des documents entiers, PDF compris, dans un cadre qui défile. Les pages ne sont dessinées qu'à l'approche.
let pdfjs;
async function moteur() {
  if (!pdfjs) { pdfjs = await import('../lib/pdfjs/pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = new URL('../lib/pdfjs/pdf.worker.min.mjs', import.meta.url).href; }
  return pdfjs;
}
const LIB = new URL('../lib/pdfjs/', import.meta.url).href;
export async function affiche(cadre, docs) {
  const menage = []; let zoom = 1, fini = false;
  const pages = document.createElement('div'); pages.className = 'pages'; cadre.replaceChildren(pages);
  const message = t => pages.append(Object.assign(document.createElement('p'), { textContent: t }));
  async function dessine(el) {
    const z = zoom; if (el.z === z || fini) return; el.z = z; el.tache?.cancel();
    const v = el.page.getViewport({ scale: 1 }), large = el.clientWidth * Math.min(devicePixelRatio || 1, 2);
    const e = Math.min(large / v.width, Math.sqrt(12e6 / (v.width * v.height))), vue = el.page.getViewport({ scale: e }), c = document.createElement('canvas');
    c.width = Math.floor(vue.width); c.height = Math.floor(vue.height);
    try { el.tache = el.page.render({ canvas: c, viewport: vue }); await el.tache.promise; if (el.z === z) { const a = el.firstChild; el.replaceChildren(c); if (a) a.width = 0; } } catch (x) { if (x?.name !== 'RenderingCancelledException') el.z = 0; }
  }
  const oeil = new IntersectionObserver(l => { for (const x of l) { x.target.vu = x.isIntersecting; if (x.isIntersecting) dessine(x.target); else if (x.target.firstChild) { x.target.tache?.cancel(); x.target.firstChild.width = 0; x.target.replaceChildren(); x.target.z = 0; } } }, { root: cadre, rootMargin: '100% 0px' });
  const ferme = () => { fini = true; oeil.disconnect(); menage.forEach(f => f()); };
  const zoome = k => { const avant = zoom; zoom = Math.min(4, Math.max(1, zoom * k)); if (zoom === avant) return; const r = zoom / avant, x = cadre.scrollLeft, y = cadre.scrollTop; pages.style.width = `${zoom * 100}%`; cadre.scrollTo((x + cadre.clientWidth / 2) * r - cadre.clientWidth / 2, (y + cadre.clientHeight / 2) * r - cadre.clientHeight / 2); for (const p of pages.children) if (p.vu) dessine(p); };
  (async () => {
    for (const d of docs) {
      const x = await lis(d.id).catch(() => null); if (fini) return;
      if (!x) { message(`« ${d.nom} » n'est pas sur cet appareil. Réunir avec une sauvegarde complète pour le retrouver.`); continue; }
      if (x.type !== 'application/pdf') { const u = URL.createObjectURL(new Blob([x.donnees], { type: x.type })), i = new Image(); i.src = u; i.alt = d.nom; menage.push(() => URL.revokeObjectURL(u)); pages.append(i); continue; }
      try {
        const tache = (await moteur()).getDocument({ data: new Uint8Array(x.donnees), standardFontDataUrl: LIB + 'standard_fonts/', wasmUrl: LIB + 'wasm/', isEvalSupported: false }); menage.push(() => tache.destroy());
        const pdf = await tache.promise;
        for (let n = 1; n <= pdf.numPages && !fini; n++) { const el = document.createElement('div'), page = await pdf.getPage(n), v = page.getViewport({ scale: 1 }); el.className = 'page'; el.page = page; el.style.aspectRatio = `${v.width}/${v.height}`; pages.append(el); oeil.observe(el); }
      } catch (e) { if (!fini) message(e?.name === 'PasswordException' ? `« ${d.nom} » est protégé par un mot de passe : l'ouvrir avec Partager.` : `« ${d.nom} » ne peut pas être affiché ici. Utiliser Partager pour l'ouvrir.`); }
    }
  })();
  return { ferme, zoome };
}
