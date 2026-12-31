import { charge, illisible, enregistre, retireChoix, supprime, trouve, genere, usages } from './donnees.js';
import { icone, esc, toast, choisisBien } from './ui.js';
import * as Doc from './documents.js';
import { vueAccueil } from './vues/accueil.js';
import * as B from './vues/biens.js';
import * as D from './vues/depenses.js';
import * as T from './vues/travaux.js';
import * as E from './vues/etats.js';
import * as P from './vues/repetees.js';
import * as X from './vues/echeances.js';
import * as S from './vues/suivi.js';
import * as C from './vues/carnet.js';
import * as K from './vues/documents.js';
import * as F from './vues/declaration.js';
import * as R from './vues/reglages.js';

const app = document.getElementById('app'), onglets = document.getElementById('onglets');
const ONGLETS = [['accueil', 'Accueil'], ['biens', 'Biens'], ['depenses', 'Dépenses'], ['travaux', 'Travaux'], ['documents', 'Documents']];
const PARENT = { b: 'biens', d: 'depenses', t: 'travaux', e: 'documents', etats: 'documents', docs: 'documents', doc: 'documents', r: 'depenses', repetees: 'depenses', c: 'travaux', carnet: 'travaux', x: 'accueil', echeances: 'accueil', suivi: 'accueil', declaration: 'depenses', reglages: 'accueil' };
const FICHES = { b: [B.vueBien, B.formBien], d: [D.vueDepense, D.formDepense], t: [T.vueTravail, T.formTravail], e: [E.vueEtat, E.formEtat], r: [P.vueRepetee, P.formRepetee], x: [X.vueEcheance, X.formEcheance], c: [C.vueContact, C.formContact] };
const VUES = { accueil: vueAccueil, biens: B.vueBiens, depenses: D.vueDepenses, travaux: T.vueTravaux, etats: E.vueEtats, reglages: R.vueReglages, repetees: P.vueRepetees, echeances: X.vueEcheances, suivi: S.vueSuivi, carnet: C.vueCarnet, declaration: F.vueDeclaration, documents: K.vueDocuments };
const defilements = {};
let courant = '';

function affiche() {
  const [chemin, query] = (location.hash.slice(2) || 'accueil').split('?'), [a, i, m, n] = chemin.split('/'), q = new URLSearchParams(query);
  let h, form = false;
  if (Object.hasOwn(FICHES, a)) {
    if (a === 'e' && m === 'comparer') { form = true; h = E.vueComparer(i, n); }
    else { form = i === 'nouveau' || m === 'modifier'; h = FICHES[a][form ? 1 : 0](i, q); }
  } else if (a === 'docs') { form = m === 'nouveau'; h = K[form ? 'formAjout' : 'vueType'](decodeURIComponent(i || ''), q); }
  else if (a === 'doc') { form = true; h = K.formDoc(i, m, n); }
  else if (Object.hasOwn(VUES, a)) h = VUES[a]();
  if (!h) { location.replace('#/accueil'); return; }
  if (courant) defilements[courant] = window.scrollY;
  const meme = courant === location.hash; courant = location.hash;
  Doc.libere(); E.ferme(); app.innerHTML = h; app.className = m === 'comparer' ? 'large' : form ? 'saisie' : ''; if (m === 'comparer') E.monte(i, n); Doc.montre(app);
  // En saisie, les onglets disparaissent pour ne pas perdre le formulaire d'un geste.
  onglets.hidden = form;
  onglets.innerHTML = ONGLETS.map(([k, t]) => `<a href="#/${k}" ${k === (PARENT[a] || a) ? 'aria-current="page"' : ''}>${icone(k)}<span>${t}</span></a>`).join('');
  window.scrollTo(0, meme || !form ? defilements[courant] || 0 : 0);
}
const va = h => { if (location.hash === h) affiche(); else location.hash = h; };
// Après une saisie, le formulaire ne doit pas rester dans l'historique.
const remplace = h => { if (location.hash === h) affiche(); else location.replace(h); };
const menage = () => Doc.nettoie().catch(() => {});

const CONFIRME = {
  biens: ["Supprimer ce bien, avec ses dépenses, ses travaux, ses états des lieux et leurs photos ?", '#/biens'], depenses: ['Supprimer ce mouvement ?', '#/depenses'],
  travaux: ['Supprimer ces travaux ? Les dépenses rattachées sont conservées.', '#/travaux'], etats: ['Supprimer cet état des lieux et ses documents ?', '#/etats'], echeances: ['Supprimer cette échéance ?', '#/echeances'],
  recurrences: ['Arrêter cette dépense répétée ? Les mouvements déjà ajoutés sont conservés.', '#/repetees'], contacts: ['Supprimer cette adresse ?', '#/carnet'],
};
const actions = {
  bien: d => { choisisBien(d.id); affiche(); },
  'vers-bien': d => { choisisBien(d.id); va('#/' + d.o); },
  statut: d => { T.changeStatut(d.id, d.s); affiche(); },
  regle: d => { const x = trouve('depenses', d.id); x.payee = true; enregistre(x); toast(x.sens === 'recette' ? 'Recette reçue' : 'Dépense payée'); affiche(); },
  supprime: d => { if (d.t === 'contacts' && Object.values(usages(d.id)).some(l => l.length)) { alert('Cette adresse est utilisée par des dépenses ou des travaux : elle ne peut pas être supprimée.'); return; } const [q, h] = CONFIRME[d.t]; if (confirm(q)) { supprime(d.t, d.id); menage(); remplace(h); } },
  'echeance-faite': d => { const e = X.faite(d.id); toast(e.tous ? 'Échéance reportée' : 'Échéance faite'); affiche(); },
  comparer: d => va(`#/e/${d.id}/comparer/${document.getElementById('avec').value}`),
  zoom: d => E.zoome(+d.n, +d.k),
  'retire-constat': d => E.retireConstat(d.id, d.c),
  'retire-outil': d => { T.retireOutil(d.id, d.o); affiche(); },
  'ajoute-article': (d, b) => { const z = b.closest('.articles').querySelector('.rangs'); z.insertAdjacentHTML('beforeend', D.rangArticle()); z.lastElementChild.querySelector('input').focus(); },
  'retire-article': (d, b) => { const f = b.closest('form'); b.closest('.article').remove(); D.calculeArticles(f); },
  'retire-choix': d => { retireChoix(d.k, d.n); affiche(); },
  declare: d => { F.trie(d.ids.split(','), d.v); affiche(); },
  'csv-declaration': () => Doc.partage(F.fichier()).catch(() => toast("L'export a échoué.")),
  csv: () => Doc.partage(D.fichierCsv()).catch(() => toast("L'export a échoué.")),
  exporte: async (d, b) => {
    const t = b.textContent; b.disabled = true; b.textContent = 'Préparation…';
    try { const suite = await R.exporte(!!d.photos); if (suite) { b.textContent = suite; b.disabled = false; } else affiche(); }
    catch { b.textContent = t; b.disabled = false; toast("L'export a échoué."); }
  },
  'voir-doc': d => ouvreDoc(d),
};

async function ouvreDoc(d) {
  const o = trouve(d.t, d.id), info = o?.docs.find(x => x.id === d.doc), doc = await Doc.lis(d.doc).catch(() => null); if (!info) return;
  const v = document.createElement('dialog'), pdf = info.type === 'application/pdf', b = doc && new Blob([doc.donnees], { type: doc.type }), url = b && !pdf ? URL.createObjectURL(b) : '';
  v.className = 'visionneuse';
  v.innerHTML = `<div class="image">${!doc ? "<p>Ce document n'est pas sur cet appareil. Importer une sauvegarde complète pour le retrouver.</p>" : pdf ? '' : `<img src="${url}" alt="${esc(info.nom)}">`}</div><div class="pied"><button data-v="ferme">Fermer</button>${doc ? '<button data-v="partage">Partager</button>' : ''}${pdf && doc ? '<button data-v="moins" aria-label="Réduire">−</button><button data-v="plus" aria-label="Agrandir">+</button>' : ''}<button data-v="supprime" class="alerte">Supprimer</button></div>`;
  let lecteur;
  v.onclick = async e => {
    const x = e.target.closest('[data-v]')?.dataset.v;
    if (x === 'ferme') v.close(); if (x === 'plus') lecteur?.zoome(1.5); if (x === 'moins') lecteur?.zoome(1 / 1.5);
    if (x === 'partage') Doc.partage(new File([b], pdf ? info.nom : info.nom.replace(/\//g, '-') + '.jpg', { type: doc.type })).catch(() => {});
    if (x === 'supprime' && confirm('Supprimer ce document ?')) { o.docs = o.docs.filter(y => y.id !== d.doc); enregistre(o); menage(); v.close(); affiche(); }
  };
  v.onclose = () => { lecteur?.ferme(); if (url) URL.revokeObjectURL(url); v.remove(); };
  document.body.append(v); v.showModal();
  if (pdf && doc) { const c = v.querySelector('.image'); c.className = 'cadre'; lecteur = await Doc.affiche(c, [info]); }
}
async function ajouteDocs(entree) {
  const fichiers = [...entree.files], o = trouve(entree.dataset.t, entree.dataset.id), ici = location.hash; if (!o) return;
  entree.disabled = true; const lib = entree.previousElementSibling; let n = 0;
  for (const f of fichiers) { lib.textContent = `${++n} sur ${fichiers.length}`; try { await Doc.ajoute(f, o); } catch (e) { alert(e.message); } }
  if (location.hash === ici) affiche();
}

document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) actions[b.dataset.act]?.(b.dataset, b); });
const FORMS = { bien: B.enregistreBien, depense: D.enregistreDepense, travail: T.enregistreTravail, etat: E.enregistreEtat, constat: E.ajouteConstat, repetee: P.enregistreRepetee, echeance: X.enregistreEcheance, outil: T.ajouteOutil, contact: C.enregistreContact, 'ajout-doc': K.enregistreAjout, doc: K.enregistreDoc };
app.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target;
  if (f.dataset.occupe) return; f.dataset.occupe = '1'; const ici = location.hash;
  try { const h = await FORMS[f.dataset.form](new FormData(f), f.dataset, f); if (h && location.hash === ici) remplace(h); }
  catch (err) { const x = f.querySelector('.erreur'); if (x) x.textContent = err.message; else throw err; }
  finally { delete f.dataset.occupe; }
});
app.addEventListener('input', e => { const f = e.target.form; if (f?.dataset.form !== 'depense') return; if (e.target.name === 'montant') delete e.target.dataset.auto; if (/^(montant|art)/.test(e.target.name)) D.calculeArticles(f); });
const devoile = s => { const z = s.closest('.champ').nextElementSibling; z.hidden = s.value !== '+'; if (!z.hidden) z.querySelector('input').focus(); };
app.addEventListener('change', async e => {
  const c = e.target, f = c.form;
  if ('plus' in c.dataset) devoile(c);
  if (c.name === 'theme') window.theme.change(c.value);
  else if (c.dataset.filtre) { D.filtre[c.dataset.filtre] = c.value; affiche(); }
  else if (c.dataset.filtreT) { T.filtre[c.dataset.filtreT] = c.value; affiche(); }
  else if ('suivi' in c.dataset) { S.filtre.an = c.value; affiche(); }
  else if ('declaration' in c.dataset) { F.filtre.an = c.value; affiche(); }
  else if (c.matches('.ajout-doc') && c.files.length) ajouteDocs(c);
  else if (c.matches('.import') && c.files[0]) { await R.importe(c.files[0], c.dataset.mode); genere(); affiche(); }
  else if (f?.dataset.form === 'ajout-doc' && c.name === 'bien') f.cible.innerHTML = K.optionsCible(c.value);
  else if (f?.dataset.form === 'depense' && c.name === 'bien') { f.travail.innerHTML = D.optionsTravaux(c.value); devoile(f.travail); }
});

charge(); genere();
if (illisible) alert('Les données enregistrées sont illisibles. Une copie est conservée ; importer la dernière sauvegarde depuis les réglages.');
addEventListener('hashchange', affiche);
// L'application reste souvent ouverte plusieurs jours en arrière-plan : on ajoute les mouvements échus au retour.
document.addEventListener('visibilitychange', () => { if (!document.hidden && genere() && !onglets.hidden) affiche(); });
affiche(); menage();
navigator.storage?.persist?.();
navigator.serviceWorker?.register('sw.js');
