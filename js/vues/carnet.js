// Carnet d'adresses : magasins, artisans, entreprises et organismes, communs à tous les biens.
import { base, trouve, pose, nouvelId, usages, GENRES } from '../donnees.js';
import { bilan, euros } from '../calculs.js';
import { esc, entete, ajouter, champ, champsContact, zone, finForm, supprimer, documents, lecteur, adresse, lienTel } from '../ui.js';
import { ligneDepense } from './depenses.js';
import { ligneTravail } from './travaux.js';

const PLURIELS = { magasin: 'Magasins', artisan: 'Artisans et entreprises', organisme: 'Organismes' };
export function vueCarnet() {
  const tri = [...base.contacts].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')), sans = tri.filter(c => !adresse(c)).length;
  return entete("Carnet d'adresses", '#/travaux', ajouter('#/c/nouveau', 'Ajouter une adresse')) + (tri.length ? `${sans ? `<p class="sous">${sans} fiche${sans > 1 ? 's' : ''} sans adresse à compléter.</p>` : ''}<div class="colonnes">${Object.keys(GENRES).map(g => { const l = tri.filter(c => c.genre === g); return l.length ? `<section><h2>${PLURIELS[g]}</h2><div class="bloc serre">${l.map(c => { const d = bilan(usages(c.id).depenses).depense; return `<a class="ligne" href="#/c/${c.id}"><span class="corps"><b>${esc(c.nom)}</b><small class="${adresse(c) ? '' : 'alerte'}">${esc(adresse(c)) || 'Adresse manquante'}</small></span>${d ? `<span class="montant">${euros(d)}</span>` : ''}</a>`; }).join('')}</div></section>` : ''; }).join('')}</div>`
    : '<div class="vide"><p>Magasins, artisans, entreprises, syndic, banque… Une adresse saisie une fois se choisit ensuite dans chaque dépense.</p><a class="bouton plein" href="#/c/nouveau">Ajouter une adresse</a></div>');
}
export function vueContact(i) {
  const c = trouve('contacts', i); if (!c) return null;
  const u = usages(i), a = adresse(c), dt = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '', ops = u.depenses.sort((x, y) => y.date.localeCompare(x.date));
  return entete(c.nom, '#/carnet', `<a class="mini" href="#/c/${i}/modifier">Modifier</a>`) + `<div class="colonnes"><div><section class="bloc"><dl class="compte">${dt('Genre', GENRES[c.genre])}${dt('Adresse', a ? `<a href="https://maps.apple.com/?q=${encodeURIComponent(`${c.nom}, ${a}`)}">${esc(a)}</a>` : `<a href="#/c/${i}/modifier">À ajouter</a>`)}${dt('Téléphone', c.tel && lienTel(c.tel))}${dt('E-mail', c.mail && `<a href="mailto:${esc(encodeURI(c.mail))}">${esc(c.mail)}</a>`)}${dt('SIRET', esc(c.siret))}${dt('Total payé', euros(bilan(ops).depense))}</dl></section>
  ${c.notes ? `<p class="bloc texte">${esc(c.notes)}</p>` : ''}${documents(c, 'contacts', 'Documents')}</div><div>
  ${u.travaux.length ? `<h2>Travaux</h2><div class="bloc serre">${u.travaux.map(t => ligneTravail(t)).join('')}</div>` : ''}
  <h2>Mouvements<span>${ops.length}</span></h2>${ops.length ? `<div class="bloc serre">${ops.slice(0, 30).map(d => ligneDepense(d)).join('')}</div>` : '<p class="vide">Aucun pour le moment.</p>'}</div></div>`;
}
export function formContact(i) {
  const c = trouve('contacts', i); if (!c && i !== 'nouveau') return null; const x = c || { genre: 'magasin' };
  return entete(c ? 'Modifier' : 'Nouvelle adresse', c ? `#/c/${i}` : '#/carnet') + `<form data-form="contact" data-id="${c?.id || ''}">${champsContact(x)}${champ('E-mail', 'mail', x.mail, 'type="email" maxlength="200"')}${zone('Notes', 'notes', x.notes)}${finForm}${c ? supprimer('contacts', c.id, 'Supprimer') : ''}`;
}
export function enregistreContact(f, { id }) {
  const { t } = lecteur(f), c = { id: id || nouvelId(), docs: trouve('contacts', id)?.docs || [] }; if (!t('nom')) throw new Error('Indiquer un nom.');
  for (const k of ['nom', 'genre', 'adresse', 'cp', 'ville', 'tel', 'siret', 'mail', 'notes']) c[k] = t(k);
  pose('contacts', c); return `#/c/${c.id}`;
}
