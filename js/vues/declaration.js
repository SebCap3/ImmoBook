// Récapitulatif annuel par bien loué. La personne choisit ce qui est à déclarer ; ici on trie et on additionne.
import { base, declare } from '../donnees.js';
import { aujourdhui, bilan, dateCourte, euros, parCategorie, somme } from '../calculs.js';
import { esc, entete, choix, estLoue, sansBien, adresse } from '../ui.js';
import { tableur, titreDepense } from './depenses.js';

export const filtre = { an: '' };
// Seuls les mouvements réglés comptent. Un bien qui n'est plus loué reste présent s'il a quelque chose à déclarer cette année-là.
const reglees = () => base.depenses.filter(d => d.payee && d.date.startsWith(filtre.an));
const concernes = ops => base.biens.filter(b => estLoue(b) || ops.some(d => d.bien === b.id && d.declarer === 'oui'));
export function vueDeclaration() {
  const tete = entete('À déclarer', '#/depenses'); if (!base.biens.length) return tete + sansBien('des dépenses');
  const an0 = aujourdhui().slice(0, 4), ans = [...new Set([an0, ...base.depenses.map(d => d.date.slice(0, 4))])].sort().reverse(); if (!ans.includes(filtre.an)) filtre.an = an0;
  const ops = reglees(), biens = concernes(ops);
  if (!biens.length) return tete + '<p class="vide">Aucun bien loué. L\'usage se choisit dans la fiche du bien.</p>';
  const oui = ops.filter(d => d.declarer === 'oui' && biens.some(b => b.id === d.bien)), t = bilan(oui), sans = oui.filter(d => d.sens === 'depense' && !d.docs.length);
  return tete + `${choix('Année', 'an', ans.map(a => [a, a]), filtre.an, 'data-declaration')}
  <section class="total"><p>Dépenses à déclarer en ${filtre.an}</p><strong>${euros(t.depense)}</strong><p class="deux"><span>Recettes à déclarer <b>${euros(t.recette)}</b></span></p></section>
  ${biens.map(b => bloc(b, ops.filter(d => d.bien === b.id))).join('')}
  ${sans.length ? `<h2>Sans justificatif joint<span>${sans.length}</span></h2><div class="bloc serre">${sans.slice(0, 20).map(d => `<a class="ligne" href="#/d/${d.id}"><span class="corps"><b>${esc(titreDepense(d))}</b><small>${dateCourte(d.date)}</small></span><span class="montant">${euros(d.montant)}</span></a>`).join('')}</div>${sans.length > 20 ? `<p class="sous">Et ${sans.length - 20} de plus.</p>` : ''}` : ''}
  ${oui.length ? '<button class="bouton plein" data-act="csv-declaration">Exporter pour Numbers ou Excel</button>' : ''}
  <p class="sous">Totaux des mouvements réglés, classés selon leur date dans l'application. À toi de vérifier ce qui est déductible, et sur quelle année, avec impots.gouv.fr ou un comptable.</p>`;
}
function bloc(b, ops) {
  const oui = ops.filter(d => d.declarer === 'oui'), partie = (nom, sens) => { const l = oui.filter(d => d.sens === sens); return l.length ? `<h3>${nom}</h3><dl class="compte">${parCategorie(l).map(c => `<dt>${esc(c.nom)}</dt><dd>${euros(c.total)}</dd>`).join('')}<dt><b>Total</b></dt><dd><b>${euros(somme(l))}</b></dd></dl>` : ''; };
  // Les mouvements d'une même dépense répétée se décident d'un coup, les autres un par un.
  const groupes = new Map(); for (const d of ops.filter(x => !x.declarer).sort((x, y) => y.date.localeCompare(x.date))) { const k = d.recurrence || d.id; groupes.set(k, [...(groupes.get(k) || []), d]); }
  const lieu = adresse(b);
  return `<h2><a class="nom" href="#/b/${b.id}">${esc(b.nom)}</a></h2><section class="bloc">${lieu ? `<p class="sous">${esc(lieu)}</p>` : ''}${oui.length ? partie('Recettes', 'recette') + partie('Dépenses', 'depense') : '<p class="vide">Rien à déclarer pour le moment.</p>'}</section>
  ${groupes.size ? `<section class="bloc"><h2>À décider<span>${groupes.size}</span></h2>${[...groupes.values()].map(l => { const d = l[0], ids = l.map(x => x.id).join(','), nom = esc(titreDepense(d)); return `<div class="ligne"><span class="corps"><a href="#/d/${d.id}"><b>${nom}</b><small>${[d.sens === 'recette' ? 'Recette' : '', l.length > 1 ? `${l.length} mouvements` : '', euros(somme(l)), l.length > 1 ? '' : dateCourte(d.date)].filter(Boolean).join(' · ')}</small></a></span><span class="trier"><button class="mini" data-act="declare" data-v="oui" data-ids="${ids}" aria-label="Déclarer ${nom}">Oui</button><button class="mini" data-act="declare" data-v="non" data-ids="${ids}" aria-label="Ne pas déclarer ${nom}">Non</button></span></div>`; }).join('')}</section>` : ''}`;
}
export const trie = (ids, v) => declare(base.depenses.filter(d => ids.includes(d.id)), v);
export function fichier() { const ops = reglees(), b = new Set(concernes(ops).map(x => x.id)); return tableur(ops.filter(d => d.declarer === 'oui' && b.has(d.bien)), `ImmoBook a declarer ${filtre.an}.csv`); }
