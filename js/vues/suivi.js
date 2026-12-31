// Suivi global : tous les biens côte à côte, loués et occupés séparés.
import { base, duBien } from '../donnees.js';
import { aujourdhui, bilan, euros, parCategorie, payees, pourcent, rendement } from '../calculs.js';
import { esc, entete, estLoue, choix, versListe } from '../ui.js';
import { repartition } from './depenses.js';
import { fixes } from './repetees.js';

export const filtre = { an: null };
export const coutAchat = b => (b.prix || 0) + (b.frais || 0);
export const rendementDe = b => rendement(duBien('depenses', b.id), coutAchat(b), aujourdhui());
const arrondi = n => euros(Math.round(n));
export function vueSuivi() {
  if (!base.biens.length) return null;
  const an0 = aujourdhui().slice(0, 4), ans = [...new Set([an0, ...base.depenses.map(d => d.date.slice(0, 4))])].sort().reverse(); if (filtre.an === null || (filtre.an && !ans.includes(filtre.an))) filtre.an = an0;
  const ops = base.depenses.filter(d => !filtre.an || d.date.startsWith(filtre.an)), b = bilan(ops);
  const groupes = [['Biens loués', base.biens.filter(estLoue)], ['Mon logement', base.biens.filter(x => x.usage === 'Résidence principale')], ['Autres biens', base.biens.filter(x => !estLoue(x) && x.usage !== 'Résidence principale')]].filter(([, l]) => l.length);
  const rang = (nom, o, href) => { const x = bilan(o); return `<tr${href ? '' : ' class="somme"'}><th scope="row">${href ? `<a href="${href}">${nom}</a>` : nom}</th><td>${arrondi(x.depense)}</td><td>${arrondi(x.recette)}</td><td class="${x.solde < 0 ? 'alerte' : 'ok'}">${arrondi(x.solde)}</td></tr>`; };
  const de = l => ops.filter(o => l.some(x => x.id === o.bien)), loues = base.biens.filter(estLoue).map(x => [x, rendementDe(x)]);
  return entete('Suivi global', '#/accueil') + `${choix('Année', 'an', [['', 'Toutes les années'], ...ans.map(a => [a, a])], filtre.an, 'data-suivi')}
  <section class="total"><p>Dépensé, tous biens confondus</p><strong>${euros(b.depense)}</strong><p class="deux"><span>Recettes <b>${euros(b.recette)}</b></span><span>Solde <b>${euros(b.solde)}</b></span></p></section>
  <section class="bloc"><table><thead><tr><th scope="col"><span class="cache">Bien</span></th><th scope="col">Dépenses</th><th scope="col">Recettes</th><th scope="col">Solde</th></tr></thead>${groupes.map(([nom, l]) => `<tbody><tr class="groupe"><th colspan="4" scope="colgroup">${nom}</th></tr>${l.map(x => rang(esc(x.nom), de([x]), `#/b/${x.id}`)).join('')}${l.length > 1 ? rang('Total', de(l)) : ''}</tbody>`).join('')}</table></section>
  <div class="colonnes"><div>${loues.length ? `<h2>Rendement des biens loués</h2><section class="bloc"><dl class="compte">${loues.map(([x, r]) => `<dt><a href="#/b/${x.id}">${esc(x.nom)}</a></dt><dd>${!r ? 'Aucun loyer enregistré' : r.brut === null ? "Prix d'achat à renseigner" : r.net === null ? `${pourcent(r.brut)} brut estimé` : `<b>${pourcent(r.net)} net</b><small>${pourcent(r.brut)} brut</small>`}</dd>`).join('')}</dl></section><p class="sous">Sur les 12 derniers mois. Le net retire toutes les dépenses, travaux compris, sauf le crédit. Avant impôts sur les loyers.</p>` : ''}
  ${versListe('#/declaration', 'etats', 'Récapitulatif à déclarer', 'Par année et par bien loué')}
  <h2>Chaque mois, en moyenne</h2><section class="bloc"><dl class="compte"><dt>Dépenses fixes</dt><dd>${euros(fixes(''))}</dd><dt>Recettes fixes</dt><dd>${euros(fixes('', 'recette'))}</dd></dl><p class="sous lien"><a href="#/repetees">Voir les dépenses répétées</a></p></section></div>
  <div>${b.depense ? `<h2>Dépenses par catégorie</h2><section class="bloc">${repartition(parCategorie(payees(ops)))}</section>` : ''}</div></div>`;
}
