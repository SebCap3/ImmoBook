// Fiches dans localStorage, sous une seule clé propre à ImmoBook. Les photos et PDF sont à part (documents.js).
import { estDate, nombre, NOTES } from './calculs.js';
const CLE = 'immobook';

export const TYPES_BIEN = ['Appartement', 'Maison', 'Immeuble', 'Local', 'Garage ou parking', 'Terrain'];
export const USAGES = ['Résidence principale', 'Résidence secondaire', 'Location vide', 'Location meublée', 'Location saisonnière', 'Vacant'];
export const STATUTS = { afaire: 'À faire', planifie: 'Planifié', encours: 'En cours', termine: 'Terminé' };
export const PRIORITES = { urgent: 'Urgent', normal: 'Normal', plustard: 'Plus tard' };
export const TYPES_ETAT = { entree: 'Entrée', sortie: 'Sortie', constat: 'Constat' };
const LISTES = {
  dep: ['Taxe foncière', 'Charges de copropriété', 'Crédit', 'Assurance', 'Travaux', 'Entretien', 'Équipement', 'Énergie', 'Eau', 'Frais de gestion', 'Impôts et taxes'],
  rec: ['Loyer', 'Charges locatives', 'Dépôt de garantie', 'Aide ou subvention', 'Remboursement'],
};
export const NOMS_LISTES = { dep: 'Catégories de dépenses', rec: 'Catégories de recettes' };

const BASE = ['Murs', 'Sol', 'Plafond', 'Portes', 'Fenêtres et volets', 'Prises et éclairage', 'Chauffage'];
export const PIECES = ['Entrée', 'Séjour', 'Cuisine', 'Chambre 1', 'Chambre 2', 'Chambre 3', 'Salle de bain', 'WC', 'Extérieur', 'Cave ou garage'];
export function elementsPour(nom) {
  const n = nom.toLowerCase();
  if (/cuisine/.test(n)) return [...BASE, 'Évier et robinetterie', 'Meubles et plan de travail', 'Électroménager', 'Ventilation'];
  if (/bain|douche|eau/.test(n)) return [...BASE, 'Douche ou baignoire', 'Lavabo et robinetterie', 'Ventilation'];
  if (/^wc|toilette/.test(n)) return ['Murs', 'Sol', 'Plafond', 'Portes', 'Prises et éclairage', 'Cuvette et chasse d\'eau', 'Ventilation'];
  if (/ext|jardin|terrasse|balcon/.test(n)) return ['Sol', 'Façade', 'Clôture et portail', 'Végétation', 'Éclairage'];
  if (/cave|garage|parking/.test(n)) return ['Murs', 'Sol', 'Plafond', 'Portes', 'Prises et éclairage'];
  return [...BASE];
}

const TABLES = ['biens', 'depenses', 'travaux', 'etats'];
const vide = () => ({ biens: [], depenses: [], travaux: [], etats: [], supprimes: {}, listes: { dep: [], rec: [] }, modifie: 0, exporte: 0 });
const txt = (v, max = 4000) => typeof v === 'string' ? v.slice(0, max) : '';
const num = v => typeof v === 'number' ? nombre(v) : null;
const date = v => estDate(v) ? v : '';
const parmi = (v, l, d) => l.includes(v) ? v : d;
const id = v => typeof v === 'string' && /^[\w-]{1,60}$/.test(v) ? v : null;
const objets = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
const docs = v => objets(v).filter(d => id(d.id)).map(d => ({ id: d.id, nom: txt(d.nom, 200) || 'Document', type: d.type === 'application/pdf' ? d.type : 'image/jpeg' }));

// Remet des données lues (appareil ou fichier importé) dans la forme attendue.
export function normalise(b) {
  const r = vide(); if (!b || typeof b !== 'object') return r;
  const table = (k, f) => { const vus = new Set(); return objets(b[k]).filter(x => id(x.id) && !vus.has(x.id) && vus.add(x.id)).map(x => ({ id: x.id, maj: num(x.maj) || 0, ...f(x), notes: txt(x.notes), docs: docs(x.docs) })); };
  r.biens = table('biens', x => ({ nom: txt(x.nom, 200) || 'Bien', type: txt(x.type, 60), usage: txt(x.usage, 60), adresse: txt(x.adresse, 400), cp: txt(x.cp, 20), ville: txt(x.ville, 200),
    surface: num(x.surface), pieces: num(x.pieces), achat: date(x.achat), prix: num(x.prix), frais: num(x.frais) }));
  const bs = new Set(r.biens.map(x => x.id)), aBien = x => bs.has(x.bien);
  r.travaux = table('travaux', x => ({ bien: x.bien, titre: txt(x.titre, 200) || 'Travaux', piece: txt(x.piece, 100), statut: parmi(x.statut, Object.keys(STATUTS), 'afaire'), priorite: parmi(x.priorite, Object.keys(PRIORITES), 'normal'),
    debut: date(x.debut), fin: date(x.fin), garantie: date(x.garantie), budget: num(x.budget), artisan: txt(x.artisan, 200), tel: txt(x.tel, 40) })).filter(aBien);
  const ts = new Map(r.travaux.map(x => [x.id, x.bien]));
  r.depenses = table('depenses', x => ({ bien: x.bien, sens: parmi(x.sens, ['depense', 'recette'], 'depense'), categorie: txt(x.categorie, 60), libelle: txt(x.libelle, 200), montant: num(x.montant) || 0, date: date(x.date) || '2000-01-01',
    payee: x.payee !== false, fournisseur: txt(x.fournisseur, 200), travail: ts.get(x.travail) === x.bien ? x.travail : null })).filter(aBien);
  r.etats = table('etats', x => ({ bien: x.bien, type: parmi(x.type, Object.keys(TYPES_ETAT), 'constat'), date: date(x.date) || '2000-01-01', locataire: txt(x.locataire, 200), ref: id(x.ref),
    eau: txt(x.eau, 40), elec: txt(x.elec, 40), elecHC: txt(x.elecHC, 40), gaz: txt(x.gaz, 40), cles: txt(x.cles, 400),
    pieces: objets(x.pieces).filter(p => id(p.id)).map(p => ({ id: p.id, nom: txt(p.nom, 100) || 'Pièce', docs: docs(p.docs),
      elements: objets(p.elements).filter(e => txt(e.nom)).map(e => ({ nom: txt(e.nom, 100), etat: parmi(e.etat, Object.keys(NOTES), ''), note: txt(e.note, 1000) })) })) })).filter(aBien);
  const es = new Map(r.etats.map(x => [x.id, x.bien])); r.etats.forEach(x => { if (es.get(x.ref) !== x.bien || x.ref === x.id) x.ref = null; });
  for (const k in b.supprimes || {}) if (id(k) && num(b.supprimes[k])) r.supprimes[k] = b.supprimes[k];
  for (const k in r.listes) if (Array.isArray(b.listes?.[k])) r.listes[k] = [...new Set(b.listes[k].map(x => txt(x, 60).trim()).filter(Boolean))];
  r.modifie = num(b.modifie) || 0; r.exporte = num(b.exporte) || 0;
  return r;
}

// Réunit deux appareils : pour chaque fiche, la version modifiée en dernier l'emporte, suppressions comprises.
export function fusionne(a, b) {
  const r = vide();
  for (const s of [a.supprimes, b.supprimes]) for (const k in s) r.supprimes[k] = Math.max(r.supprimes[k] || 0, s[k]);
  for (const t of TABLES) {
    const m = new Map(a[t].map(x => [x.id, x]));
    for (const x of b[t]) if (!m.has(x.id) || x.maj > m.get(x.id).maj) m.set(x.id, x);
    r[t] = [...m.values()].filter(x => !(r.supprimes[x.id] >= x.maj));
  }
  for (const k in r.listes) r.listes[k] = [...new Set([...a.listes[k], ...b.listes[k]])];
  return normalise(r);
}

export let base = vide();
export let illisible = false;
export function charge() {
  const brut = localStorage.getItem(CLE); if (!brut) return;
  try { base = normalise(JSON.parse(brut)); }
  catch { illisible = true; localStorage.setItem(CLE + '-illisible', brut); }
}
// Tant que des données illisibles attendent, ou que rien n'est chargé, aucune photo ne doit être effacée.
export const nettoyageSur = () => !!localStorage.getItem(CLE) && !localStorage.getItem(CLE + '-illisible');
function ecrit() {
  try { localStorage.setItem(CLE, JSON.stringify(base)); return true; }
  catch { alert("L'enregistrement a échoué : le stockage de l'appareil est plein ou bloqué. Exporter une sauvegarde depuis les réglages."); return false; }
}
export function enregistre(objet) { base.modifie = Date.now(); if (objet) objet.maj = base.modifie; return ecrit(); }

export const nouvelId = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
export const trouve = (table, i) => base[table].find(x => x.id === i);
export const duBien = (table, b) => base[table].filter(x => !b || x.bien === b);
export function pose(table, objet) {
  const i = base[table].findIndex(x => x.id === objet.id);
  if (i < 0) base[table].push(objet); else base[table][i] = objet;
  return enregistre(objet);
}
export function supprime(table, i) {
  const t = Date.now(), ote = (k, garde) => { base[k] = base[k].filter(x => garde(x) || (base.supprimes[x.id] = t, false)); };
  ote(table, x => x.id !== i);
  if (table === 'biens') for (const k of ['depenses', 'travaux', 'etats']) ote(k, x => x.bien !== i);
  if (table === 'travaux') for (const d of base.depenses) if (d.travail === i) { d.travail = null; d.maj = t; }
  if (table === 'etats') for (const e of base.etats) if (e.ref === i) { e.ref = null; e.maj = t; }
  return enregistre();
}
export const tousDocs = (b = base) => [...TABLES.flatMap(t => b[t].flatMap(x => x.docs)), ...b.etats.flatMap(e => e.pieces.flatMap(p => p.docs))];

export const choixListe = k => [...LISTES[k], ...base.listes[k]];
export function ajouteChoix(k, nom) {
  nom = nom.trim().slice(0, 60);
  const deja = choixListe(k).find(x => x.toLowerCase() === nom.toLowerCase());
  if (!deja) base.listes[k].push(nom);
  return deja || nom;
}
export function retireChoix(k, nom) { base.listes[k] = base.listes[k].filter(x => x !== nom); enregistre(); }

export function marqueExport() { base.exporte = Date.now(); ecrit(); }
export function remplace(b, aExporter) {
  const avant = base; base = b; base.modifie = Date.now(); base.exporte = aExporter ? avant.exporte : base.modifie;
  if (!ecrit()) { base = avant; return false; }
  localStorage.removeItem(CLE + '-illisible'); return true;
}
export function rappelSauvegarde(t = Date.now()) {
  if (base.modifie <= base.exporte) return false;
  return base.exporte ? t - base.exporte > 14 * 864e5 : base.depenses.length + base.travaux.length + base.etats.length >= 4;
}
