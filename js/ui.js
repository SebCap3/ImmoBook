import { base, choixListe, trouve } from './donnees.js';
import { nombre } from './calculs.js';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const TRACES = {
  accueil: '<path d="M3 11.500 12 4l9 7.500M5.500 9.500V20h13V9.500M10 20v-6h4v6"/>',
  biens: '<path d="M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3"/>',
  depenses: '<path d="M17.500 6.500a7 7 0 1 0 0 11M4 10.500h9.500M4 13.500h9.500"/>',
  travaux: '<path d="M14.500 6.500a4.500 4.500 0 0 1 5.700-1.200L17 8.500l.5 2 2 .5 1.700-3.200a4.500 4.500 0 0 1-6.200 5L8 20a2.100 2.100 0 0 1-3-3l7.300-7a4.500 4.500 0 0 1 2.200-3.500z"/>',
  etats: '<path d="M9 4.500H6V21h12V4.500h-3M9 3h6v3.500H9zM9 13.500l2.200 2.200L15.500 11"/>',
  echeances: '<path d="M5 5.500h14V20H5zM5 10h14M9 3v4M15 3v4M12 13v2.500l1.800 1"/>', repete: '<path d="M5 11a7 7 0 0 1 12.500-3.500L19 9M19 4.500V9h-4.500M19 13a7 7 0 0 1-12.500 3.500L5 15M5 19.500V15h4.500"/>', suite: '<path d="m10 5 7 7-7 7"/>',
  reglages: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4"/>',
  retour: '<path d="m14 5-7 7 7 7"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  photo: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6"/>', pdf: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
};
export const icone = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${TRACES[n]}</svg>`;
export const entete = (titre, retour, droite = '') => `<header class="tete">${retour ? `<a class="rond" href="${esc(retour)}" aria-label="Retour">${icone('retour')}</a>` : ''}<h1>${esc(titre)}</h1>${droite}</header>`;
export const ajouter = (href, nom) => `<a class="rond ajout" href="${href}" aria-label="${nom}">${icone('plus')}</a>`;

// Plaque émaillée : le numéro de rue s'il existe, sinon un pictogramme.
export const numero = b => b.adresse.match(/^\s*(\d{1,4})(?:\s?(bis|ter|quater|[a-d])\b)?/i);
export const plaque = (b, grande = '') => { const n = numero(b); return `<span class="plaque ${grande}" aria-hidden="true">${n ? `${n[1]}${n[2] ? `<small>${esc(n[2].toLowerCase())}</small>` : ''}` : icone('biens')}</span>`; };

// Bien choisi : commun aux onglets Dépenses, Travaux et États.
let choisi = '';
export const bienChoisi = () => trouve('biens', choisi) ? choisi : '';
export const choisisBien = i => { choisi = i; };
export const nomBien = i => base.biens.length > 1 ? esc(trouve('biens', i)?.nom) : '';
export const filtreBiens = () => base.biens.length < 2 ? '' : `<div class="puces defile" role="group" aria-label="Bien">${[{ id: '', nom: 'Tous les biens' }, ...base.biens].map(b => `<button data-act="bien" data-id="${b.id}" aria-pressed="${b.id === bienChoisi()}">${esc(b.nom)}</button>`).join('')}</div>`;
export const champBien = val => base.biens.length === 1 ? `<input type="hidden" name="bien" value="${base.biens[0].id}">` : choix('Bien', 'bien', [['', 'Choisir…'], ...base.biens.map(b => [b.id, b.nom])], val, 'required');
export const sansBien = quoi => `<div class="vide"><p>Ajouter d'abord un bien pour y rattacher ${quoi}.</p><a class="bouton plein" href="#/b/nouveau">Ajouter un bien</a></div>`;

export const champ = (lib, nom, val = '', attrs = '') => `<label class="champ"><span>${lib}</span><input name="${nom}" value="${esc(val ?? '')}" autocomplete="off" ${attrs}></label>`;
export const chiffre = (lib, nom, val, attrs = '') => champ(lib, nom, val == null ? '' : String(val).replace('.', ','), 'inputmode="decimal" ' + attrs);
export const jour = (lib, nom, val, attrs = '') => champ(lib, nom, val, 'type="date" ' + attrs);
export const zone = (lib, nom, val = '') => `<label class="champ"><span>${lib}</span><textarea name="${nom}" rows="3" maxlength="4000">${esc(val)}</textarea></label>`;
export const options = (l, val) => l.map(([v, t]) => `<option value="${esc(v)}" ${v === (val || '') ? 'selected' : ''}>${esc(t)}</option>`).join('');
export const choix = (lib, nom, l, val, attrs = '') => `<label class="champ"><span>${lib}</span><select name="${nom}" ${attrs}>${options(l, val)}</select></label>`;
export const puces = (lib, nom, l, val, type = 'radio') => `<fieldset class="champ ch-${nom}"><legend>${lib}</legend><div class="puces">${
  l.map(([v, t]) => `<label><input type="${type}" name="${nom}" value="${esc(v)}" ${(type === 'radio' ? v === val : val.includes(v)) ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div></fieldset>`;
export const paires = o => Array.isArray(o) ? o.map(x => [x, x]) : Object.entries(o);
// Liste que l'on peut compléter soi-même. Une valeur retirée de la liste reste proposée si la fiche l'utilise.
export const liste = (lib, nom, k, val) => {
  const c = choixListe(k); if (val && !c.includes(val)) c.push(val);
  return `<div class="liste-${k}">${puces(lib, nom, paires(c), val)}${champ('Autre (sera ajouté à la liste)', nom + 'Autre', '', 'maxlength="60"')}</div>`;
};
export const finForm = '<p class="erreur" role="alert"></p><button class="bouton plein">Enregistrer</button></form>';
export const supprimer = (table, id, texte) => `<button class="bouton danger" data-act="supprime" data-t="${table}" data-id="${id}">${texte}</button>`;

// Lecture d'un formulaire
export const lecteur = f => {
  const t = k => String(f.get(k) || '').trim();
  return { t, n: (k, lib) => { if (t(k) && nombre(t(k)) === null) throw new Error(`${lib} : nombre attendu.`); return nombre(t(k)); } };
};

export const versListe = (href, ico, titre, sous) => `<a class="carte vers" href="${href}">${icone(ico)}<span class="corps"><b>${titre}</b><small>${sous}</small></span>${icone('suite')}</a>`;
export const estLoue = b => b.usage.startsWith('Location');

// Photos et PDF d'une fiche.
export const documents = (objet, table, titre = 'Photos et documents') => `<h2>${titre}</h2><div class="docs">${
  objet.docs.map(d => `<button class="doc" data-act="voir-doc" data-doc="${d.id}" data-t="${table}" data-id="${objet.id}" aria-label="Ouvrir ${esc(d.nom)}">${d.type === 'application/pdf' ? `${icone('pdf')}<span>${esc(d.nom)}</span>` : `<img data-img="${d.id}" alt="">`}</button>`).join('')
}<label class="doc nouveau">${icone('photo')}<span>Ajouter</span><input type="file" class="ajout-doc" data-t="${table}" data-id="${objet.id}" accept="image/*,application/pdf" multiple></label></div>`;

export function toast(t) {
  const e = document.getElementById('toast');
  e.textContent = t; e.classList.add('vu');
  clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('vu'), 2800);
}
