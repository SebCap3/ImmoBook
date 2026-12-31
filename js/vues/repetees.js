// Dépenses et recettes qui reviennent : prêt, assurance, charges, loyer… Les mouvements échus se créent à l'ouverture de l'application.
import { base, trouve, pose, duBien, nouvelId, genere, completeAvant, declare, DECLARER } from '../donnees.js';
import { aujourdhui, dateCourte, euros, parMoisLisse, prochaine, plusMois } from '../calculs.js';
import { esc, entete, ajouter, champ, chiffre, jour, zone, puces, liste, finForm, supprimer, documents, lecteur, filtreBiens, bienChoisi, champBien, nomBien, sansBien, champContact } from '../ui.js';
import { ligneDepense, lienContact } from './depenses.js';

const TOUS = { mois: 'Tous les mois', trimestre: 'Tous les 3 mois', semestre: 'Tous les 6 mois', an: 'Tous les ans' };
export const titreRepetee = r => r.libelle || r.categorie || (r.sens === 'recette' ? 'Recette' : 'Dépense');
export const actives = (b, t = aujourdhui()) => duBien('recurrences', b).filter(r => prochaine(r, t));
export const fixes = (b, sens = 'depense') => actives(b).filter(r => r.sens === sens).reduce((s, r) => s + parMoisLisse(r), 0);
export function ligneRepetee(r, sansNom) {
  const p = prochaine(r, aujourdhui());
  return `<a class="ligne" href="#/r/${r.id}"><span class="corps"><b>${esc(titreRepetee(r))}</b><small>${[sansNom === true ? '' : nomBien(r.bien), TOUS[r.rythme].toLowerCase(), p ? `prochaine le ${dateCourte(p)}` : 'terminée'].filter(Boolean).join(' · ')}</small></span><span class="montant ${r.sens}">${r.sens === 'recette' ? '+ ' : ''}${euros(r.montant)}</span></a>`;
}
export function vueRepetees() {
  const tete = entete('Dépenses répétées', '#/depenses', base.biens.length ? ajouter('#/r/nouveau', 'Programmer une dépense') : '');
  if (!base.biens.length) return tete + sansBien('des dépenses');
  const l = duBien('recurrences', bienChoisi()).sort((a, b) => titreRepetee(a).localeCompare(titreRepetee(b), 'fr')), t = aujourdhui(), b = bienChoisi(), d = fixes(b), r = fixes(b, 'recette');
  const groupe = (nom, g) => g.length ? `<div><h2>${nom}</h2><div class="bloc serre">${g.map(x => ligneRepetee(x)).join('')}</div></div>` : '';
  return tete + filtreBiens() + (l.length ? `<section class="total"><p>Dépenses fixes, en moyenne par mois</p><strong>${euros(d)}</strong>${r ? `<p class="deux"><span>Recettes fixes <b>${euros(r)}</b></span><span>Solde <b>${euros(r - d)}</b></span></p>` : ''}</section>
  <div class="colonnes">${groupe('Dépenses', l.filter(x => x.sens === 'depense' && prochaine(x, t)))}${groupe('Recettes', l.filter(x => x.sens === 'recette' && prochaine(x, t)))}${groupe('Terminées', l.filter(x => !prochaine(x, t)))}</div>`
    : '<div class="vide"><p>Prêt, assurance, charges, taxe foncière, loyer… Une fois programmé, chaque mouvement s\'ajoute tout seul à sa date.</p><a class="bouton plein" href="#/r/nouveau">Programmer une dépense</a></div>');
}
export function vueRepetee(i) {
  const r = trouve('recurrences', i); if (!r) return null;
  const ops = base.depenses.filter(d => d.recurrence === i).sort((a, b) => b.date.localeCompare(a.date)), p = prochaine(r, aujourdhui()), dt = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '';
  return entete(titreRepetee(r), '#/repetees', `<a class="mini" href="#/r/${i}/modifier">Modifier</a>`) + `<section class="total"><p>${TOUS[r.rythme]}</p><strong>${r.sens === 'recette' ? '+ ' : ''}${euros(r.montant)}</strong></section>
  <div class="colonnes"><div><section class="bloc"><dl class="compte">${dt('Bien', `<a href="#/b/${r.bien}">${esc(trouve('biens', r.bien).nom)}</a>`)}${dt('Catégorie', esc(r.categorie))}${dt(r.sens === 'recette' ? 'Versé par' : 'Payé à', lienContact(r.contact))}${dt('Prochaine', p ? dateCourte(p) : 'Terminée')}${dt('Première', dateCourte(r.debut))}${dt('Dernière', dateCourte(r.fin))}${dt('Règlement', r.auto ? 'Automatique' : 'À confirmer à chaque fois')}${dt('À déclarer', DECLARER[r.declarer])}</dl></section>
  ${r.notes ? `<p class="bloc texte">${esc(r.notes)}</p>` : ''}${documents(r, 'recurrences', 'Contrat et documents')}</div>
  <div><h2>Déjà ajoutées<span>${ops.length}</span></h2>${ops.length ? `<div class="bloc serre">${ops.slice(0, 12).map(d => ligneDepense(d, true)).join('')}</div>${ops.length > 12 ? '<p class="sous">Les plus anciennes sont dans l\'onglet Dépenses.</p>' : ''}` : '<p class="vide">Aucune pour le moment.</p>'}</div></div>`;
}
export function formRepetee(i, q) {
  const r = trouve('recurrences', i); if (!r && i !== 'nouveau') return null;
  if (!base.biens.length) return entete('Dépense répétée', '#/repetees') + sansBien('une dépense');
  const x = r || { sens: 'depense', rythme: 'mois', auto: true, debut: aujourdhui(), bien: trouve('biens', q.get('b'))?.id || bienChoisi() }, rec = x.sens === 'recette';
  return entete(r ? 'Modifier' : 'Dépense répétée', r ? `#/r/${i}` : '#/repetees') + `<form data-form="repetee" data-id="${r?.id || ''}">
  ${puces('Sens', 'sens', [['depense', 'Dépense'], ['recette', 'Recette']], x.sens)}${chiffre('Montant à chaque fois (€)', 'montant', x.montant, 'required')}${champBien(x.bien)}
  ${puces('Fréquence', 'rythme', Object.entries(TOUS), x.rythme)}
  ${liste('Catégorie', 'dep', 'dep', rec ? '' : x.categorie)}${liste('Catégorie', 'rec', 'rec', rec ? x.categorie : '')}
  <div class="duo">${jour('Première date', 'debut', x.debut, 'required')}${jour('Dernière (facultatif)', 'fin', x.fin)}</div><p class="sous">Avec une première date passée, les mouvements déjà écoulés sont ajoutés aussi.</p>
  ${puces('Règlement', 'auto', [['1', 'Automatique'], ['0', 'À confirmer']], x.auto ? '1' : '0')}<p class="sous">« À confirmer » : le mouvement reste à payer, ou à recevoir, jusqu'à ce que tu le valides.</p>
  ${champ('Libellé (facultatif)', 'libelle', x.libelle, 'maxlength="200" placeholder="Prêt immobilier, assurance PNO…"')}${champContact('Banque, assureur, agence, syndic…', x.contact, 'organisme')}${puces('À déclarer', 'declarer', Object.entries(DECLARER), x.declarer || '')}<p class="sous">Ce choix s'applique aussi aux mouvements déjà ajoutés qui restent à décider.</p>${zone('Notes', 'notes', x.notes)}
  ${r ? '<p class="sous">Un nouveau montant s\'applique aux prochains mouvements ; ceux déjà ajoutés ne changent pas.</p>' : ''}${finForm}${r ? supprimer('recurrences', r.id, 'Arrêter et supprimer') : ''}`;
}
export function enregistreRepetee(f, { id }) {
  const { t, n, l, contact } = lecteur(f), av = trouve('recurrences', id), montant = n('montant', 'Montant'), sens = t('sens'), k = sens === 'recette' ? 'rec' : 'dep', debut = t('debut');
  if (!trouve('biens', t('bien'))) throw new Error('Choisir un bien.'); if (montant === null) throw new Error('Indiquer le montant.'); if (!debut) throw new Error('Indiquer la première date.');
  if (debut < plusMois(aujourdhui(), -600)) throw new Error('La première date est trop ancienne.');
  if (t('fin') && t('fin') < debut) throw new Error('La dernière date est avant la première.');
  const r = { id: id || nouvelId(), docs: av?.docs || [], bien: t('bien'), sens, montant, rythme: t('rythme'), debut, fin: t('fin'), auto: t('auto') === '1', declarer: t('declarer'), categorie: l(k, k), libelle: t('libelle'), contact: contact(), notes: t('notes'), jusque: av?.jusque || '' };
  // Répétition prolongée après sa fin : on reprend à l'ancienne dernière date.
  if (av?.fin && (!r.fin || r.fin > av.fin) && av.fin < r.jusque) r.jusque = av.fin;
  if (av && debut < av.debut) completeAvant(r, av.debut);
  pose('recurrences', r); genere(); if (r.declarer) declare(base.depenses.filter(d => d.recurrence === r.id && !d.declarer), r.declarer); return `#/r/${r.id}`;
}
