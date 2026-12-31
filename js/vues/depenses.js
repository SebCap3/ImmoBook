import { base, trouve, pose, duBien, nouvelId, PAR, ARTICLES, DECLARER } from '../donnees.js';
import { aujourdhui, bilan, csv, dateCourte, euros, nomMois, parCategorie, parMois, payees, nombre, prixArticle, totalArticles } from '../calculs.js';
import { esc, entete, ajouter, champ, chiffre, jour, zone, puces, choix, options, liste, finForm, supprimer, documents, lecteur, filtreBiens, bienChoisi, champBien, nomBien, sansBien, versListe, champContact, choixPlus, adresse, icone } from '../ui.js';
import { actives, fixes } from './repetees.js';

export const filtre = { an: '', cat: '' };
// Sans libellé, un achat détaillé prend le nom de ses articles plutôt que « Travaux ».
const nomArticles = d => d.articles.length ? d.articles[0].nom + (d.articles.length > 1 ? ` et ${d.articles.length - 1} autre${d.articles.length > 2 ? 's' : ''}` : '') : '';
export const titreDepense = d => d.libelle || nomArticles(d) || d.categorie || (d.sens === 'recette' ? 'Recette' : 'Dépense');
export function ligneDepense(d, sansNom) {
  const retard = d.sens === 'depense' && !d.payee && d.date < aujourdhui();
  const etat = d.payee ? '' : d.sens === 'recette' ? 'À recevoir' : retard ? 'En retard' : 'À payer';
  return `<a class="ligne" href="#/d/${d.id}"><span class="corps"><b>${esc(titreDepense(d))}</b><small>${[dateCourte(d.date), sansNom === true ? '' : nomBien(d.bien), d.libelle || d.articles.length ? esc(d.categorie) : '', esc(trouve('contacts', d.contact)?.nom)].filter(Boolean).join(' · ')}</small></span>
  <span class="montant ${d.sens}">${d.sens === 'recette' ? '+ ' : ''}${euros(d.montant)}${etat ? `<small class="${retard ? 'alerte' : ''}">${etat}</small>` : ''}</span></a>`;
}
export const repartition = l => `<ul class="parts">${l.map(c => `<li><span>${esc(c.nom)}</span><b>${euros(c.total)}</b><i style="width:${Math.max(1, c.total / l[0].total * 100).toFixed(1)}%"></i></li>`).join('')}</ul>`;

const selection = () => duBien('depenses', bienChoisi()).filter(d => (!filtre.an || d.date.startsWith(filtre.an)) && (!filtre.cat || d.categorie === filtre.cat));
export function vueDepenses() {
  const tete = entete('Dépenses', '', base.biens.length ? ajouter('#/d/nouveau', 'Ajouter une dépense') : '');
  if (!base.biens.length) return tete + sansBien('des dépenses');
  const tout = duBien('depenses', bienChoisi()), ans = [...new Set([aujourdhui().slice(0, 4), ...tout.map(d => d.date.slice(0, 4))])].sort().reverse(), cats = [...new Set(tout.map(d => d.categorie).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
  if (filtre.an && !ans.includes(filtre.an)) filtre.an = ''; if (filtre.cat && !cats.includes(filtre.cat)) filtre.cat = '';
  const ops = selection(), b = bilan(ops), parts = parCategorie(payees(ops));
  const rep = actives(bienChoisi()), fixe = fixes(bienChoisi());
  return tete + filtreBiens() + versListe('#/repetees', 'repete', 'Dépenses répétées', rep.length ? `${rep.length} en cours · ${euros(fixe)} de dépenses fixes par mois` : 'Prêt, assurance, charges, loyer…') + (tout.length ? `<div class="duo filtres">${choix('Année', 'an', [['', 'Toutes'], ...ans.map(a => [a, a])], filtre.an, 'data-filtre="an"')}${choix('Catégorie', 'cat', [['', 'Toutes'], ...cats.map(c => [c, c])], filtre.cat, 'data-filtre="cat"')}</div>
  <section class="total"><p>Dépensé</p><strong>${euros(b.depense)}</strong>${b.recette || b.aPayer ? `<p class="deux">${b.aPayer ? `<span>À payer <b>${euros(b.aPayer)}</b></span>` : ''}${b.recette ? `<span>Recettes <b>${euros(b.recette)}</b></span><span>Solde <b>${euros(b.solde)}</b></span>` : ''}</p>` : ''}</section>
  <div class="colonnes"><div>${parts.length > 1 ? `<h2>Par catégorie</h2><section class="bloc">${repartition(parts)}</section>` : ''}
  ${ops.length ? '<button class="bouton" data-act="csv">Exporter cette liste pour Numbers ou Excel</button>' : ''}${versListe('#/carnet', 'carnet', "Carnet d'adresses", 'Magasins, artisans, organismes')}${versListe('#/declaration', 'etats', 'Récapitulatif à déclarer', 'Par année et par bien loué')}</div>
  <div>${ops.length ? parMois(ops).map(m => `<h2 class="mois">${nomMois(m.mois)}</h2><div class="bloc serre">${m.ops.map(d => ligneDepense(d)).join('')}</div>`).join('') : '<p class="vide">Aucun mouvement avec ces filtres.</p>'}</div></div>`
    : '<div class="vide"><p>Aucune dépense enregistrée.</p><a class="bouton plein" href="#/d/nouveau">Ajouter une dépense</a></div>');
}
export const fichierCsv = () => tableur(selection(), `ImmoBook depenses ${filtre.an || 'toutes'}.csv`);
export function tableur(ops, fichier) {
  const l = [...ops].sort((a, b) => a.date.localeCompare(b.date)).map(d => { const c = trouve('contacts', d.contact), t = trouve('travaux', d.travail); return [d.date.split('-').reverse().join('/'), trouve('biens', d.bien).nom, d.sens === 'recette' ? 'Recette' : 'Dépense', d.categorie, d.libelle, c?.nom, c && adresse(c), c?.siret, String(d.montant).replace('.', ','), d.payee ? 'Oui' : 'Non', t?.titre, t?.type, PAR[t?.par], d.articles.map(a => `${a.nom} x ${String(a.qte).replace('.', ',')}${a.prix === null ? '' : ` = ${euros(prixArticle(a))}`}`).join(' / '), d.docs.length || '', DECLARER[d.declarer], d.notes]; });
  return new File([csv([['Date', 'Bien', 'Sens', 'Catégorie', 'Libellé', 'Magasin, artisan ou organisme', 'Adresse', 'SIRET', 'Montant', 'Réglé', 'Travaux', 'Type de travaux', 'Réalisé par', 'Articles', 'Justificatifs', 'À déclarer', 'Notes'], ...l])], fichier, { type: 'text/csv' });
}

export function vueDepense(i) {
  const d = trouve('depenses', i); if (!d) return null;
  const t = trouve('travaux', d.travail), r = d.sens === 'recette', dt = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '';
  return entete(titreDepense(d), '#/depenses', `<a class="mini" href="#/d/${i}/modifier">Modifier</a>`) + `<section class="total"><p>${dateCourte(d.date)}</p><strong>${r ? '+ ' : ''}${euros(d.montant)}</strong></section>
  ${d.payee ? '' : `<button class="bouton plein" data-act="regle" data-id="${i}">${r ? 'Marquer comme reçue' : 'Marquer comme payée'}</button>`}
  <section class="bloc"><dl class="compte">${dt('Bien', `<a href="#/b/${d.bien}">${esc(trouve('biens', d.bien).nom)}</a>`)}${dt('Catégorie', esc(d.categorie))}${dt(r ? 'Versé par' : 'Payé à', lienContact(d.contact))}${dt('Travaux', t && `<a href="#/t/${t.id}">${esc(t.titre)}</a>`)}${dt('Type de travaux', esc(t?.type))}${dt('Réalisé par', PAR[t?.par])}${dt('Répétition', d.recurrence && `<a href="#/r/${d.recurrence}">Voir la dépense répétée</a>`)}${dt('Règlement', d.payee ? (r ? 'Reçue' : 'Payée') : (r ? 'À recevoir' : 'À payer'))}${dt('À déclarer', DECLARER[d.declarer])}</dl></section>
  ${d.articles.length ? `<h2>Articles</h2><div class="bloc serre">${d.articles.map(a => ligneArticle(a)).join('')}</div>` : ''}${d.notes ? `<p class="bloc texte">${esc(d.notes)}</p>` : ''}${documents(d, 'depenses', 'Factures et photos')}
  <a class="bouton" href="#/d/nouveau?copie=${i}">Dupliquer à une autre date</a>`;
}
// Nom du carnet, avec son adresse ou de quoi la compléter : utile pour les justificatifs.
export const lienContact = i => { const c = trouve('contacts', i); return c && `<a href="#/c/${c.id}">${esc(c.nom)}</a><small>${adresse(c) ? esc(adresse(c)) : `<a href="#/c/${c.id}/modifier">Ajouter l'adresse</a>`}</small>`; };
const qte = a => String(a.qte).replace('.', ',');
export const ligneArticle = (a, d) => { const c = d && trouve('contacts', d.contact), t = [a.prix !== null ? `${qte(a)} × ${euros(a.prix)}` : a.qte !== 1 ? `Quantité : ${qte(a)}` : '', d ? esc(c?.nom) : ARTICLES[a.type], d && dateCourte(d.date)].filter(Boolean).join(' · '); return `<${d ? `a href="#/d/${d.id}"` : 'div'} class="ligne"><span class="corps"><b>${esc(a.nom)}</b><small>${t}</small></span>${a.prix !== null ? `<span class="montant">${euros(prixArticle(a))}</span>` : ''}</${d ? 'a' : 'div'}>`; };
export const rangArticle = (a = { nom: '', type: 'materiau', qte: 1, prix: null }) => `<div class="article"><div class="duo nomtype">${champ('Article', 'artNom', a.nom, 'maxlength="200" placeholder="Peinture blanche 10 L"')}${choix('Type', 'artType', Object.entries(ARTICLES), a.type)}</div>
  <div class="duo prix">${chiffre('Quantité', 'artQte', a.qte)}${chiffre('Prix unitaire (€)', 'artPrix', a.prix)}<button type="button" class="mini croix" data-act="retire-article" aria-label="Retirer cet article">×</button></div></div>`;
const lisArticles = f => { const [n, ty, q, p] = ['artNom', 'artType', 'artQte', 'artPrix'].map(k => f.getAll(k)); return n.map((x, i) => {
  const nom = x.trim(), qte = q[i].trim() ? nombre(q[i]) : 1, prix = p[i].trim() ? nombre(p[i]) : null;
  if (!nom && prix === null) return null; if (!nom) throw new Error("Indiquer le nom de l'article."); if (qte === null || (p[i].trim() && prix === null)) throw new Error(`${nom} : nombre attendu.`);
  return { nom, type: ty[i], qte, prix }; }).filter(Boolean); };
// Total des articles, reporté dans le montant tant que celui-ci n'a pas été écrit à la main.
export function calculeArticles(form) {
  const f = new FormData(form), t = totalArticles(f.getAll('artPrix').map((p, i) => ({ prix: nombre(p), qte: f.getAll('artQte')[i].trim() ? nombre(f.getAll('artQte')[i]) ?? 0 : 1 }))), m = form.montant, z = form.querySelector('.somme-articles');
  if (t && (!m.value || m.dataset.auto)) { m.value = String(t).replace('.', ','); m.dataset.auto = '1'; } else if (!t && m.dataset.auto) m.value = '';
  const ecart = Math.round(((nombre(m.value) || 0) - t) * 100) / 100; z.textContent = !t ? '' : `Total des articles : ${euros(t)}${ecart ? `, soit ${euros(Math.abs(ecart))} de ${ecart > 0 ? 'moins' : 'plus'} que le montant` : ''}`;
}
export const optionsTravaux = (b, val) => options([['', 'Aucun'], ...duBien('travaux', b || '-').map(t => [t.id, t.titre]), ['+', 'Nouveaux travaux…']], val);
export function formDepense(i, q) {
  const d = trouve('depenses', i); if (!d && i !== 'nouveau') return null;
  if (!base.biens.length) return entete('Nouvelle dépense', '#/depenses') + sansBien('une dépense');
  const c = trouve('depenses', q.get('copie')), t = trouve('travaux', q.get('t')), achat = q.has('achat');
  const x = d || (c ? { ...c, date: aujourdhui() } : { sens: 'depense', payee: true, date: aujourdhui(), bien: t?.bien || trouve('biens', q.get('b'))?.id || bienChoisi(), travail: t?.id, categorie: t ? 'Travaux' : '', contact: achat ? '' : t?.contact, articles: [] });
  const bien = base.biens.length === 1 ? base.biens[0].id : x.bien, r = x.sens === 'recette';
  return entete(d ? 'Modifier' : achat ? 'Nouvel achat' : 'Nouvelle dépense', d ? `#/d/${i}` : c ? `#/d/${c.id}` : t ? `#/t/${t.id}` : '#/depenses') + `<form data-form="depense" data-id="${d?.id || ''}">
  ${d || c || t ? '' : `<p class="sous lien"><a href="#/r/nouveau${q.get('b') ? `?b=${esc(q.get('b'))}` : ''}">Elle revient régulièrement ? La programmer</a></p>`}${puces('Sens', 'sens', [['depense', 'Dépense'], ['recette', 'Recette']], x.sens)}
  <div class="duo">${chiffre('Montant (€)', 'montant', x.montant, 'required')}${jour('Date', 'date', x.date, 'required')}</div>
  ${champBien(x.bien)}${liste('Catégorie', 'dep', 'dep', r ? '' : x.categorie)}${liste('Catégorie', 'rec', 'rec', r ? x.categorie : '')}
  ${puces('Règlement', 'payee', [['1', 'Réglé'], ['0', 'À régler']], x.payee ? '1' : '0')}
  ${champ('Libellé (facultatif)', 'libelle', x.libelle, 'maxlength="200" placeholder="Chaudière, 2e appel de fonds…"')}${champContact('Magasin, artisan ou organisme', x.contact, r || (t && !achat) ? 'artisan' : 'magasin')}
  <div class="travail"><label class="champ"><span>Rattacher à des travaux</span><select name="travail" data-plus>${optionsTravaux(bien, x.travail)}</select></label><div class="plus" hidden>${champ('Travaux', 'nvTitre', '', 'maxlength="200" placeholder="Repeindre le séjour…"')}${liste('Type de travaux', 'nvType', 'tra', '')}${choix('Réalisés par', 'nvPar', [['', 'Choisir…'], ...Object.entries(PAR)], '')}</div>
  <fieldset class="champ articles"><legend>Matériaux et outils achetés</legend><div class="rangs">${(x.articles.length ? x.articles : achat ? [undefined] : []).map(a => rangArticle(a)).join('')}</div><p class="sous somme-articles"></p><button type="button" class="bouton" data-act="ajoute-article">${icone('plus')}Ajouter un article</button></fieldset></div>${puces('À déclarer', 'declarer', Object.entries(DECLARER), x.declarer || '')}${zone('Notes', 'notes', x.notes)}${finForm}
  ${d ? supprimer('depenses', d.id, 'Supprimer') : '<p class="sous">La facture ou une photo s\'ajoute juste après l\'enregistrement.</p>'}`;
}
export function enregistreDepense(f, { id }) {
  const { t, n, l, contact } = lecteur(f), montant = n('montant', 'Montant'), sens = t('sens'), k = sens === 'recette' ? 'rec' : 'dep', bien = t('bien');
  if (!trouve('biens', bien)) throw new Error('Choisir un bien.');
  if (montant === null) throw new Error('Indiquer le montant.'); if (!t('date')) throw new Error('Indiquer la date.');
  const depense = sens === 'depense', nouveau = depense && t('travail') === '+', articles = depense ? lisArticles(f) : [];
  if (nouveau && !t('nvTitre')) throw new Error('Indiquer les nouveaux travaux.');
  const categorie = l(k, k), type = nouveau ? l('nvType', 'tra') : '', qui = contact(); let travail = depense && !nouveau ? t('travail') || null : null;
  if (nouveau) { travail = nouvelId(); pose('travaux', { id: travail, docs: [], bien, titre: t('nvTitre'), type, par: t('nvPar'), piece: '', statut: 'encours', priorite: 'normal', debut: t('date'), fin: '', garantie: '', budget: null, contact: t('nvPar') === 'moi' ? null : qui, outils: [], notes: '' }); }
  const d = { id: id || nouvelId(), docs: trouve('depenses', id)?.docs || [], recurrence: trouve('depenses', id)?.recurrence || null, bien, sens, montant, date: t('date'), payee: t('payee') === '1', declarer: t('declarer'), travail, articles, categorie, libelle: t('libelle'), contact: qui, notes: t('notes') };
  pose('depenses', d); return `#/d/${d.id}`;
}
