// Fiches dans localStorage, sous une seule clé propre à ImmoBook. Les photos et PDF sont à part (documents.js).
import { estDate, nombre, occurrences, aujourdhui, RYTHMES } from './calculs.js';
const CLE = 'immobook';

export const TYPES_BIEN = ['Appartement', 'Maison', 'Immeuble', 'Local', 'Garage ou parking', 'Terrain'];
export const USAGES = ['Résidence principale', 'Résidence secondaire', 'Location vide', 'Location meublée', 'Location saisonnière', 'Vacant'];
export const STATUTS = { afaire: 'À faire', planifie: 'Planifié', encours: 'En cours', termine: 'Terminé' };
export const PRIORITES = { urgent: 'Urgent', normal: 'Normal', plustard: 'Plus tard' };
export const TYPES_ETAT = { entree: 'Entrée', sortie: 'Sortie', constat: 'Constat' };
export const PAR = { moi: 'Moi-même', pro: 'Un professionnel', copro: 'La copropriété' };
export const ORIGINES = { amoi: 'Déjà à moi', loue: 'Loué', prete: 'Emprunté', artisan: "Fourni par l'artisan" };
export const GENRES = { magasin: 'Magasin', artisan: 'Artisan ou entreprise', organisme: 'Organisme (banque, agence, syndic…)' };
export const DECLARER = { oui: 'Oui', non: 'Non', '': 'À décider' };
export const ARTICLES = { materiau: 'Matériau', outil: 'Outil' };
const LISTES = {
  dep: ['Taxe foncière', 'Charges de copropriété', 'Crédit', 'Assurance', 'Travaux', 'Entretien', 'Équipement', 'Énergie', 'Eau', "Frais d'agence", 'Impôts et taxes'],
  rec: ['Loyer', 'Charges locatives', 'Dépôt de garantie', 'Aide ou subvention', 'Remboursement'],
  ech: ['Diagnostic', 'Assurance', 'Entretien de la chaudière', 'Fin de bail', 'Révision du loyer', 'Ramonage'],
  doc: ['États des lieux', 'Factures', 'Devis', 'Baux et contrats', 'Diagnostics', 'Assurances', 'Actes et notaire', 'Copropriété', 'Photos', 'Autres'],
  tra: ['Peinture et papier peint', 'Plomberie', 'Électricité', 'Chauffage et climatisation', 'Menuiserie', 'Portes et fenêtres', 'Sols', 'Murs, cloisons et plafonds', 'Isolation', 'Ventilation', 'Cuisine', 'Salle de bain', 'Toiture', 'Façade', 'Maçonnerie', 'Jardin et extérieur', 'Serrurerie', 'Parties communes'],
};
export const NOMS_LISTES = { dep: 'Catégories de dépenses', rec: 'Catégories de recettes', ech: "Types d'échéance", tra: 'Types de travaux', doc: 'Types de documents' };

const TABLES = ['biens', 'depenses', 'travaux', 'etats', 'recurrences', 'echeances', 'contacts'];
const vide = () => ({ biens: [], depenses: [], travaux: [], etats: [], recurrences: [], echeances: [], contacts: [], supprimes: {}, listes: { dep: [], rec: [], ech: [], tra: [], doc: [] }, modifie: 0, exporte: 0 });
const txt = (v, max = 4000) => typeof v === 'string' ? v.slice(0, max) : '';
const num = v => typeof v === 'number' ? nombre(v) : null;
const date = v => estDate(v) ? v : '';
const parmi = (v, l, d) => l.includes(v) ? v : d;
const id = v => typeof v === 'string' && /^[\w-]{1,60}$/.test(v) ? v : null;
const objets = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
const docs = v => objets(v).filter(d => id(d.id)).map(d => ({ id: d.id, nom: txt(d.nom, 200) || 'Document', type: d.type === 'application/pdf' ? d.type : 'image/jpeg', cat: txt(d.cat, 60), date: date(d.date) }));

const cleNom = s => s.trim().toLowerCase().replace(/\s+/g, ' ');
// Identifiant tiré du nom : deux appareils qui reprennent le même ancien nom créent la même adresse.
const idNom = s => { let h = 5381, g = 52711; for (const c of cleNom(s)) { h = (h * 33 ^ c.codePointAt(0)) >>> 0; g = (g * 31 + c.codePointAt(0)) >>> 0; } return `c-${h.toString(36)}${g.toString(36)}`; };

// Remet des données lues (appareil ou fichier importé) dans la forme attendue.
export function normalise(b) {
  const r = vide(); if (!b || typeof b !== 'object') return r;
  const table = (k, f) => { const vus = new Set(); return objets(b[k]).filter(x => id(x.id) && !vus.has(x.id) && vus.add(x.id)).map(x => ({ id: x.id, maj: num(x.maj) || 0, ...f(x), notes: txt(x.notes), docs: docs(x.docs) })); };
  r.biens = table('biens', x => ({ nom: txt(x.nom, 200) || 'Bien', type: txt(x.type, 60), usage: txt(x.usage, 60), adresse: txt(x.adresse, 400), cp: txt(x.cp, 20), ville: txt(x.ville, 200),
    surface: num(x.surface), pieces: num(x.pieces), achat: date(x.achat), prix: num(x.prix), frais: num(x.frais) }));
  const bs = new Set(r.biens.map(x => x.id)), aBien = x => bs.has(x.bien);
  r.travaux = table('travaux', x => ({ bien: x.bien, titre: txt(x.titre, 200) || 'Travaux', piece: txt(x.piece, 100), statut: parmi(x.statut, Object.keys(STATUTS), 'afaire'), priorite: parmi(x.priorite, Object.keys(PRIORITES), 'normal'),
    debut: date(x.debut), fin: date(x.fin), garantie: date(x.garantie), budget: num(x.budget), type: txt(x.type, 60), par: parmi(x.par, Object.keys(PAR), ''), contact: id(x.contact),
    outils: objets(x.outils).filter(o => id(o.id) && txt(o.nom)).map(o => ({ id: o.id, nom: txt(o.nom, 200), origine: parmi(o.origine, Object.keys(ORIGINES), 'amoi') })) })).filter(aBien);
  const ts = new Map(r.travaux.map(x => [x.id, x.bien]));
  r.recurrences = table('recurrences', x => ({ bien: x.bien, sens: parmi(x.sens, ['depense', 'recette'], 'depense'), categorie: txt(x.categorie, 60), libelle: txt(x.libelle, 200), contact: id(x.contact), montant: num(x.montant) || 0,
    rythme: parmi(x.rythme, Object.keys(RYTHMES), 'mois'), debut: date(x.debut) || '2000-01-01', fin: date(x.fin), auto: x.auto !== false, declarer: parmi(x.declarer, ['oui', 'non'], ''), jusque: date(x.jusque) })).filter(aBien);
  r.echeances = table('echeances', x => ({ bien: x.bien, type: txt(x.type, 60), titre: txt(x.titre, 200), date: date(x.date) || '2000-01-01', rappel: Math.min(3650, num(x.rappel) ?? 30), tous: Math.min(1200, Math.round(num(x.tous) || 0)), fait: date(x.fait) })).filter(aBien);
  const rs = new Set(r.recurrences.map(x => x.id));
  r.depenses = table('depenses', x => ({ bien: x.bien, sens: parmi(x.sens, ['depense', 'recette'], 'depense'), categorie: txt(x.categorie, 60), libelle: txt(x.libelle, 200), montant: num(x.montant) || 0, date: date(x.date) || '2000-01-01',
    payee: x.payee !== false, declarer: parmi(x.declarer, ['oui', 'non'], ''), contact: id(x.contact), articles: objets(x.articles).filter(a => txt(a.nom)).map(a => ({ nom: txt(a.nom, 200), type: parmi(a.type, Object.keys(ARTICLES), 'materiau'), qte: num(a.qte) ?? 1, prix: num(a.prix) })), travail: ts.get(x.travail) === x.bien ? x.travail : null, recurrence: rs.has(x.recurrence) ? x.recurrence : null })).filter(aBien);
  r.etats = table('etats', x => ({ bien: x.bien, type: parmi(x.type, Object.keys(TYPES_ETAT), 'constat'), date: date(x.date) || '2000-01-01', locataire: txt(x.locataire, 200),
    constats: objets(x.constats).filter(c => id(c.id)).map(c => ({ id: c.id, lieu: txt(c.lieu, 200), texte: txt(c.texte, 1000), retenue: num(c.retenue) })) })).filter(aBien);
  r.contacts = table('contacts', x => ({ nom: txt(x.nom, 200) || 'Sans nom', genre: parmi(x.genre, Object.keys(GENRES), 'magasin'), adresse: txt(x.adresse, 400), cp: txt(x.cp, 20), ville: txt(x.ville, 200), tel: txt(x.tel, 40), mail: txt(x.mail, 200), siret: txt(x.siret, 40) }));
  // Première version : le nom de l'artisan ou du magasin était un simple texte. Il devient une adresse du carnet.
  const cs = new Map(r.contacts.map(c => [c.id, c])), noms = new Map(r.contacts.map(c => [cleNom(c.nom), c]));
  const reprend = (l, brut, champ, genre) => { const av = new Map(objets(brut).map(x => [x.id, x])); for (const x of l) {
    const nom = txt(av.get(x.id)?.[champ], 200).trim(); if (!cs.has(x.contact)) x.contact = null; if (x.contact || !nom) continue;
    let c = noms.get(cleNom(nom)) || cs.get(idNom(nom)); if (!c) { c = { id: idNom(nom), maj: 1, nom, genre, adresse: '', cp: '', ville: '', tel: '', mail: '', siret: '', notes: '', docs: [] }; r.contacts.push(c); cs.set(c.id, c); noms.set(cleNom(nom), c); }
    c.tel ||= txt(av.get(x.id).tel, 40); x.contact = c.id;
  } };
  reprend(r.travaux, b.travaux, 'artisan', 'artisan'); reprend(r.recurrences, b.recurrences, 'fournisseur', 'organisme'); reprend(r.depenses, b.depenses, 'fournisseur', 'magasin');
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
    // Une adresse supprimée d'un côté mais encore utilisée de l'autre est gardée.
    const garde = t === 'contacts' ? new Set([...r.depenses, ...r.travaux, ...r.recurrences].map(x => x.contact)) : new Set();
    r[t] = [...m.values()].filter(x => !(r.supprimes[x.id] >= x.maj) || (garde.has(x.id) && delete r.supprimes[x.id]));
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
  if (table === 'biens') for (const k of TABLES.slice(1)) ote(k, x => x.bien !== i);
  if (table === 'travaux') for (const d of base.depenses) if (d.travail === i) { d.travail = null; d.maj = t; }
  if (table === 'recurrences') for (const d of base.depenses) if (d.recurrence === i) d.recurrence = null;
  return enregistre();
}
export const usages = c => ({ depenses: base.depenses.filter(x => x.contact === c), travaux: base.travaux.filter(x => x.contact === c), recurrences: base.recurrences.filter(x => x.contact === c) });
// Type d'un document : celui qui a été choisi, sinon déduit de la fiche à laquelle il est joint.
export function typeDoc(d, table, o) {
  if (d.cat) return d.cat; const pdf = d.type === 'application/pdf';
  if (table === 'etats') return 'États des lieux'; if (table === 'depenses') return 'Factures'; if (table === 'recurrences') return o.categorie === 'Assurance' ? 'Assurances' : 'Baux et contrats';
  if (table === 'echeances' && /diagnostic/i.test(o.type)) return 'Diagnostics'; if (table === 'echeances' && /assurance/i.test(o.type)) return 'Assurances';
  return !pdf ? 'Photos' : table === 'travaux' ? 'Devis' : 'Autres';
}
export const catalogue = () => TABLES.flatMap(t => base[t].flatMap(o => o.docs.map(d => ({ d, table: t, o, bien: t === 'biens' ? o.id : o.bien || '', cat: typeDoc(d, t, o) }))));
// Déplace un document d'une fiche à une autre, sans toucher au fichier.
export function deplace(d, de, vers) { if (de === vers) return; de.docs = de.docs.filter(x => x.id !== d.id); vers.docs.push(d); enregistre(vers); enregistre(de); }
export const tousDocs = (b = base) => TABLES.flatMap(t => b[t].flatMap(x => x.docs));

// Crée les mouvements échus d'une dépense répétée. L'identifiant vient de la date : deux appareils créent la même fiche,
// une fiche supprimée ne revient pas, et maj à 1 laisse gagner toute modification faite à la main.
function cree(r, dates) {
  let n = 0;
  for (const d of dates) {
    const id = `${r.id}-${d.replace(/-/g, '')}`; if (base.supprimes[id] || trouve('depenses', id)) continue;
    base.depenses.push({ id, maj: 1, bien: r.bien, sens: r.sens, categorie: r.categorie, libelle: r.libelle, contact: r.contact, articles: [], montant: r.montant, date: d, payee: r.auto, declarer: r.declarer, travail: null, recurrence: r.id, notes: '', docs: [] }); n++;
  }
  return n;
}
export function genere(t = aujourdhui()) {
  let n = 0, change = false;
  for (const r of base.recurrences) if (r.jusque < t) { n += cree(r, occurrences(r, r.jusque, t)); r.jusque = t; change = true; }
  if (change) ecrit(); return n;
}
// Un début avancé dans le passé ajoute les mouvements manquants, sans toucher à ceux qui existent.
export function completeAvant(r, ancienDebut) { return cree(r, occurrences(r, '', ancienDebut).filter(d => d < ancienDebut)); }

// Applique un choix à plusieurs mouvements en un seul enregistrement.
export function declare(ops, v) { const t = Date.now(); for (const d of ops) { d.declarer = v; d.maj = t; } enregistre(); }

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
