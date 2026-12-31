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

export const prixArticle = a => Math.round((a.prix || 0) * (a.qte ?? 1) * 100) / 100;
export const totalArticles = l => somme(l.map(a => ({ montant: prixArticle(a) })));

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

// Décale d'un nombre de mois ; le 31 devient le dernier jour des mois plus courts.
export function plusMois(d, n) {
  const [a, m, j] = d.split('-').map(Number), t = a * 12 + m - 1 + n, an = Math.floor(t / 12), mo = t % 12;
  return `${an}-${String(mo + 1).padStart(2, '0')}-${String(Math.min(j, new Date(Date.UTC(an, mo + 1, 0)).getUTCDate())).padStart(2, '0')}`;
}
export const plusJours = (d, n) => new Date(utc(d) + n * 864e5).toISOString().slice(0, 10);

// Dépenses répétées. Chaque date part du début, pour que le 31 ne glisse pas au 28 après février.
export const RYTHMES = { mois: 1, trimestre: 3, semestre: 6, an: 12 };
export function occurrences(r, apres, jusque) {
  const l = [], limite = r.fin && r.fin < jusque ? r.fin : jusque;
  for (let k = 0; k < 1200; k++) { const d = plusMois(r.debut, k * RYTHMES[r.rythme]); if (d > limite) break; if (d > apres) l.push(d); }
  return l;
}
export const prochaine = (r, t) => occurrences(r, t, plusMois(t > r.debut ? t : r.debut, 12))[0] || '';
export const parMoisLisse = r => r.montant / RYTHMES[r.rythme];

// Échéances : en retard, bientôt (dans le délai de rappel) ou plus tard.
export const urgence = (e, t) => e.date < t ? 'retard' : e.date <= plusJours(t, e.rappel) ? 'bientot' : 'tard';
export function reporte(date, mois, t) { let k = 1, d = plusMois(date, mois); while (d <= t && k < 600) d = plusMois(date, mois * ++k); return d; }

// Rendement sur les 12 derniers mois. Le dépôt de garantie n'est pas un revenu ; le crédit n'entre que dans la trésorerie.
export function rendement(ops, cout, t) {
  const regles = ops.filter(o => o.payee && o.date <= t && o.categorie !== 'Dépôt de garantie'), loyers = regles.filter(o => o.sens === 'recette' && o.categorie === 'Loyer');
  if (!loyers.length) return null;
  const il = plusMois(t, -12), an = regles.filter(o => o.date > il), premier = loyers.map(o => o.date).sort()[0];
  let mois = 12; if (premier > il) { mois = 1; while (mois < 12 && plusMois(premier, mois) <= t) mois++; }
  const s = f => somme(an.filter(f)), loyer = s(o => o.sens === 'recette' && o.categorie === 'Loyer'), recettes = s(o => o.sens === 'recette'), depenses = s(o => o.sens === 'depense'), credit = s(o => o.sens === 'depense' && o.categorie === 'Crédit');
  const complet = mois === 12, pc = n => cout ? n / cout * 100 : null;
  return { mois, complet, loyer, brut: pc(loyer * 12 / mois), net: complet ? pc(recettes - depenses + credit) : null, tresorerie: Math.round((recettes - depenses) * 100) / 100 };
}
export const pourcent = n => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(n) + ' %';

// Fichier pour tableur français : point-virgule, virgule décimale, marque UTF-8 pour Excel et Numbers.
export function csv(lignes) {
  const c = v => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return '\ufeff' + lignes.map(l => l.map(c).join(';')).join('\r\n');
}
