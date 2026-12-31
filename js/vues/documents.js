// Onglet Documents : tous les fichiers joints aux fiches, réunis par type.
import { base, trouve, duBien, catalogue, deplace, enregistre, choixListe } from '../donnees.js';
import { aujourdhui, dateCourte, estDate, euros } from '../calculs.js';
import { ajoute } from '../documents.js';
import { esc, entete, ajouter, icone, champ, jour, choix, choixPlus, options, finForm, lecteur, toast, filtreBiens, bienChoisi, champBien, nomBien, sansBien } from '../ui.js';
import { titreDepense } from './depenses.js';
import { titreRepetee } from './repetees.js';
import { vueEtats } from './etats.js';

const EDL = 'États des lieux';
const ICONES = { [EDL]: 'etats', Factures: 'facture', Devis: 'devis', 'Baux et contrats': 'contrat', Diagnostics: 'diagnostic', Assurances: 'assurance', 'Actes et notaire': 'acte', 'Copropriété': 'biens', Photos: 'photo' };
const visibles = () => { const b = bienChoisi(); return catalogue().filter(x => !b || x.bien === b); };
const lien = cat => `#/docs/${encodeURIComponent(cat)}`;
const pluriel = n => n ? `${n} document${n > 1 ? 's' : ''}` : 'Aucun document';
export function vueDocuments() {
  if (!base.biens.length) return entete('Documents') + sansBien('des documents');
  const l = visibles(), types = [...new Set([...choixListe('doc'), ...catalogue().map(x => x.cat)])];
  return entete('Documents', '', ajouter(`${lien('Autres')}/nouveau`, 'Ajouter un document')) + filtreBiens() + `<div class="tuiles">${types.map(t => { const n = l.filter(x => x.cat === t).length, e = t === EDL;
    return `<div class="tuile"><a href="${e ? '#/etats' : lien(t)}">${icone(ICONES[t] || 'documents')}<span><b>${esc(t)}</b><small>${pluriel(n)}</small></span></a><a class="plusdoc" href="${e ? '#/e/nouveau' : `${lien(t)}/nouveau`}" aria-label="Ajouter : ${esc(t)}">${icone('plus')}</a></div>`; }).join('')}</div>`;
}

const FICHES = { biens: ['b', o => o.nom], depenses: ['d', titreDepense], travaux: ['t', o => o.titre], etats: ['e', o => `État des lieux, ${dateCourte(o.date)}`], recurrences: ['r', titreRepetee], echeances: ['x', o => o.titre || o.type], contacts: ['c', o => o.nom] };
const nomFiche = x => FICHES[x.table][1](x.o);
// Date du document, sinon celle de la fiche, sinon celle de l'ajout (contenue dans l'identifiant).
function dateDoc({ d, table, o }) { if (d.date) return d.date; if (['depenses', 'etats'].includes(table)) return o.date; const t = parseInt(d.id.split('-')[0], 36), j = t > 1.5e12 && t < 4e12 ? aujourdhui(new Date(t)) : ''; return estDate(j) ? j : ''; }
const titre = x => /^Photo \d/.test(x.d.nom) ? (x.table === 'biens' ? x.d.nom : nomFiche(x)) : x.d.nom;
const ligne = x => `<div class="ligne"><button class="ouvre" data-act="voir-doc" data-doc="${x.d.id}" data-t="${x.table}" data-id="${x.o.id}"><span class="vignette">${x.d.type === 'application/pdf' ? icone('pdf') : `<img data-img="${x.d.id}" alt="">`}</span><span class="corps"><b>${esc(titre(x))}</b><small>${[dateCourte(dateDoc(x)), nomBien(x.bien), x.table === 'biens' || titre(x) === nomFiche(x) ? '' : esc(nomFiche(x)), x.table === 'depenses' ? euros(x.o.montant) : ''].filter(Boolean).join(' · ')}</small></span></button><a class="mini" href="#/doc/${x.table}/${x.o.id}/${x.d.id}" aria-label="Modifier ${esc(titre(x))}">Modifier</a></div>`;
export function vueType(cat) {
  if (!cat) return null; if (!base.biens.length) return entete(cat, '#/documents') + sansBien('des documents');
  const l = visibles().filter(x => x.cat === cat).sort((a, b) => dateDoc(b).localeCompare(dateDoc(a))), ans = [...new Set(l.map(x => dateDoc(x).slice(0, 4)))];
  if (cat === EDL) return vueEtats();
  return entete(cat, '#/documents', ajouter(`${lien(cat)}/nouveau`, 'Ajouter un document')) + filtreBiens() + (l.length ? ans.map(a => `<h2>${a || 'Sans date'}</h2><div class="bloc serre">${l.filter(x => dateDoc(x).startsWith(a) && (a || !dateDoc(x))).map(ligne).join('')}</div>`).join('')
    : `<div class="vide"><p>Aucun document de ce type${bienChoisi() ? ' pour ce bien' : ''}.</p><a class="bouton plein" href="${lien(cat)}/nouveau">Ajouter un document</a></div>`);
}

// Fiche à laquelle joindre le document : le bien lui-même, une dépense ou des travaux.
export function optionsCible(b, val) {
  if (!b) return options([['', 'Le bien seulement']], ''); const g = (nom, l) => l.length ? `<optgroup label="${nom}">${options(l, val)}</optgroup>` : '';
  return options([[`biens:${b}`, 'Le bien seulement']], val) + g('Dépenses et recettes', duBien('depenses', b).sort((x, y) => y.date.localeCompare(x.date)).map(d => [`depenses:${d.id}`, `${titreDepense(d)}, ${euros(d.montant)}, ${dateCourte(d.date)}`])) + g('Travaux', duBien('travaux', b).map(t => [`travaux:${t.id}`, t.titre]));
}
const champType = val => { const l = choixListe('doc').filter(x => x !== EDL || val === EDL); if (val && !l.includes(val)) l.push(val); return choixPlus('Type de document', 'cat', l.map(x => [x, x]), val, 'Nouveau type…', champ('Nom du nouveau type', 'catAutre', '', 'maxlength="60"')); };
const champCible = (b, val) => `<label class="champ"><span>Rattacher à</span><select name="cible">${optionsCible(b, val)}</select></label>`;
const lisCible = v => { const [t, i] = v.split(':'), o = Object.hasOwn(FICHES, t) && trouve(t, i); if (!o) throw new Error('Choisir la fiche à laquelle rattacher le document.'); return o; };
// Un état des lieux a sa propre fiche (date, locataire, comparaison) : il ne se joint pas ailleurs.
const verifie = (cat, cible) => { if (cat === EDL && !cible.startsWith('etats:')) throw new Error('Pour un état des lieux, passer par la tuile États des lieux.'); return cat; };
export function formAjout(cat) {
  if (!base.biens.length) return entete('Nouveau document', '#/documents') + sansBien('un document');
  const b = base.biens.length === 1 ? base.biens[0].id : bienChoisi();
  return entete('Nouveau document', '#/documents') + `<form data-form="ajout-doc"><label class="champ"><span>Fichier PDF ou photos</span><input class="choisir" type="file" name="fichier" accept="image/*,application/pdf" multiple required></label>
  ${champType(cat || 'Autres')}${champ('Nom (facultatif)', 'nom', '', 'maxlength="200" placeholder="DPE, facture chaudière…"')}${jour('Date du document (facultatif)', 'date', '')}${champBien(b)}${champCible(b)}<p class="sous">Une facture rattachée à sa dépense sert de justificatif dans le récapitulatif à déclarer.</p>${finForm}`;
}
export async function enregistreAjout(f, _, form) {
  const { t, l } = lecteur(f), fichiers = f.getAll('fichier').filter(x => x.size); if (!fichiers.length) throw new Error('Choisir un fichier ou une photo.'); if (!trouve('biens', t('bien'))) throw new Error('Choisir un bien.');
  const o = lisCible(t('cible')), cat = verifie(l('cat', 'doc'), t('cible')), b = form.querySelector('button.plein'), lib = b.textContent; b.disabled = true;
  try { for (let i = 0; i < fichiers.length; i++) {
    b.textContent = `Ajout ${i + 1} sur ${fichiers.length}…`;
    try { await ajoute(fichiers[i], o, { cat, date: t('date'), nom: t('nom') && fichiers.length > 1 ? `${t('nom')} (${i + 1})` : t('nom') }); }
    catch (e) { throw new Error(i ? `${e.message} Les ${i} premiers fichiers ont été ajoutés.` : e.message); }
  } } finally { b.disabled = false; b.textContent = lib; }
  toast(fichiers.length > 1 ? 'Documents ajoutés' : 'Document ajouté'); return cat === EDL ? '#/etats' : lien(cat);
}
export function formDoc(table, i, di) {
  const x = catalogue().find(y => y.table === table && y.o.id === i && y.d.id === di); if (!x) return null; const val = `${table}:${i}`, dansListe = ['biens', 'depenses', 'travaux'].includes(table);
  return entete('Modifier le document', x.cat === EDL ? '#/etats' : lien(x.cat)) + `<form data-form="doc" data-t="${table}" data-id="${i}" data-doc="${di}">${champ('Nom', 'nom', x.d.nom, 'required maxlength="200"')}${champType(x.cat)}${jour('Date du document', 'date', x.d.date)}
  ${dansListe ? champCible(x.bien, val) : choix('Rattaché à', 'cible', [[val, nomFiche(x)]], val)}<p class="sous lien"><a href="#/${FICHES[table][0]}/${i}">Ouvrir la fiche : ${esc(nomFiche(x))}</a></p>${finForm}`;
}
export function enregistreDoc(f, { t: table, id, doc }) {
  const { t, l } = lecteur(f), o = trouve(table, id), d = o?.docs.find(x => x.id === doc); if (!d) throw new Error("Ce document n'existe plus."); if (!t('nom')) throw new Error('Indiquer un nom.');
  const vers = lisCible(t('cible')), cat = verifie(l('cat', 'doc'), t('cible')); Object.assign(d, { nom: t('nom'), date: t('date'), cat }); enregistre(o); deplace(d, o, vers);
  return cat === EDL ? '#/etats' : lien(cat);
}
