import { base, trouve, pose, duBien, nouvelId, TYPES_BIEN, USAGES, TYPES_ETAT } from '../donnees.js';
import { aujourdhui, bilan, dateCourte, euros, parCategorie, payees, pourcent } from '../calculs.js';
import { esc, entete, ajouter, plaque, champ, chiffre, jour, zone, puces, paires, finForm, supprimer, documents, lecteur, choisisBien, estLoue } from '../ui.js';
import { carteBien } from './accueil.js';
import { ligneDepense, repartition } from './depenses.js';
import { ligneRepetee, actives, fixes } from './repetees.js';
import { echeances, ligneEcheance } from './echeances.js';
import { coutAchat, rendementDe } from './suivi.js';
import { ligneTravail, triTravaux } from './travaux.js';

export const vueBiens = () => entete('Biens', '', ajouter('#/b/nouveau', 'Ajouter un bien')) + (base.biens.length
  ? `<div class="pile">${base.biens.map(b => carteBien(b, aujourdhui().slice(0, 4))).join('')}</div>`
  : '<div class="vide"><p>Aucun bien pour le moment.</p><a class="bouton plein" href="#/b/nouveau">Ajouter un bien</a></div>');

export function vueBien(i) {
  const b = trouve('biens', i); if (!b) return null;
  const ops = duBien('depenses', i), tout = bilan(ops), an = aujourdhui().slice(0, 4), annee = bilan(ops.filter(o => o.date.startsWith(an)));
  const travaux = triTravaux(duBien('travaux', i)), ouverts = travaux.filter(t => t.statut !== 'termine'), etats = duBien('etats', i).sort((x, y) => y.date.localeCompare(x.date));
  const lieu = [b.adresse, [b.cp, b.ville].filter(Boolean).join(' ')].filter(Boolean).join(', '), achat = coutAchat(b), rdt = rendementDe(b), rep = actives(i), ech = echeances(i);
  const faits = [b.type, b.usage, b.surface && `${String(b.surface).replace('.', ',')} m²`, b.pieces && `${b.pieces} pièce${b.pieces > 1 ? 's' : ''}`].filter(Boolean).join(' · ');
  const dt = (k, v) => `<dt>${k}</dt><dd>${v}</dd>`;
  return entete(b.nom, '#/biens', `<a class="mini" href="#/b/${i}/modifier">Modifier</a>`) + `
  <section class="facade">${plaque(b, 'grande')}<div>${faits ? `<p>${esc(faits)}</p>` : ''}${lieu ? `<a href="https://maps.apple.com/?q=${encodeURIComponent(lieu)}">${esc(lieu)}</a>` : ''}</div></section>
  <div class="colonnes"><div>
  <section class="bloc"><h2>Argent</h2><dl class="compte">${dt(`Dépensé en ${an}`, euros(annee.depense))}${dt('Dépensé depuis le début', euros(tout.depense))}${tout.aPayer ? dt('Reste à payer', `<b class="alerte">${euros(tout.aPayer)}</b>`) : ''}${tout.recette ? dt('Recettes depuis le début', euros(tout.recette)) : ''}${rep.length ? dt('Dépenses fixes par mois', euros(fixes(i))) : ''}
  ${achat ? dt(`Achat${b.achat ? ` le ${dateCourte(b.achat)}` : ''}${b.frais ? ', frais compris' : ''}`, euros(achat)) + dt("<b>Coût total, achat compris</b>", `<b>${euros(achat + tout.depense)}</b>`) : ''}</dl></section>
  ${estLoue(b) || rdt ? blocRendement(rdt, dt) : ''}${tout.depense ? `<section class="bloc"><h2>Dépenses par catégorie</h2>${repartition(parCategorie(payees(ops)))}</section>` : ''}
  <h2>Derniers mouvements<a href="#/d/nouveau?b=${i}">Ajouter</a></h2>${ops.length ? `<div class="bloc serre">${[...ops].sort((x, y) => y.date.localeCompare(x.date)).slice(0, 5).map(o => ligneDepense(o, true)).join('')}</div>${ops.length > 5 ? `<button class="bouton" data-act="vers-bien" data-o="depenses" data-id="${i}">Voir les ${ops.length} mouvements</button>` : ''}` : '<p class="vide">Aucun mouvement enregistré.</p>'}
  <h2>Dépenses répétées<a href="#/r/nouveau?b=${i}">Ajouter</a></h2>${rep.length ? `<div class="bloc serre">${rep.map(x => ligneRepetee(x, true)).join('')}</div>` : '<p class="vide">Aucune dépense répétée.</p>'}
  </div><div>
  <h2>Échéances<a href="#/x/nouveau?b=${i}">Ajouter</a></h2>${ech.length ? `<div class="bloc serre">${ech.slice(0, 5).map(x => ligneEcheance(x, true)).join('')}</div>` : '<p class="vide">Aucune échéance.</p>'}
  <h2>Travaux<a href="#/t/nouveau?b=${i}">Ajouter</a></h2>${ouverts.length ? `<div class="bloc serre">${ouverts.map(t => ligneTravail(t, true)).join('')}</div>` : '<p class="vide">Aucun travaux en attente.</p>'}${travaux.length > ouverts.length ? `<button class="bouton" data-act="vers-bien" data-o="travaux" data-id="${i}">Voir aussi ${travaux.length - ouverts.length} terminé${travaux.length - ouverts.length > 1 ? 's' : ''}</button>` : ''}
  <h2>États des lieux<a href="#/e/nouveau?b=${i}">Ajouter</a></h2>${etats.length ? `<div class="bloc serre">${etats.map(e => `<a class="ligne" href="#/e/${e.id}"><span class="corps"><b>${TYPES_ETAT[e.type]}</b><small>${esc([dateCourte(e.date), e.locataire].filter(Boolean).join(' · '))}</small></span></a>`).join('')}</div>` : '<p class="vide">Aucun état des lieux.</p>'}
  ${documents(b, 'biens')}<button class="bouton" data-act="vers-bien" data-o="documents" data-id="${i}">Voir tous les documents du bien</button>
  ${b.notes ? `<h2>Notes</h2><p class="bloc texte">${esc(b.notes)}</p>` : ''}</div></div>`;
}

function blocRendement(r, dt) {
  if (!r) return '<section class="bloc"><h2>Rendement</h2><p class="sous">Enregistrer les loyers en recettes, catégorie Loyer, pour le calculer.</p></section>';
  return `<section class="bloc"><h2>Rendement</h2><dl class="compte">${r.brut === null ? '' : dt(r.complet ? 'Brut' : 'Brut estimé', pourcent(r.brut)) + (r.complet ? dt('<b>Net avant impôts</b>', `<b>${pourcent(r.net)}</b>`) : '')}${dt('Loyers reçus', euros(r.loyer))}${dt('Trésorerie, crédit compris', `<b class="${r.tresorerie < 0 ? 'alerte' : 'ok'}">${euros(r.tresorerie)}</b>`)}</dl>
  <p class="sous">${r.brut === null ? "Ajouter le prix d'achat dans la fiche du bien pour obtenir le rendement. " : ''}${r.complet ? 'Sur les 12 derniers mois. Le net retire toutes les dépenses, travaux compris, sauf le crédit.' : `Calculé sur ${r.mois} mois de loyers. Le rendement net s'affichera avec 12 mois.`}</p></section>`;
}
export function formBien(i) {
  const b = trouve('biens', i); if (!b && i !== 'nouveau') return null;
  const x = b || { usage: '', type: 'Appartement', adresse: '' };
  return entete(b ? 'Modifier le bien' : 'Nouveau bien', b ? `#/b/${i}` : '#/biens') + `<form data-form="bien" data-id="${b?.id || ''}">
  ${champ('Nom', 'nom', x.nom, 'required maxlength="200" placeholder="Appartement Lyon, maison…"')}${puces('Usage', 'usage', paires(USAGES), x.usage)}${puces('Type', 'type', paires(TYPES_BIEN), x.type)}
  ${champ('Adresse', 'adresse', x.adresse, 'maxlength="400" placeholder="12 rue des Lilas"')}<div class="duo cpville">${champ('Code postal', 'cp', x.cp, 'maxlength="20" inputmode="numeric"')}${champ('Ville', 'ville', x.ville, 'maxlength="200"')}</div>
  <div class="duo">${chiffre('Surface (m²)', 'surface', x.surface)}${chiffre('Nombre de pièces', 'pieces', x.pieces)}</div>
  ${jour("Date d'achat", 'achat', x.achat)}<div class="duo">${chiffre("Prix d'achat (€)", 'prix', x.prix)}${chiffre('Frais de notaire (€)', 'frais', x.frais)}</div>${zone('Notes', 'notes', x.notes)}${finForm}
  ${b ? supprimer('biens', b.id, 'Supprimer ce bien') : ''}`;
}
export function enregistreBien(f, { id }) {
  const { t, n } = lecteur(f), nouveau = !id; id ||= nouvelId();
  if (!t('nom')) throw new Error('Indiquer un nom.');
  const b = { id, docs: trouve('biens', id)?.docs || [], surface: n('surface', 'Surface'), pieces: n('pieces', 'Nombre de pièces'), prix: n('prix', "Prix d'achat"), frais: n('frais', 'Frais de notaire') };
  for (const k of ['nom', 'type', 'usage', 'adresse', 'cp', 'ville', 'achat', 'notes']) b[k] = t(k);
  pose('biens', b); if (nouveau) choisisBien('');
  return `#/b/${id}`;
}
