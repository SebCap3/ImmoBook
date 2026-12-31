import { base, trouve, pose, duBien, nouvelId, enregistre, STATUTS, PRIORITES, PAR, ORIGINES } from '../donnees.js';
import { aujourdhui, bilan, dateCourte, euros, somme, prixArticle } from '../calculs.js';
import { esc, entete, ajouter, champ, chiffre, jour, zone, puces, paires, finForm, supprimer, documents, lecteur, filtreBiens, bienChoisi, champBien, nomBien, sansBien, liste, choix, champContact, lienTel, versListe } from '../ui.js';
import { ligneDepense, ligneArticle, lienContact } from './depenses.js';

export const filtre = { type: '', par: '' };
const S = ['encours', 'planifie', 'afaire', 'termine'], P = Object.keys(PRIORITES);
export const triTravaux = l => [...l].sort((a, b) => (a.statut === 'termine') - (b.statut === 'termine') || (a.statut === 'termine' ? (b.fin || b.debut).localeCompare(a.fin || a.debut) : (b.priorite === 'urgent') - (a.priorite === 'urgent') || S.indexOf(a.statut) - S.indexOf(b.statut) || P.indexOf(a.priorite) - P.indexOf(b.priorite) || (a.debut || '9').localeCompare(b.debut || '9')));
const depensesDe = t => base.depenses.filter(d => d.travail === t.id);
export function ligneTravail(t, sansNom) {
  const quand = t.statut === 'termine' ? t.fin && `terminé le ${dateCourte(t.fin)}` : t.statut !== 'afaire' && t.debut ? `${t.debut > aujourdhui() ? 'le' : 'depuis le'} ${dateCourte(t.debut)}` : t.debut && `prévu le ${dateCourte(t.debut)}`;
  return `<a class="ligne" href="#/t/${t.id}"><i class="jauge ${t.statut}" aria-hidden="true"></i><span class="corps"><b>${esc(t.titre)}</b><small>${[sansNom === true ? '' : nomBien(t.bien), esc(t.type), esc(t.piece), t.statut === 'termine' && quand ? '' : STATUTS[t.statut], quand].filter(Boolean).join(' · ')}</small></span>${t.priorite === 'urgent' && t.statut !== 'termine' ? '<b class="alerte">Urgent</b>' : ''}</a>`;
}
export function vueTravaux() {
  const tete = entete('Travaux', '', base.biens.length ? ajouter('#/t/nouveau', 'Ajouter des travaux') : '');
  if (!base.biens.length) return tete + sansBien('des travaux');
  const tous = duBien('travaux', bienChoisi()), types = [...new Set(tous.map(t => t.type).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
  if (filtre.type && !types.includes(filtre.type)) filtre.type = '';
  const l = triTravaux(tous.filter(t => (!filtre.type || t.type === filtre.type) && (!filtre.par || t.par === filtre.par))), ids = new Set(l.map(t => t.id)), paye = bilan(base.depenses.filter(d => ids.has(d.travail))).depense, prevu = l.filter(t => t.statut !== 'termine').reduce((s, t) => s + (t.budget || 0), 0);
  const groupe = s => { const g = l.filter(t => t.statut === s); return g.length ? `<section><h2>${STATUTS[s]}<span>${g.length}</span></h2><div class="bloc serre">${g.map(t => ligneTravail(t)).join('')}</div></section>` : ''; };
  return tete + filtreBiens() + (tous.length ? `<div class="duo filtres">${choix('Type', 'fType', [['', 'Tous'], ...types.map(x => [x, x])], filtre.type, 'data-filtre-t="type"')}${choix('Réalisés par', 'fPar', [['', 'Tous'], ...Object.entries(PAR)], filtre.par, 'data-filtre-t="par"')}</div>
  <section class="total"><p>Dépensé pour ces travaux</p><strong>${euros(paye)}</strong>${prevu ? `<p class="deux"><span>Budget des travaux non terminés <b>${euros(prevu)}</b></span></p>` : ''}</section>${l.length ? `<div class="colonnes">${S.map(groupe).join('')}</div>` : '<p class="vide">Aucun travaux avec ces filtres.</p>'}`
    : '<div class="vide"><p>Aucun travaux enregistré.</p><a class="bouton plein" href="#/t/nouveau">Ajouter des travaux</a></div>') + versListe('#/carnet', 'carnet', "Carnet d'adresses", 'Magasins, artisans, organismes');
}
export function vueTravail(i) {
  const t = trouve('travaux', i); if (!t) return null;
  const ops = depensesDe(t), b = bilan(ops), rang = Object.keys(STATUTS).indexOf(t.statut), dt = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '', engage = b.depense + b.aPayer;
  return entete(t.titre, '#/travaux', `<a class="mini" href="#/t/${i}/modifier">Modifier</a>`) + `<div class="statuts" role="group" aria-label="Avancement">${Object.entries(STATUTS).map(([k, v], n) => `<button data-act="statut" data-id="${i}" data-s="${k}" class="${n <= rang ? 'fait' : ''}" aria-pressed="${k === t.statut}"><i></i>${v}</button>`).join('')}</div>
  <div class="colonnes"><div><section class="bloc"><dl class="compte">${dt('Bien', `<a href="#/b/${t.bien}">${esc(trouve('biens', t.bien).nom)}</a>`)}${dt('Type', esc(t.type))}${dt('Réalisé par', PAR[t.par])}${dt('Pièce', esc(t.piece))}${t.statut === 'termine' ? '' : dt('Priorité', PRIORITES[t.priorite])}${dt('Début', dateCourte(t.debut))}${dt('Fin', dateCourte(t.fin))}${dt("Garantie jusqu'au", dateCourte(t.garantie))}${dt(t.par === 'copro' ? 'Entreprise ou syndic' : 'Artisan', lienContact(t.contact))}${dt('Téléphone', trouve('contacts', t.contact)?.tel && lienTel(trouve('contacts', t.contact).tel))}</dl></section>
  ${t.notes ? `<p class="bloc texte">${esc(t.notes)}</p>` : ''}
  <h2>Coût<a href="#/d/nouveau?t=${i}">Ajouter une dépense</a></h2><section class="bloc"><dl class="compte">${dt('Budget ou devis', t.budget != null && euros(t.budget))}<dt>Payé</dt><dd>${euros(b.depense)}</dd>${b.aPayer ? dt('Facturé, à payer', euros(b.aPayer)) : ''}${t.budget != null && engage ? (engage > t.budget ? dt('Dépassement', `<b class="alerte">${euros(engage - t.budget)}</b>`) : dt('Reste sur le budget', euros(t.budget - engage))) : ''}</dl></section>
  ${ops.length ? `<div class="bloc serre">${ops.sort((x, y) => y.date.localeCompare(x.date)).map(d => ligneDepense(d, true)).join('')}</div>` : ''}</div><div>${achats(t, ops)}${documents(t, 'travaux', 'Photos, devis et factures')}</div></div>`;
}

// Achats détaillés (articles des dépenses rattachées) et outils utilisés sans achat.
function achats(t, ops) {
  const l = ops.flatMap(d => d.articles.map(a => [a, d])), mat = l.filter(([a]) => a.type === 'materiau'), out = l.filter(([a]) => a.type === 'outil'), total = x => somme(x.map(([a]) => ({ montant: prixArticle(a) })));
  if (t.par === 'copro' && !l.length && !t.outils.length) return '';
  const connus = [...new Set([...base.travaux.flatMap(x => x.outils.map(o => o.nom)), ...base.depenses.flatMap(d => d.articles.filter(a => a.type === 'outil').map(a => a.nom))])].sort((a, b) => a.localeCompare(b, 'fr'));
  return `<h2>Matériaux achetés<a href="#/d/nouveau?t=${t.id}&achat=1">Ajouter un achat</a></h2>${mat.length ? `<div class="bloc serre">${mat.map(([a, d]) => ligneArticle(a, d)).join('')}</div>${total(mat) ? `<p class="sous">Total : ${euros(total(mat))}, déjà compté dans le coût.</p>` : ''}` : '<p class="vide">Aucun matériau enregistré.</p>'}
  <h2>Outils et matériel utilisés</h2>${out.length || t.outils.length ? `<div class="bloc serre">${out.map(([a, d]) => ligneArticle(a, d)).join('')}${t.outils.map(o => `<div class="ligne"><span class="corps"><b>${esc(o.nom)}</b><small>${ORIGINES[o.origine]}</small></span><button class="mini croix" data-act="retire-outil" data-id="${t.id}" data-o="${o.id}" aria-label="Retirer ${esc(o.nom)}">×</button></div>`).join('')}</div>` : ''}
  <form data-form="outil" data-id="${t.id}" class="bloc"><div class="duo nomtype">${champ('Outil ou matériel', 'nom', '', 'required maxlength="200" list="connus" placeholder="Perceuse"')}${choix('Provenance', 'origine', Object.entries(ORIGINES), 'amoi')}</div><datalist id="connus">${connus.map(n => `<option value="${esc(n)}">`).join('')}</datalist><button class="bouton">Ajouter à la liste</button><p class="sous">Un outil acheté pour ces travaux s'ajoute plutôt avec « Ajouter un achat ».</p></form>`;
}
export function ajouteOutil(f, { id }) { const x = trouve('travaux', id), nom = String(f.get('nom')).trim(); if (nom) { x.outils.push({ id: nouvelId(), nom, origine: f.get('origine') }); enregistre(x); } return `#/t/${id}`; }
export function retireOutil(i, o) { const x = trouve('travaux', i); x.outils = x.outils.filter(y => y.id !== o); enregistre(x); }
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
  ${champ('Travaux', 'titre', x.titre, 'required maxlength="200" placeholder="Refaire les joints, changer la chaudière…"')}${champBien(x.bien)}${liste('Type de travaux', 'type', 'tra', x.type)}${puces('Réalisés par', 'par', paires(PAR), x.par)}<p class="sous si-copro">Pour la copropriété, n'indiquer que ta quote-part dans le budget et les dépenses.</p>${champContact('Artisan, entreprise ou syndic', x.contact, 'artisan')}
  ${champ('Pièce ou zone', 'piece', x.piece, 'maxlength="100" placeholder="Salle de bain, toiture…"')}
  ${puces('Avancement', 'statut', paires(STATUTS), x.statut)}${puces('Priorité', 'priorite', paires(PRIORITES), x.priorite)}
  <div class="duo">${jour('Début', 'debut', x.debut)}${jour('Fin', 'fin', x.fin)}</div>${chiffre('Budget ou devis (€)', 'budget', x.budget)}
  ${jour("Garantie jusqu'au", 'garantie', x.garantie)}${zone('Notes', 'notes', x.notes)}${finForm}
  ${t ? supprimer('travaux', t.id, 'Supprimer') : ''}`;
}
export function enregistreTravail(f, { id }) {
  const { t, n, l, contact } = lecteur(f), av = trouve('travaux', id), bien = t('bien');
  if (!t('titre')) throw new Error('Indiquer les travaux à faire.'); if (!trouve('biens', bien)) throw new Error('Choisir un bien.');
  if (t('debut') && t('fin') && t('fin') < t('debut')) throw new Error('La fin est avant le début.');
  if (av && av.bien !== bien && depensesDe(av).length) throw new Error("Des dépenses sont rattachées à ces travaux : les détacher avant de changer de bien.");
  const x = { id: id || nouvelId(), docs: av?.docs || [], outils: av?.outils || [], bien, budget: n('budget', 'Budget'), par: t('par'), type: l('type', 'tra'), contact: t('par') === 'moi' ? null : contact() };
  for (const k of ['titre', 'piece', 'statut', 'priorite', 'debut', 'fin', 'garantie', 'notes']) x[k] = t(k);
  pose('travaux', x); return `#/t/${x.id}`;
}
