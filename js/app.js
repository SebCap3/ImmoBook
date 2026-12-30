import { charge, illisible, enregistre, retireChoix, supprime, trouve } from './donnees.js';
import { icone, esc, toast, choisisBien } from './ui.js';
import * as Doc from './documents.js';
import { vueAccueil } from './vues/accueil.js';
import * as B from './vues/biens.js';
import * as D from './vues/depenses.js';
import * as T from './vues/travaux.js';
import * as E from './vues/etats.js';
import * as R from './vues/reglages.js';

const app = document.getElementById('app'), onglets = document.getElementById('onglets');
const ONGLETS = [['accueil', 'Accueil'], ['biens', 'Biens'], ['depenses', 'Dépenses'], ['travaux', 'Travaux'], ['etats', 'États']];
const PARENT = { b: 'biens', d: 'depenses', t: 'travaux', e: 'etats', reglages: 'accueil' };
const FICHES = { b: [B.vueBien, B.formBien], d: [D.vueDepense, D.formDepense], t: [T.vueTravail, T.formTravail], e: [E.vueEtat, E.formEtat] };
const VUES = { accueil: vueAccueil, biens: B.vueBiens, depenses: D.vueDepenses, travaux: T.vueTravaux, etats: E.vueEtats, reglages: R.vueReglages };
const defilements = {};
let courant = '';

function affiche() {
  const [chemin, query] = (location.hash.slice(2) || 'accueil').split('?'), [a, i, m, n] = chemin.split('/'), q = new URLSearchParams(query);
  let h, form = false;
  if (Object.hasOwn(FICHES, a)) {
    if (a === 'e' && m === 'p') { form = true; h = E.vuePiece(i, n); }
    else { form = i === 'nouveau' || m === 'modifier'; h = FICHES[a][form ? 1 : 0](i, q); }
  } else if (Object.hasOwn(VUES, a)) h = VUES[a]();
  if (!h) { location.replace('#/accueil'); return; }
  if (courant) defilements[courant] = window.scrollY;
  const meme = courant === location.hash; courant = location.hash;
  Doc.libere(); app.innerHTML = h; app.className = form ? 'saisie' : ''; Doc.montre(app);
  // En saisie, les onglets disparaissent pour ne pas perdre le formulaire d'un geste.
  onglets.hidden = form;
  onglets.innerHTML = ONGLETS.map(([k, t]) => `<a href="#/${k}" ${k === (PARENT[a] || a) ? 'aria-current="page"' : ''}>${icone(k)}<span>${t}</span></a>`).join('');
  window.scrollTo(0, meme || !form ? defilements[courant] || 0 : 0);
}
const va = h => { if (location.hash === h) affiche(); else location.hash = h; };
// Après une saisie, le formulaire ne doit pas rester dans l'historique.
const remplace = h => { if (location.hash === h) affiche(); else location.replace(h); };
const menage = () => Doc.nettoie().catch(() => {});
const cible = d => { const o = trouve(d.t, d.id); return [o, d.p ? o?.pieces.find(p => p.id === d.p) : o]; };

const CONFIRME = {
  biens: ["Supprimer ce bien, avec ses dépenses, ses travaux, ses états des lieux et leurs photos ?", '#/biens'], depenses: ['Supprimer ce mouvement ?', '#/depenses'],
  travaux: ['Supprimer ces travaux ? Les dépenses rattachées sont conservées.', '#/travaux'], etats: ['Supprimer cet état des lieux et ses photos ?', '#/etats'],
};
const actions = {
  bien: d => { choisisBien(d.id); affiche(); },
  'vers-bien': d => { choisisBien(d.id); va('#/' + d.o); },
  statut: d => { T.changeStatut(d.id, d.s); affiche(); },
  regle: d => { const x = trouve('depenses', d.id); x.payee = true; enregistre(x); toast(x.sens === 'recette' ? 'Recette reçue' : 'Dépense payée'); affiche(); },
  supprime: d => { const [q, h] = CONFIRME[d.t]; if (confirm(q)) { supprime(d.t, d.id); menage(); remplace(h); } },
  'tout-bon': (d, b) => { const p = b.closest('.piece').dataset; E.toutBon(p.e, p.p); affiche(); },
  'supprime-piece': (d, b) => { const p = b.closest('.piece').dataset; if (E.retirePiece(p.e, p.p)) { menage(); remplace(`#/e/${p.e}`); } },
  'retire-choix': d => { retireChoix(d.k, d.n); affiche(); },
  csv: () => Doc.partage(D.fichierCsv()).catch(() => toast("L'export a échoué.")),
  exporte: async (d, b) => {
    const t = b.textContent; b.disabled = true; b.textContent = 'Préparation…';
    try { const suite = await R.exporte(!!d.photos); if (suite) { b.textContent = suite; b.disabled = false; } else affiche(); }
    catch { b.textContent = t; b.disabled = false; toast("L'export a échoué."); }
  },
  'voir-doc': d => ouvreDoc(d),
};

async function ouvreDoc(d) {
  const [o, c] = cible(d), info = c?.docs.find(x => x.id === d.doc), doc = await Doc.lis(d.doc).catch(() => null); if (!info) return;
  const v = document.createElement('dialog'), pdf = info.type === 'application/pdf', b = doc && new Blob([doc.donnees], { type: doc.type }), url = b && !pdf ? URL.createObjectURL(b) : '';
  v.className = 'visionneuse';
  v.innerHTML = `<div class="image">${!doc ? "<p>Ce document n'est pas sur cet appareil. Importer une sauvegarde complète pour le retrouver.</p>" : pdf ? `${icone('pdf')}<p>${esc(info.nom)}</p>` : `<img src="${url}" alt="${esc(info.nom)}">`}</div><div class="pied"><button data-v="ferme">Fermer</button>${doc ? '<button data-v="partage">Partager</button>' : ''}${d.fixe ? '' : '<button data-v="supprime" class="alerte">Supprimer</button>'}</div>`;
  v.onclick = async e => {
    const x = e.target.closest('[data-v]')?.dataset.v;
    if (x === 'ferme') v.close();
    if (x === 'partage') Doc.partage(new File([b], pdf ? info.nom : info.nom.replace(/\//g, '-') + '.jpg', { type: doc.type })).catch(() => {});
    if (x === 'supprime' && confirm('Supprimer ce document ?')) { c.docs = c.docs.filter(y => y.id !== d.doc); enregistre(o); menage(); v.close(); affiche(); }
  };
  v.onclose = () => { if (url) URL.revokeObjectURL(url); v.remove(); };
  document.body.append(v); v.showModal();
}
async function ajouteDocs(entree) {
  const fichiers = [...entree.files], [o, c] = cible(entree.dataset), ici = location.hash; if (!c) return;
  entree.disabled = true; const lib = entree.previousElementSibling; let n = 0;
  for (const f of fichiers) { lib.textContent = `${++n} sur ${fichiers.length}`; try { await Doc.ajoute(f, o, c); } catch (e) { alert(e.message); } }
  if (location.hash === ici) affiche();
}

document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) actions[b.dataset.act]?.(b.dataset, b); });
const FORMS = { bien: B.enregistreBien, depense: D.enregistreDepense, travail: T.enregistreTravail, etat: E.enregistreEtat, piece: E.ajoutePiece, element: E.ajouteElement };
app.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target;
  try { remplace(FORMS[f.dataset.form](new FormData(f), f.dataset)); }
  catch (err) { const x = f.querySelector('.erreur'); if (x) x.textContent = err.message; else throw err; }
});
app.addEventListener('input', e => { if (e.target.matches('.remarque')) { const p = e.target.closest('.piece').dataset; E.note(p.e, p.p, +e.target.dataset.k, { note: e.target.value }); } });
app.addEventListener('change', async e => {
  const c = e.target, f = c.form;
  if (c.matches('.notes input')) { const p = c.closest('.piece').dataset; E.note(p.e, p.p, +c.dataset.k, { etat: c.value }); }
  else if (c.name === 'theme') window.theme.change(c.value);
  else if (c.dataset.filtre) { D.filtre[c.dataset.filtre] = c.value; affiche(); }
  else if (c.matches('.ajout-doc') && c.files.length) ajouteDocs(c);
  else if (c.matches('.import') && c.files[0]) { await R.importe(c.files[0], c.dataset.mode); affiche(); }
  else if (f?.dataset.form === 'depense' && c.name === 'bien') f.travail.innerHTML = D.optionsTravaux(c.value);
  else if (f?.dataset.form === 'etat' && !f.dataset.id) {
    if (c.name === 'ref') app.querySelector('.depart').hidden = !!c.value;
    if (c.name === 'bien' || c.name === 'type') {
      const date = f.date.value, loc = f.locataire.value;
      app.innerHTML = E.formEtat('nouveau', new URLSearchParams({ b: f.bien.value, type: f.type.value }));
      const g = app.querySelector('form'); g.date.value = date; if (loc) g.locataire.value = loc;
    }
  }
});

charge();
if (illisible) alert('Les données enregistrées sont illisibles. Une copie est conservée ; importer la dernière sauvegarde depuis les réglages.');
addEventListener('hashchange', affiche);
affiche(); menage();
navigator.storage?.persist?.();
navigator.serviceWorker?.register('sw.js');
