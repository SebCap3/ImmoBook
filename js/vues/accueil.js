import { base, rappelSauvegarde } from '../donnees.js';
import { aujourdhui, bilan, dateCourte, euros } from '../calculs.js';
import { esc, entete, icone, plaque, estLoue } from '../ui.js';
import { ligneDepense } from './depenses.js';
import { aSurveiller, ligneEcheance } from './echeances.js';
import { ligneTravail, triTravaux } from './travaux.js';

export function vueAccueil() {
  const an = aujourdhui().slice(0, 4), tete = entete('ImmoBook', '', `<a class="rond" href="#/reglages" aria-label="Réglages">${icone('reglages')}</a>`);
  if (!base.biens.length) return tete + `<section class="debut"><span class="plaque geante" aria-hidden="true">1</span><h2>Ajouter un premier bien</h2>
    <p>Un appartement, une maison, un garage… Les dépenses, les travaux et les états des lieux s'y rattachent ensuite.</p><a class="bouton plein" href="#/b/nouveau">Ajouter un bien</a>
    <a class="bouton" href="#/reglages">Importer une sauvegarde</a></section>`;
  const b = bilan(base.depenses.filter(d => d.date.startsWith(an)));
  const aPayer = base.depenses.filter(d => d.sens === 'depense' && !d.payee).sort((x, y) => x.date.localeCompare(y.date));
  const travaux = triTravaux(base.travaux.filter(t => t.statut !== 'termine'));
  const ech = aSurveiller(''), loues = new Set(base.biens.filter(estLoue).map(x => x.id)), partLoue = bilan(base.depenses.filter(d => d.date.startsWith(an) && loues.has(d.bien))).depense;
  return tete + (rappelSauvegarde() ? '<a class="avis" href="#/reglages">Des données récentes ne sont pas sauvegardées. <b>Exporter une sauvegarde</b></a>' : '') + `
  <section class="total"><p>Dépensé en ${an}</p><strong>${euros(b.depense)}</strong>${b.recette ? `<p class="deux"><span>Recettes <b>${euros(b.recette)}</b></span><span>Solde <b>${euros(b.solde)}</b></span></p>` : ''}${loues.size && loues.size < base.biens.length ? `<p class="deux"><span>Biens loués <b>${euros(partLoue)}</b></span><span>Autres <b>${euros(b.depense - partLoue)}</b></span></p>` : ''}<a href="#/suivi">Voir le suivi global</a></section>
  <div class="trois"><a href="#/d/nouveau">${icone('depenses')}Dépense</a><a href="#/t/nouveau">${icone('travaux')}Travaux</a><a href="#/x/nouveau">${icone('echeances')}Échéance</a></div>
  <div class="colonnes"><div>
  <h2>À payer${aPayer.length ? `<span>${euros(bilan(aPayer).aPayer)}</span>` : ''}</h2>${aPayer.length ? `<div class="bloc serre">${aPayer.slice(0, 6).map(ligneDepense).join('')}</div>${aPayer.length > 6 ? `<p class="sous">Et ${aPayer.length - 6} de plus dans l'onglet Dépenses.</p>` : ''}` : '<p class="vide">Rien à payer.</p>'}
  <h2>À surveiller<a href="#/echeances">Toutes</a></h2>${ech.urgentes.length ? `<div class="bloc serre">${ech.urgentes.slice(0, 6).map(ligneEcheance).join('')}</div>` : `<p class="vide">${ech.suivante ? `Rien d'urgent. Prochaine : ${esc(ech.suivante.titre)}, le ${dateCourte(ech.suivante.date)}.` : 'Aucune échéance enregistrée.'}</p>`}
  </div><div>
  <h2>Travaux à suivre</h2>${travaux.length ? `<div class="bloc serre">${travaux.slice(0, 6).map(ligneTravail).join('')}</div>` : '<p class="vide">Aucun travaux en attente.</p>'}
  </div></div>
  <h2>Mes biens</h2><div class="pile">${base.biens.map(x => carteBien(x, an)).join('')}</div>`;
}
export function carteBien(b, an) {
  const d = bilan(base.depenses.filter(x => x.bien === b.id && x.date.startsWith(an))), t = base.travaux.filter(x => x.bien === b.id && x.statut !== 'termine').length;
  return `<a class="carte" href="#/b/${b.id}">${plaque(b)}<span class="corps"><b>${esc(b.nom)}</b><small>${esc([b.ville, b.usage || b.type].filter(Boolean).join(' · '))}</small><small>${euros(d.depense)} dépensés en ${an}${t ? ` · ${t} travaux en attente` : ''}</small></span></a>`;
}
