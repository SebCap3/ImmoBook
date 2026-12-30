import { base, trouve, pose, duBien, nouvelId, enregistre, STATUTS, PRIORITES } from '../donnees.js';
import { aujourdhui, bilan, dateCourte, euros } from '../calculs.js';
import { esc, entete, ajouter, champ, chiffre, jour, zone, puces, paires, finForm, supprimer, documents, lecteur, filtreBiens, bienChoisi, champBien, nomBien, sansBien } from '../ui.js';
import { ligneDepense } from './depenses.js';

const S = ['encours', 'planifie', 'afaire', 'termine'], P = Object.keys(PRIORITES);
export const triTravaux = l => [...l].sort((a, b) => (a.statut === 'termine') - (b.statut === 'termine') || (a.statut === 'termine' ? (b.fin || b.debut).localeCompare(a.fin || a.debut) : (b.priorite === 'urgent') - (a.priorite === 'urgent') || S.indexOf(a.statut) - S.indexOf(b.statut) || P.indexOf(a.priorite) - P.indexOf(b.priorite) || (a.debut || '9').localeCompare(b.debut || '9')));
const depensesDe = t => base.depenses.filter(d => d.travail === t.id);
export function ligneTravail(t, sansNom) {
  const quand = t.statut === 'termine' ? t.fin && `terminé le ${dateCourte(t.fin)}` : t.statut !== 'afaire' && t.debut ? `${t.debut > aujourdhui() ? 'le' : 'depuis le'} ${dateCourte(t.debut)}` : t.debut && `prévu le ${dateCourte(t.debut)}`;
  return `<a class="ligne" href="#/t/${t.id}"><i class="jauge ${t.statut}" aria-hidden="true"></i><span class="corps"><b>${esc(t.titre)}</b><small>${[sansNom === true ? '' : nomBien(t.bien), esc(t.piece), t.statut === 'termine' && quand ? '' : STATUTS[t.statut], quand].filter(Boolean).join(' · ')}</small></span>${t.priorite === 'urgent' && t.statut !== 'termine' ? '<b class="alerte">Urgent</b>' : ''}</a>`;
}
export function vueTravaux() {
  const tete = entete('Travaux', '', base.biens.length ? ajouter('#/t/nouveau', 'Ajouter des travaux') : '');
  if (!base.biens.length) return tete + sansBien('des travaux');
  const l = triTravaux(duBien('travaux', bienChoisi())), prevu = l.filter(t => t.statut !== 'termine').reduce((s, t) => s + (t.budget || 0), 0);
  const groupe = s => { const g = l.filter(t => t.statut === s); return g.length ? `<section><h2>${STATUTS[s]}<span>${g.length}</span></h2><div class="bloc serre">${g.map(t => ligneTravail(t)).join('')}</div></section>` : ''; };
  return tete + filtreBiens() + (l.length ? `${prevu ? `<section class="total"><p>Budget des travaux à venir et en cours</p><strong>${euros(prevu)}</strong></section>` : ''}<div class="colonnes">${S.map(groupe).join('')}</div>`
    : '<div class="vide"><p>Aucun travaux enregistré.</p><a class="bouton plein" href="#/t/nouveau">Ajouter des travaux</a></div>');
}
export function vueTravail(i) {
  const t = trouve('travaux', i); if (!t) return null;
  const ops = depensesDe(t), b = bilan(ops), rang = Object.keys(STATUTS).indexOf(t.statut), dt = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '', engage = b.depense + b.aPayer;
  return entete(t.titre, '#/travaux', `<a class="mini" href="#/t/${i}/modifier">Modifier</a>`) + `<div class="statuts" role="group" aria-label="Avancement">${Object.entries(STATUTS).map(([k, v], n) => `<button data-act="statut" data-id="${i}" data-s="${k}" class="${n <= rang ? 'fait' : ''}" aria-pressed="${k === t.statut}"><i></i>${v}</button>`).join('')}</div>
  <div class="colonnes"><div><section class="bloc"><dl class="compte">${dt('Bien', `<a href="#/b/${t.bien}">${esc(trouve('biens', t.bien).nom)}</a>`)}${dt('Pièce', esc(t.piece))}${t.statut === 'termine' ? '' : dt('Priorité', PRIORITES[t.priorite])}${dt('Début', dateCourte(t.debut))}${dt('Fin', dateCourte(t.fin))}${dt("Garantie jusqu'au", dateCourte(t.garantie))}${dt('Artisan', esc(t.artisan))}${dt('Téléphone', t.tel && `<a href="tel:${esc(t.tel.replace(/[^\d+]/g, ''))}">${esc(t.tel)}</a>`)}</dl></section>
  ${t.notes ? `<p class="bloc texte">${esc(t.notes)}</p>` : ''}
  <h2>Coût<a href="#/d/nouveau?t=${i}">Ajouter une dépense</a></h2><section class="bloc"><dl class="compte">${dt('Budget ou devis', t.budget != null && euros(t.budget))}<dt>Payé</dt><dd>${euros(b.depense)}</dd>${b.aPayer ? dt('Facturé, à payer', euros(b.aPayer)) : ''}${t.budget != null && engage ? (engage > t.budget ? dt('Dépassement', `<b class="alerte">${euros(engage - t.budget)}</b>`) : dt('Reste sur le budget', euros(t.budget - engage))) : ''}</dl></section>
  ${ops.length ? `<div class="bloc serre">${ops.sort((x, y) => y.date.localeCompare(x.date)).map(d => ligneDepense(d, true)).join('')}</div>` : ''}</div><div>${documents(t, 'travaux', 'Photos, devis et factures')}</div></div>`;
}
export function changeStatut(i, s) {
  const t = trouve('travaux', i); if (t.statut === s) return; t.statut = s;
  if (s === 'encours' && !t.debut) t.debut = aujourdhui();
  if (s === 'termine' && (!t.fin || t.fin > aujourdhui())) t.fin = aujourdhui();
  enregistre(t);
}
export function formTravail(i, q) {
  const t = trouve('travaux', i); if (!t && i !== 'nouveau') return null;
  if (!base.biens.length) return entete('Nouveaux travaux', '#/travaux') + sansBien('des travaux');
  const x = t || { statut: 'afaire', priorite: 'normal', bien: trouve('biens', q.get('b'))?.id || bienChoisi(), piece: q.get('piece') || '' };
  return entete(t ? 'Modifier' : 'Nouveaux travaux', t ? `#/t/${i}` : '#/travaux') + `<form data-form="travail" data-id="${t?.id || ''}">
  ${champ('Travaux', 'titre', x.titre, 'required maxlength="200" placeholder="Refaire les joints, changer la chaudière…"')}${champBien(x.bien)}${champ('Pièce ou zone', 'piece', x.piece, 'maxlength="100" placeholder="Salle de bain, toiture…"')}
  ${puces('Avancement', 'statut', paires(STATUTS), x.statut)}${puces('Priorité', 'priorite', paires(PRIORITES), x.priorite)}
  <div class="duo">${jour('Début', 'debut', x.debut)}${jour('Fin', 'fin', x.fin)}</div>${chiffre('Budget ou devis (€)', 'budget', x.budget)}
  <div class="duo">${champ('Artisan', 'artisan', x.artisan, 'maxlength="200"')}${champ('Téléphone', 'tel', x.tel, 'type="tel" maxlength="40"')}</div>${jour("Garantie jusqu'au", 'garantie', x.garantie)}${zone('Notes', 'notes', x.notes)}${finForm}
  ${t ? supprimer('travaux', t.id, 'Supprimer') : ''}`;
}
export function enregistreTravail(f, { id }) {
  const { t, n } = lecteur(f), av = trouve('travaux', id), bien = t('bien');
  if (!t('titre')) throw new Error('Indiquer les travaux à faire.'); if (!trouve('biens', bien)) throw new Error('Choisir un bien.');
  if (t('debut') && t('fin') && t('fin') < t('debut')) throw new Error('La fin est avant le début.');
  if (av && av.bien !== bien && depensesDe(av).length) throw new Error("Des dépenses sont rattachées à ces travaux : les détacher avant de changer de bien.");
  const x = { id: id || nouvelId(), docs: av?.docs || [], bien, budget: n('budget', 'Budget') };
  for (const k of ['titre', 'piece', 'statut', 'priorite', 'debut', 'fin', 'garantie', 'artisan', 'tel', 'notes']) x[k] = t(k);
  pose('travaux', x); return `#/t/${x.id}`;
}
