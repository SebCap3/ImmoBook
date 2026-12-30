// Calculs purs, sans accès à la page ni au stockage : testés par tests/calculs.test.mjs.
const utc = d => Date.parse(d + 'T00:00:00Z');
export const estDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(utc(d)) && new Date(utc(d)).toISOString().startsWith(d);
export const aujourdhui = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
const format = (d, o) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', ...o }).format(utc(d));
export const dateCourte = d => d ? format(d, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
export const nomMois = d => format(d, { month: 'long', year: 'numeric' });

// « 12,5 » comme « 12.5 » ; null si vide ou invalide.
export function nombre(v) {
  const s = String(v ?? '').replace(/[\s\u00a0\u202f€]/g, '').replace(',', '.');
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
export const euros = n => {
  const r = Math.round(n * 100) / 100, d = Number.isInteger(r) ? 0 : 2;
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: d, maximumFractionDigits: d }).format(r);
};
// Additionne en centimes pour éviter les 0,30000000000000004.
export const somme = l => l.reduce((t, d) => t + Math.round((d.montant || 0) * 100), 0) / 100;

export const payees = (ops, sens = 'depense') => ops.filter(o => o.sens === sens && o.payee);
export function bilan(ops) {
  const depense = somme(payees(ops)), recette = somme(payees(ops, 'recette'));
  return { depense, recette, solde: Math.round((recette - depense) * 100) / 100, aPayer: somme(ops.filter(o => o.sens === 'depense' && !o.payee)) };
}
export function parCategorie(ops) {
  const m = new Map();
  for (const o of ops) { const k = o.categorie || 'Sans catégorie'; m.set(k, [...(m.get(k) || []), o]); }
  return [...m].map(([nom, l]) => ({ nom, total: somme(l) })).sort((a, b) => b.total - a.total);
}
export function parMois(ops) {
  const m = new Map();
  for (const o of [...ops].sort((a, b) => b.date.localeCompare(a.date))) { const k = o.date.slice(0, 7); m.set(k, [...(m.get(k) || []), o]); }
  return [...m].map(([mois, l]) => ({ mois: mois + '-01', ops: l }));
}

// État des lieux : du meilleur au moins bon.
export const NOTES = { neuf: 'Neuf', bon: 'Bon', use: 'Usé', mauvais: 'Mauvais' };
const RANG = Object.keys(NOTES);
export const avancement = p => ({ faits: p.elements.filter(e => e.etat).length, total: p.elements.length });
const cle = s => s.trim().toLowerCase();
export const elementAvant = (ref, pieceId, nom) => ref?.pieces.find(p => p.id === pieceId)?.elements.find(e => cle(e.nom) === cle(nom));
export function degradations(entree, sortie) {
  const r = [];
  for (const p of sortie.pieces) for (const e of p.elements) {
    const a = elementAvant(entree, p.id, e.nom);
    if (a?.etat && e.etat && RANG.indexOf(e.etat) > RANG.indexOf(a.etat)) r.push({ piece: p, element: e, avant: a });
  }
  return r;
}

// Fichier pour tableur français : point-virgule, virgule décimale, marque UTF-8 pour Excel et Numbers.
export function csv(lignes) {
  const c = v => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return '\ufeff' + lignes.map(l => l.map(c).join(';')).join('\r\n');
}
