// Dates à surveiller. S'y ajoutent d'elles-mêmes les fins de garantie des travaux et les fins de dépenses répétées.
import { base, trouve, pose, duBien, nouvelId, ajouteChoix, enregistre } from '../donnees.js';
import { aujourdhui, dateCourte, reporte, urgence } from '../calculs.js';
import { esc, entete, ajouter, champ, jour, zone, choix, liste, finForm, supprimer, documents, lecteur, filtreBiens, bienChoisi, champBien, nomBien, sansBien } from '../ui.js';
import { titreRepetee } from './repetees.js';

const TOUS = [['0', 'Une seule fois'], ['1', 'Tous les mois'], ['3', 'Tous les 3 mois'], ['6', 'Tous les 6 mois'], ['12', 'Tous les ans'], ['24', 'Tous les 2 ans'], ['36', 'Tous les 3 ans'], ['60', 'Tous les 5 ans'], ['72', 'Tous les 6 ans'], ['120', 'Tous les 10 ans']];
const RAPPELS = [['7', '1 semaine avant'], ['30', '1 mois avant'], ['60', '2 mois avant'], ['90', '3 mois avant'], ['180', '6 mois avant'], ['365', '1 an avant']];
const titre = e => e.titre || e.type || 'Échéance';
export function echeances(b) {
  const t = aujourdhui();
  return [...duBien('echeances', b).filter(e => !e.fait).map(e => ({ titre: titre(e), sous: e.titre ? e.type : '', bien: e.bien, date: e.date, rappel: e.rappel, href: `#/x/${e.id}` })),
    ...duBien('travaux', b).filter(x => x.garantie >= t).map(x => ({ titre: `Fin de garantie : ${x.titre}`, sous: '', bien: x.bien, date: x.garantie, rappel: 60, href: `#/t/${x.id}` })),
    ...duBien('recurrences', b).filter(r => r.fin >= t).map(r => ({ titre: `Dernière échéance : ${titreRepetee(r)}`, sous: '', bien: r.bien, date: r.fin, rappel: 60, href: `#/r/${r.id}` }))].sort((x, y) => x.date.localeCompare(y.date));
}
export const aSurveiller = b => { const t = aujourdhui(), l = echeances(b); return { urgentes: l.filter(e => urgence(e, t) !== 'tard'), suivante: l.find(e => urgence(e, t) === 'tard') }; };
export function ligneEcheance(e, sansNom) {
  const t = aujourdhui(), u = urgence(e, t), j = Math.round((Date.parse(e.date) - Date.parse(t)) / 864e5);
  return `<a class="ligne" href="${e.href}"><i class="jauge ${u}" aria-hidden="true"></i><span class="corps"><b>${esc(e.titre)}</b><small>${[dateCourte(e.date), sansNom === true ? '' : nomBien(e.bien), esc(e.sous)].filter(Boolean).join(' · ')}</small></span>${u === 'retard' ? '<b class="alerte">Dépassée</b>' : u === 'bientot' ? `<b>${j ? `Dans ${j} jour${j > 1 ? 's' : ''}` : "Aujourd'hui"}</b>` : ''}</a>`;
}
export function vueEcheances() {
  const tete = entete('Échéances', '#/accueil', base.biens.length ? ajouter('#/x/nouveau', 'Ajouter une échéance') : '');
  if (!base.biens.length) return tete + sansBien('une échéance');
  const b = bienChoisi(), t = aujourdhui(), l = echeances(b), passees = duBien('echeances', b).filter(e => e.fait).sort((x, y) => y.fait.localeCompare(x.fait));
  const groupe = (nom, g) => g.length ? `<div><h2>${nom}</h2><div class="bloc serre">${g.map(e => ligneEcheance(e)).join('')}</div></div>` : '';
  return tete + filtreBiens() + (l.length || passees.length ? `<div class="colonnes">${groupe('À traiter', l.filter(e => urgence(e, t) !== 'tard'))}${groupe('Plus tard', l.filter(e => urgence(e, t) === 'tard'))}
  ${passees.length ? `<div><h2>Faites</h2><div class="bloc serre">${passees.map(e => `<a class="ligne" href="#/x/${e.id}"><span class="corps"><b>${esc(titre(e))}</b><small>${[`faite le ${dateCourte(e.fait)}`, nomBien(e.bien)].filter(Boolean).join(' · ')}</small></span></a>`).join('')}</div></div>` : ''}</div>`
    : '<div class="vide"><p>Diagnostics, assurance, entretien de la chaudière, fin de bail… Les dates proches remontent sur l\'accueil.</p><a class="bouton plein" href="#/x/nouveau">Ajouter une échéance</a></div>');
}
const nomDe = (l, v) => l.find(([k]) => k === String(v))?.[1];
export function vueEcheance(i) {
  const e = trouve('echeances', i); if (!e) return null; const dt = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '';
  return entete(titre(e), '#/echeances', `<a class="mini" href="#/x/${i}/modifier">Modifier</a>`) + `<section class="total"><p>${e.fait ? `Faite le ${dateCourte(e.fait)}` : urgence(e, aujourdhui()) === 'retard' ? 'Date dépassée' : 'Prévue le'}</p><strong>${dateCourte(e.date)}</strong></section>
  ${e.fait ? '' : `<button class="bouton plein" data-act="echeance-faite" data-id="${i}">${e.tous ? `C'est fait, prochaine le ${dateCourte(reporte(e.date, e.tous, aujourdhui()))}` : "C'est fait"}</button>`}
  <section class="bloc"><dl class="compte">${dt('Bien', `<a href="#/b/${e.bien}">${esc(trouve('biens', e.bien).nom)}</a>`)}${dt('Type', esc(e.type))}${dt('Répétition', nomDe(TOUS, e.tous))}${dt("Affichée sur l'accueil", nomDe(RAPPELS, e.rappel))}</dl></section>
  ${e.notes ? `<p class="bloc texte">${esc(e.notes)}</p>` : ''}${documents(e, 'echeances')}`;
}
export function faite(i) { const e = trouve('echeances', i), t = aujourdhui(); if (e.tous) e.date = reporte(e.date, e.tous, t); else e.fait = t; enregistre(e); return e; }
export function formEcheance(i, q) {
  const e = trouve('echeances', i); if (!e && i !== 'nouveau') return null;
  if (!base.biens.length) return entete('Nouvelle échéance', '#/echeances') + sansBien('une échéance');
  const x = e || { type: '', tous: 0, rappel: 30, bien: trouve('biens', q.get('b'))?.id || bienChoisi() };
  return entete(e ? 'Modifier' : 'Nouvelle échéance', e ? `#/x/${i}` : '#/echeances') + `<form data-form="echeance" data-id="${e?.id || ''}">${liste('Type', 'type', 'ech', x.type)}${champ('Précision (facultatif)', 'titre', x.titre, 'maxlength="200" placeholder="DPE, assurance propriétaire…"')}${champBien(x.bien)}
  ${jour('Date', 'date', x.date, 'required')}<div class="duo">${choix('Répétition', 'tous', TOUS, String(x.tous))}${choix("Afficher sur l'accueil", 'rappel', RAPPELS, String(x.rappel))}</div>${zone('Notes', 'notes', x.notes)}${finForm}${e ? supprimer('echeances', e.id, 'Supprimer') : ''}`;
}
export function enregistreEcheance(f, { id }) {
  const { t } = lecteur(f), av = trouve('echeances', id); if (!trouve('biens', t('bien'))) throw new Error('Choisir un bien.'); if (!t('date')) throw new Error('Indiquer la date.');
  const type = t('typeAutre') ? ajouteChoix('ech', t('typeAutre')) : t('type'); if (!type && !t('titre')) throw new Error('Choisir un type ou écrire une précision.');
  const e = { id: id || nouvelId(), docs: av?.docs || [], bien: t('bien'), type, titre: t('titre'), date: t('date'), tous: +t('tous'), rappel: +t('rappel'), notes: t('notes'), fait: av && av.date === t('date') ? av.fait : '' };
  pose('echeances', e); return `#/x/${e.id}`;
}
