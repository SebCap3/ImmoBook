// États des lieux établis par l'agence : on garde les documents, on les compare et on note les différences.
import { base, trouve, pose, duBien, nouvelId, enregistre, TYPES_ETAT } from '../donnees.js';
import { aujourdhui, dateCourte, euros } from '../calculs.js';
import { esc, entete, ajouter, champ, chiffre, jour, zone, puces, paires, choix, finForm, supprimer, documents, lecteur, filtreBiens, bienChoisi, champBien, nomBien, sansBien } from '../ui.js';
import { affiche } from '../documents.js';

const recents = l => [...l].sort((a, b) => b.date.localeCompare(a.date) || (b.type === 'sortie') - (a.type === 'sortie'));
const nom = e => `${TYPES_ETAT[e.type]}, ${dateCourte(e.date)}`;
const retenues = e => e.constats.reduce((s, c) => s + (c.retenue || 0), 0);
const pluriel = (n, un) => `${n} ${un}${n > 1 ? 's' : ''}`;
export function vueEtats() {
  const tete = entete('États des lieux', '#/documents', base.biens.length ? ajouter('#/e/nouveau', 'Ajouter un état des lieux') : '');
  if (!base.biens.length) return tete + sansBien('un état des lieux');
  const l = recents(duBien('etats', bienChoisi()));
  return tete + filtreBiens() + (l.length ? `<div class="pile">${l.map(e => `<a class="carte" href="#/e/${e.id}"><span class="corps"><b>${nom(e)}</b><small>${[nomBien(e.bien), esc(e.locataire)].filter(Boolean).join(' · ')}</small><small>${[e.docs.length ? pluriel(e.docs.length, 'document') : 'Aucun document', e.constats.length && pluriel(e.constats.length, 'différence'), retenues(e) && `${euros(retenues(e))} retenus`].filter(Boolean).join(' · ')}</small></span></a>`).join('')}</div>`
    : '<div class="vide"><p>Ajouter ici les états des lieux envoyés par l\'agence, en PDF ou en photo, pour les retrouver et les comparer.</p><a class="bouton plein" href="#/e/nouveau">Ajouter un état des lieux</a></div>');
}
// Par défaut : l'entrée du même locataire, sinon la dernière avant cette date.
function pendant(e) {
  const l = recents(duBien('etats', e.bien).filter(x => x.id !== e.id && x.docs.length)), t = e.type === 'entree' ? 'sortie' : 'entree', meme = x => e.locataire && x.locataire.toLowerCase() === e.locataire.toLowerCase();
  return l.find(x => x.type === t && meme(x)) || l.find(x => x.type === t && x.date <= e.date) || l[0];
}
export function vueEtat(i) {
  const e = trouve('etats', i); if (!e) return null;
  const autres = recents(duBien('etats', e.bien).filter(x => x.id !== i && x.docs.length));
  return entete(nom(e), '#/etats', `<a class="mini" href="#/e/${i}/modifier">Modifier</a>`) + `<p class="sous"><a href="#/b/${e.bien}">${esc(trouve('biens', e.bien).nom)}</a>${e.locataire ? ` · ${esc(e.locataire)}` : ''}</p>
  <div class="colonnes"><div>${documents(e, 'etats', 'Documents')}${!e.docs.length ? '<p class="sous">Le PDF de l\'agence, ou des photos des pages.</p>'
    : autres.length ? `<h2>Comparer</h2><section class="bloc">${choix('Avec', 'avec', autres.map(x => [x.id, `${nom(x)}${x.locataire ? `, ${x.locataire}` : ''}`]), pendant(e)?.id, 'id="avec"')}<button class="bouton plein" data-act="comparer" data-id="${i}">Ouvrir côte à côte</button></section>`
    : '<p class="sous">Pour comparer, ajouter un autre état des lieux de ce bien avec son document.</p>'}</div>
  <div><div id="constats">${constats(e)}</div>${e.notes ? `<h2>Notes</h2><p class="bloc texte">${esc(e.notes)}</p>` : ''}</div></div>`;
}
export const constats = e => `<h2>Différences relevées${retenues(e) ? `<span>${euros(retenues(e))} retenus</span>` : ''}</h2>${e.constats.length ? `<div class="bloc serre">${e.constats.map(c => `<div class="ligne"><span class="corps"><b>${esc(c.lieu || 'Général')}</b><small>${esc(c.texte)}</small></span>${c.retenue ? `<span class="montant">${euros(c.retenue)}</span>` : ''}<button class="mini croix" data-act="retire-constat" data-id="${e.id}" data-c="${c.id}" aria-label="Supprimer cette différence">×</button></div>`).join('')}</div>` : ''}
  <form data-form="constat" data-id="${e.id}" class="bloc">${champ('Pièce ou élément', 'lieu', '', 'maxlength="200" placeholder="Séjour, parquet"')}${champ('Ce qui a changé', 'texte', '', 'required maxlength="1000" placeholder="Rayures près de la fenêtre"')}${chiffre('Retenue sur le dépôt de garantie (€)', 'retenue')}<p class="erreur" role="alert"></p><button class="bouton">Noter cette différence</button></form>`;
const redessine = e => { document.getElementById('constats').innerHTML = constats(e); };
export function ajouteConstat(f, { id }) {
  const { t, n } = lecteur(f), e = trouve('etats', id); if (!t('texte')) throw new Error('Indiquer ce qui a changé.');
  e.constats.push({ id: nouvelId(), lieu: t('lieu'), texte: t('texte'), retenue: n('retenue', 'Retenue') }); enregistre(e); redessine(e); return null;
}
export function retireConstat(i, c) { const e = trouve('etats', i); if (!confirm('Supprimer cette différence ?')) return; e.constats = e.constats.filter(x => x.id !== c); enregistre(e); redessine(e); }

// Comparaison : le plus ancien d'abord, les différences se notent sur le plus récent.
const paire = (i, j) => { const l = [trouve('etats', i), trouve('etats', j)]; return l[0] && l[1] && l[0] !== l[1] && l[0].bien === l[1].bien ? recents(l).reverse() : null; };
export function vueComparer(i, j) {
  const l = paire(i, j); if (!l) return null;
  return entete('Comparer', `#/e/${i}`) + `<div class="paire">${l.map((e, n) => `<section><header><span><b>${nom(e)}</b>${e.locataire ? `<small>${esc(e.locataire)}</small>` : ''}</span><button data-act="zoom" data-n="${n}" data-k="0.667" aria-label="Réduire ${nom(e)}">−</button><button data-act="zoom" data-n="${n}" data-k="1.5" aria-label="Agrandir ${nom(e)}">+</button></header><div class="cadre" tabindex="0" aria-label="Documents : ${nom(e)}"></div></section>`).join('')}</div>
  <div id="constats">${constats(l[1])}</div><p class="sous">Les différences sont gardées avec « ${nom(l[1])} ».</p>`;
}
let vues = [];
export function ferme() { vues.forEach(v => v.ferme()); vues = []; }
export async function monte(i, j) { const l = paire(i, j), c = [...document.querySelectorAll('.cadre')], v = await Promise.all(l.map((e, n) => affiche(c[n], e.docs))); if (c[0].isConnected) vues = v; else v.forEach(x => x.ferme()); }
export const zoome = (n, k) => vues[n]?.zoome(k);

export function formEtat(i, q) {
  const e = trouve('etats', i); if (!e && i !== 'nouveau') return null;
  if (!base.biens.length) return entete('Nouvel état des lieux', '#/etats') + sansBien('un état des lieux');
  const x = e || { type: 'entree', date: aujourdhui(), bien: trouve('biens', q.get('b'))?.id || bienChoisi() };
  return entete(e ? 'Modifier' : 'Nouvel état des lieux', e ? `#/e/${i}` : '#/etats') + `<form data-form="etat" data-id="${e?.id || ''}">${puces('Type', 'type', paires(TYPES_ETAT), x.type)}${champBien(x.bien)}${jour('Date', 'date', x.date, 'required')}${champ('Locataire', 'locataire', x.locataire, 'maxlength="200"')}${zone('Notes', 'notes', x.notes)}${finForm}
  ${e ? supprimer('etats', i, 'Supprimer cet état des lieux') : '<p class="sous">Le document de l\'agence s\'ajoute juste après l\'enregistrement.</p>'}`;
}
export function enregistreEtat(f, { id }) {
  const { t } = lecteur(f), av = trouve('etats', id); if (!t('date')) throw new Error('Indiquer la date.'); if (!trouve('biens', t('bien'))) throw new Error('Choisir un bien.');
  const e = { id: id || nouvelId(), docs: av?.docs || [], constats: av?.constats || [] }; for (const k of ['bien', 'type', 'date', 'locataire', 'notes']) e[k] = t(k);
  pose('etats', e); return `#/e/${e.id}`;
}
