import { base, NOMS_LISTES, marqueExport, remplace, fusionne, tousDocs } from '../donnees.js';
import { aujourdhui, dateCourte } from '../calculs.js';
import { sauvegarde, lisSauvegarde, poseDocs, partage, nettoie } from '../documents.js';
import { esc, entete, puces, toast } from '../ui.js';

const pluriel = (n, un, des) => `${n} ${n > 1 ? des : un}`;
const compte = b => `${pluriel(b.biens.length, 'bien', 'biens')}, ${pluriel(b.depenses.length, 'dépense', 'dépenses')}, ${b.travaux.length} travaux, ${pluriel(b.echeances.length, 'échéance', 'échéances')}, ${pluriel(b.contacts.length, 'adresse', 'adresses')}, ${pluriel(b.etats.length, 'état des lieux', 'états des lieux')}`;
export function vueReglages() {
  const perso = Object.entries(base.listes).filter(([, l]) => l.length), n = tousDocs().length;
  return entete('Réglages', '#/accueil') + `<section class="bloc"><h2>Apparence</h2>${puces('Mode', 'theme', [['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']], window.theme.lis())}<p class="sous">Auto suit le réglage de l'appareil.</p></section>
  <section class="bloc"><h2>Sauvegarde</h2><p>Les données restent sur cet appareil. Supprimer l'application de l'écran d'accueil les efface : garder une copie dans Fichiers ou iCloud Drive.</p>
  <p class="sous">${base.exporte ? `Dernière sauvegarde : ${dateCourte(aujourdhui(new Date(base.exporte)))}` : 'Aucune sauvegarde pour le moment'}<br>${compte(base)}, ${pluriel(n, 'photo ou document', 'photos et documents')}</p>
  <button class="bouton plein" data-act="exporte" data-photos="1">Exporter une sauvegarde complète</button>${n ? '<button class="bouton" data-act="exporte">Exporter sans les photos ni les PDF</button>' : ''}</section>
  <section class="bloc"><h2>Passer de l'iPhone à l'iPad</h2><p>Exporter une sauvegarde sur l'un, puis la réunir ici sur l'autre. Pour une fiche modifiée des deux côtés, la version la plus récente est gardée.</p>
  <label class="bouton">Réunir avec une sauvegarde<input type="file" class="import" data-mode="reunir" accept=".json,application/json"></label><label class="bouton">Tout remplacer par une sauvegarde<input type="file" class="import" data-mode="remplacer" accept=".json,application/json"></label></section>
  ${perso.length ? `<section class="bloc"><h2>Catégories ajoutées</h2><p class="sous">Les fiches qui les utilisent les gardent.</p>${perso.map(([k, l]) => `<h3>${NOMS_LISTES[k]}</h3>${l.map(x => `<div class="ligne"><span class="corps">${esc(x)}</span><button class="mini" data-act="retire-choix" data-k="${k}" data-n="${esc(x)}">Retirer</button></div>`).join('')}`).join('')}</section>` : ''}`;
}
let pret = null;
export async function exporte(photos) {
  const f = pret?.photos === photos && pret.modifie === base.modifie ? pret.f : new File([await sauvegarde(photos)], `ImmoBook ${aujourdhui()}${photos ? '' : ' sans photos'}.json`, { type: 'application/json' });
  pret = null;
  try { if (!await partage(f)) return null; }
  catch { // iOS n'ouvre le partage que juste après un appui : la préparation des photos a été trop longue.
    pret = { f, photos, modifie: base.modifie }; return `Enregistrer le fichier (${Math.max(1, Math.round(f.size / 1e6))} Mo)`;
  }
  // Une copie sans photos ne suffit pas à tout récupérer : elle ne fait pas taire le rappel.
  if (photos || !tousDocs().length) marqueExport(); toast('Sauvegarde exportée'); return null;
}
export async function importe(fichier, mode) {
  let s; try { s = lisSauvegarde(await fichier.text()); } catch { alert("Ce fichier n'est pas une sauvegarde ImmoBook."); return; }
  const reunir = mode === 'reunir', b = reunir ? fusionne(base, s.donnees) : s.donnees;
  if (!reunir && base.biens.length && !confirm(`Remplacer les données de cet appareil (${compte(base)}) par celles du fichier (${compte(b)}) ?`)) return;
  try { await poseDocs(s.docs, tousDocs(b)); } catch { alert("Pas assez de place pour les photos de cette sauvegarde. Rien n'a été modifié dans les fiches."); return; }
  if (remplace(b, reunir)) { await nettoie().catch(() => {}); toast(reunir ? 'Données réunies' : 'Sauvegarde importée'); }
}
