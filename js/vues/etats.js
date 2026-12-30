import { base, trouve, pose, duBien, nouvelId, enregistre, TYPES_ETAT, PIECES, elementsPour } from '../donnees.js';
import { aujourdhui, avancement, dateCourte, degradations, elementAvant, NOTES } from '../calculs.js';
import { esc, entete, ajouter, champ, jour, zone, puces, paires, choix, finForm, supprimer, documents, lecteur, filtreBiens, bienChoisi, champBien, nomBien, sansBien } from '../ui.js';

const recents = l => [...l].sort((a, b) => b.date.localeCompare(a.date));
const total = e => e.pieces.reduce((s, p) => { const a = avancement(p); return { faits: s.faits + a.faits, total: s.total + a.total }; }, { faits: 0, total: 0 });
export function vueEtats() {
  const tete = entete('États des lieux', '', base.biens.length ? ajouter('#/e/nouveau', 'Ajouter un état des lieux') : '');
  if (!base.biens.length) return tete + sansBien('un état des lieux');
  const l = recents(duBien('etats', bienChoisi()));
  return tete + filtreBiens() + (l.length ? `<div class="pile">${l.map(e => { const a = total(e); return `<a class="carte" href="#/e/${e.id}"><span class="corps"><b>${TYPES_ETAT[e.type]}, ${dateCourte(e.date)}</b><small>${[nomBien(e.bien), esc(e.locataire)].filter(Boolean).join(' · ')}</small><small>${e.pieces.length} pièce${e.pieces.length > 1 ? 's' : ''} · ${a.faits === a.total ? 'complet' : `${a.faits} sur ${a.total} éléments notés`}</small></span></a>`; }).join('')}</div>`
    : '<div class="vide"><p>Aucun état des lieux.</p><a class="bouton plein" href="#/e/nouveau">Commencer un état des lieux</a></div>');
}
export function vueEtat(i) {
  const e = trouve('etats', i); if (!e) return null;
  const ref = trouve('etats', e.ref), pertes = ref ? degradations(ref, e) : [];
  const releves = [['eau', 'Eau'], ['elec', 'Électricité'], ['elecHC', 'Électricité, heures creuses'], ['gaz', 'Gaz'], ['cles', 'Clés remises']].filter(([k]) => e[k] || ref?.[k]);
  return entete(`${TYPES_ETAT[e.type]}, ${dateCourte(e.date)}`, '#/etats', `<a class="mini" href="#/e/${i}/modifier">Modifier</a>`) + `<p class="sous"><a href="#/b/${e.bien}">${esc(trouve('biens', e.bien).nom)}</a>${e.locataire ? ` · ${esc(e.locataire)}` : ''}${ref ? ` · comparé à <a href="#/e/${ref.id}">l'entrée du ${dateCourte(ref.date)}</a>` : ''}</p>
  <div class="colonnes"><div><h2>Pièces</h2><div class="bloc serre">${e.pieces.map(p => { const a = avancement(p), m = p.elements.filter(x => x.etat === 'mauvais').length; return `<a class="ligne" href="#/e/${i}/p/${p.id}"><span class="corps"><b>${esc(p.nom)}</b><small>${[`${a.faits} sur ${a.total}`, p.docs.length && `${p.docs.length} photo${p.docs.length > 1 ? 's' : ''}`].filter(Boolean).join(' · ')}</small></span>${m ? `<b class="alerte">${m} en mauvais état</b>` : a.total && a.faits === a.total ? '<b class="ok">Fait</b>' : ''}</a>`; }).join('') || '<p class="vide">Aucune pièce.</p>'}</div>
  <form data-form="piece" data-id="${i}" class="ajout-ligne"><input name="nom" required maxlength="100" placeholder="Ajouter une pièce" aria-label="Nom de la pièce"><button class="mini">Ajouter</button></form></div><div>
  ${ref ? `<h2>Dégradé depuis l'entrée</h2>${pertes.length ? `<div class="bloc serre">${pertes.map(x => `<a class="ligne" href="#/e/${i}/p/${x.piece.id}"><span class="corps"><b>${esc(x.element.nom)}</b><small>${esc([x.piece.nom, x.element.note].filter(Boolean).join(' · '))}</small></span><span class="evolution">${NOTES[x.avant.etat]} → <b class="alerte">${NOTES[x.element.etat]}</b></span></a>`).join('')}</div>` : '<p class="vide">Aucune dégradation relevée pour le moment.</p>'}` : ''}
  <h2>Compteurs et clés<a href="#/e/${i}/modifier">${releves.length ? 'Modifier' : 'Renseigner'}</a></h2>${releves.length ? `<section class="bloc"><dl class="compte">${releves.map(([k, n]) => `<dt>${n}</dt><dd>${ref?.[k] ? `<small>${esc(ref[k])} à l'entrée</small>` : ''}${esc(e[k]) || '–'}</dd>`).join('')}</dl></section>` : '<p class="vide">Pas encore renseignés.</p>'}
  ${e.notes ? `<h2>Notes</h2><p class="bloc texte">${esc(e.notes)}</p>` : ''}${documents(e, 'etats', 'Documents')}<p class="sous">Par exemple le document signé, en photo ou en PDF.</p></div></div>`;
}
export function vuePiece(i, pid) {
  const e = trouve('etats', i), n = e?.pieces.findIndex(p => p.id === pid), p = e?.pieces[n]; if (!p) return null;
  const ref = trouve('etats', e.ref), avantP = ref?.pieces.find(x => x.id === pid), suite = e.pieces[n + 1], reste = p.elements.some(x => !x.etat);
  return entete(p.nom, `#/e/${i}`) + `<div class="piece" data-e="${i}" data-p="${pid}">${reste ? '<button class="bouton" data-act="tout-bon">Noter le reste en bon état</button>' : ''}
  ${p.elements.map((x, k) => { const a = elementAvant(ref, pid, x.nom); return `<fieldset class="element"><legend>${esc(x.nom)}</legend>${a?.etat || a?.note ? `<p class="sous">À l'entrée : ${esc([NOTES[a.etat], a.note].filter(Boolean).join(', '))}</p>` : ''}
  <div class="notes">${Object.entries(NOTES).map(([v, t]) => `<label class="n-${v}"><input type="radio" name="etat${k}" data-k="${k}" value="${v}" ${v === x.etat ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
  <input class="remarque" data-k="${k}" value="${esc(x.note)}" maxlength="1000" placeholder="Remarque" aria-label="Remarque sur ${esc(x.nom)}"></fieldset>`; }).join('')}
  <form data-form="element" data-id="${i}" data-p="${pid}" class="ajout-ligne"><input name="nom" required maxlength="100" placeholder="Ajouter un élément" aria-label="Nom de l'élément"><button class="mini">Ajouter</button></form>
  ${documents(e, 'etats', 'Photos', p)}${avantP?.docs.length ? `<h2>Photos à l'entrée</h2><div class="docs">${avantP.docs.map(d => `<button class="doc" data-act="voir-doc" data-doc="${d.id}" data-t="etats" data-id="${ref.id}" data-p="${pid}" data-fixe="1" aria-label="Photo à l'entrée">${d.type === 'application/pdf' ? esc(d.nom) : `<img data-img="${d.id}" alt="">`}</button>`).join('')}</div>` : ''}
  ${suite ? `<a class="bouton plein" href="#/e/${i}/p/${suite.id}">Pièce suivante : ${esc(suite.nom)}</a>` : `<a class="bouton plein" href="#/e/${i}">Terminer</a>`}<button class="bouton danger" data-act="supprime-piece">Supprimer cette pièce</button></div>`;
}
// La notation est enregistrée à chaque geste : rien à valider, rien à perdre si l'application se ferme.
export function note(eid, pid, k, champs) { const e = trouve('etats', eid), x = e?.pieces.find(p => p.id === pid)?.elements[k]; if (x) { Object.assign(x, champs); enregistre(e); } }
export function toutBon(eid, pid) { const e = trouve('etats', eid); e.pieces.find(p => p.id === pid).elements.forEach(x => { x.etat ||= 'bon'; }); enregistre(e); }
export function retirePiece(eid, pid) {
  const e = trouve('etats', eid), p = e.pieces.find(x => x.id === pid);
  if (!confirm(`Supprimer « ${p.nom} » de cet état des lieux, avec ses notes et ses photos ?`)) return false;
  e.pieces = e.pieces.filter(x => x !== p); enregistre(e); return true;
}
const nouvellePiece = nom => ({ id: nouvelId(), nom, docs: [], elements: elementsPour(nom).map(n => ({ nom: n, etat: '', note: '' })) });
export function ajoutePiece(f, { id }) { const e = trouve('etats', id), nom = String(f.get('nom')).trim(); if (nom) { const p = nouvellePiece(nom); e.pieces.push(p); enregistre(e); } return `#/e/${id}`; }
export function ajouteElement(f, { id, p }) { const e = trouve('etats', id), nom = String(f.get('nom')).trim(); if (nom) { e.pieces.find(x => x.id === p).elements.push({ nom, etat: '', note: '' }); enregistre(e); } return `#/e/${id}/p/${p}`; }

export function formEtat(i, q) {
  const e = trouve('etats', i); if (!e && i !== 'nouveau') return null;
  if (!base.biens.length) return entete('Nouvel état des lieux', '#/etats') + sansBien('un état des lieux');
  if (e) return entete('Modifier', `#/e/${i}`) + `<form data-form="etat" data-id="${i}">${jour('Date', 'date', e.date, 'required')}${champ('Locataire', 'locataire', e.locataire, 'maxlength="200"')}
  <h2>Compteurs</h2><div class="duo">${champ('Eau (m³)', 'eau', e.eau, 'maxlength="40" inputmode="decimal"')}${champ('Gaz (m³)', 'gaz', e.gaz, 'maxlength="40" inputmode="decimal"')}${champ('Électricité (kWh)', 'elec', e.elec, 'maxlength="40" inputmode="decimal"')}${champ('Heures creuses', 'elecHC', e.elecHC, 'maxlength="40" inputmode="decimal"')}</div>
  ${champ('Clés remises', 'cles', e.cles, 'maxlength="400" placeholder="2 clés d\'entrée, 1 badge…"')}${zone('Notes', 'notes', e.notes)}${finForm}${supprimer('etats', i, 'Supprimer cet état des lieux')}`;
  const type = TYPES_ETAT[q.get('type')] ? q.get('type') : 'entree', bien = base.biens.length === 1 ? base.biens[0].id : trouve('biens', q.get('b'))?.id || bienChoisi();
  const avant = bien ? recents(duBien('etats', bien)) : [], entrees = avant.filter(x => x.type === 'entree'), ref = type === 'sortie' ? entrees[0] : avant[0];
  return entete('Nouvel état des lieux', '#/etats') + `<form data-form="etat" data-id="">${champBien(bien)}${puces('Type', 'type', paires(TYPES_ETAT), type)}
  ${jour('Date', 'date', aujourdhui(), 'required')}${champ('Locataire (facultatif)', 'locataire', type === 'sortie' ? ref?.locataire : '', 'maxlength="200"')}
  ${avant.length ? choix(type === 'sortie' ? "Comparer à l'entrée" : 'Reprendre les pièces de', 'ref', [...(type === 'sortie' ? entrees : avant).map(x => [x.id, `${TYPES_ETAT[x.type]}, ${dateCourte(x.date)}${x.locataire ? `, ${x.locataire}` : ''}`]), ['', type === 'sortie' ? 'Sans comparaison' : 'Partir de zéro']], ref?.id) : ''}
  <div class="depart" ${ref ? 'hidden' : ''}>${puces('Pièces', 'piece', paires(PIECES), ['Entrée', 'Séjour', 'Cuisine', 'Chambre 1', 'Salle de bain', 'WC'], 'checkbox')}</div><p class="sous">D'autres pièces peuvent être ajoutées ensuite.</p>${finForm.replace('Enregistrer', 'Commencer')}`;
}
export function enregistreEtat(f, { id }) {
  const { t } = lecteur(f); if (!t('date')) throw new Error('Indiquer la date.');
  if (id) { const e = trouve('etats', id); for (const k of ['date', 'locataire', 'eau', 'elec', 'elecHC', 'gaz', 'cles', 'notes']) e[k] = t(k); enregistre(e); return `#/e/${id}`; }
  const bien = t('bien'), type = t('type'); if (!trouve('biens', bien)) throw new Error('Choisir un bien.');
  const ref = duBien('etats', bien).find(x => x.id === t('ref'));
  if (ref && type === 'sortie' && t('date') < ref.date) throw new Error("La sortie est avant l'entrée choisie.");
  // Mêmes identifiants de pièces que l'état repris : c'est ce qui permet la comparaison.
  const pieces = ref ? ref.pieces.map(p => ({ id: p.id, nom: p.nom, docs: [], elements: p.elements.map(x => ({ nom: x.nom, etat: '', note: '' })) })) : f.getAll('piece').map(nouvellePiece);
  const e = { id: nouvelId(), bien, type, date: t('date'), locataire: t('locataire'), ref: type === 'sortie' && ref ? ref.id : null, eau: '', elec: '', elecHC: '', gaz: '', cles: '', notes: '', docs: [], pieces };
  pose('etats', e); return `#/e/${e.id}`;
}
