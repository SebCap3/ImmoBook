import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as C from '../js/calculs.js';
import { normalise, fusionne } from '../js/donnees.js';

const op = x => ({ id: 'd' + Math.random().toString(36).slice(2), bien: 'b', sens: 'depense', categorie: 'Eau', montant: 10, date: '2026-05-02', payee: true, ...x });
test('nombres et euros', () => {
  assert.equal(C.nombre('1 250,50 €'), 1250.5); assert.equal(C.nombre('abc'), null); assert.equal(C.nombre('-5'), null);
  assert.match(C.euros(1250.5), /^1.250,50.€$/); assert.match(C.euros(12), /^12.€$/);
});
test('bilan : les dépenses à payer ne comptent pas comme dépensées', () => {
  const b = C.bilan([op({ montant: .1 }), op({ montant: .2 }), op({ montant: 50, payee: false }), op({ sens: 'recette', montant: 700 }), op({ sens: 'recette', montant: 9, payee: false })]);
  assert.deepEqual(b, { depense: .3, recette: 700, solde: 699.7, aPayer: 50 });
});
test('regroupements', () => {
  assert.deepEqual(C.parCategorie([op({}), op({ categorie: 'Crédit', montant: 30 }), op({})]).map(c => [c.nom, c.total]), [['Crédit', 30], ['Eau', 20]]);
  assert.deepEqual(C.parMois([op({}), op({ date: '2026-06-01' })]).map(m => m.mois), ['2026-06-01', '2026-05-01']);
});
test('csv : guillemets, points-virgules et formules', () => assert.equal(C.csv([['a;b', 'dit "oui"', '=1+1', null]]), '\ufeff"a;b";"dit ""oui""";\'=1+1;'));
test('répétitions : le 31 ne glisse pas, la fin est respectée', () => {
  const r = { debut: '2026-01-31', rythme: 'mois', fin: '2026-04-30' };
  assert.deepEqual(C.occurrences(r, '', '2026-12-01'), ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
  assert.deepEqual(C.occurrences(r, '2026-02-28', '2026-03-31'), ['2026-03-31']);
  assert.equal(C.prochaine(r, '2026-05-01'), ''); assert.equal(C.prochaine({ debut: '2027-06-01', rythme: 'an', fin: '' }, '2026-01-01'), '2027-06-01'); assert.equal(C.prochaine({ debut: '2020-02-29', rythme: 'an', fin: '' }, '2026-02-28'), '2027-02-28');
  assert.equal(C.plusMois('2026-12-15', 1), '2027-01-15'); assert.equal(C.plusMois('2026-01-15', -1), '2025-12-15');
});
test('échéances', () => {
  assert.deepEqual(['2026-05-01', '2026-06-20', '2026-09-01'].map(date => C.urgence({ date, rappel: 30 }, '2026-06-01')), ['retard', 'bientot', 'tard']);
  assert.equal(C.reporte('2024-03-10', 12, '2026-06-01'), '2027-03-10'); assert.equal(C.reporte('2026-07-10', 12, '2026-06-01'), '2027-07-10');
});
test('rendement', () => {
  const l = (n, m) => Array.from({ length: n }, (_, k) => op({ sens: 'recette', categorie: 'Loyer', montant: 1000, date: C.plusMois('2026-12-05', -k), ...m }));
  const autres = [op({ categorie: 'Crédit', montant: 6000 }), op({ categorie: 'Taxe foncière', montant: 2000 }), op({ sens: 'recette', categorie: 'Dépôt de garantie', montant: 900 })];
  const r = C.rendement([...l(20), ...autres], 200000, '2026-12-30');
  assert.equal(r.loyer, 12000); assert.equal(r.brut, 6); assert.equal(r.net, 5); assert.equal(r.tresorerie, 4000);
  const c = C.rendement(l(3), 200000, '2026-12-30'); assert.equal(c.mois, 3); assert.equal(c.brut, 6); assert.equal(c.net, null);
  assert.equal(C.rendement(autres, 200000, '2026-12-30'), null); assert.equal(C.rendement(l(12), 0, '2026-12-30').brut, null);
});
const brut = x => ({ biens: [{ id: 'b', nom: 'Appart', adresse: '12 rue X', maj: 1 }], ...x });
test('normalise : écarte les données étrangères et les liens cassés', () => {
  const n = normalise(brut({ depenses: [op({ travail: 'absent', recurrence: 'absent' }), op({ bien: 'autre' }), op({ montant: '<img>' })], etats: [{ id: 'e', bien: 'b', constats: [null, { id: 'c', texte: 'x', retenue: 'y' }] }], recurrences: [{ id: 'r', bien: 'b', rythme: 'x' }], echeances: [{ id: 'x', bien: 'b', rappel: -1 }], biens: [{ id: 'b' }, { id: '"><x' }, 3] }));
  assert.equal(n.biens.length, 1); assert.equal(n.depenses.length, 2); assert.equal(n.depenses[0].travail, null); assert.equal(n.depenses[0].recurrence, null); assert.equal(n.depenses[1].montant, 0);
  assert.deepEqual(n.etats[0].constats, [{ id: 'c', lieu: '', texte: 'x', retenue: null }]); assert.equal(n.recurrences[0].rythme, 'mois'); assert.equal(n.echeances[0].rappel, 30);
  assert.deepEqual(normalise(n), n);
});
test('réunion de deux appareils', () => {
  const a = normalise(brut({ depenses: [op({ id: 'x', montant: 1, maj: 5 }), op({ id: 'y', maj: 5 }), op({ id: 'z', maj: 20 })] }));
  const b = normalise(brut({ depenses: [op({ id: 'x', montant: 2, maj: 9 }), op({ id: 'w', maj: 3 })], supprimes: { y: 8, z: 10 }, listes: { dep: ['Jardin'] } }));
  for (const r of [fusionne(a, b), fusionne(b, a)]) {
    assert.deepEqual(r.depenses.map(d => d.id).sort(), ['w', 'x', 'z']);
    assert.equal(r.depenses.find(d => d.id === 'x').montant, 2); assert.deepEqual(r.listes.dep, ['Jardin']);
  }
});
test('hors connexion : tous les fichiers sont listés dans sw.js', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const d of ['js', 'js/vues', 'css', 'icones']) for (const f of readdirSync(new URL('../' + d, import.meta.url))) if (f.includes('.')) assert.ok(sw.includes(`'${d}/${f}'`), `${d}/${f}`);
});
test('mouvements répétés : créés une seule fois, jamais après suppression', async () => {
  globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } };
  const D = await import('../js/donnees.js');
  D.remplace(normalise(brut({ recurrences: [{ id: 'r', bien: 'b', montant: 5, debut: '2026-01-10', rythme: 'mois', auto: false }] })));
  assert.equal(D.genere('2026-03-15'), 3); assert.equal(D.genere('2026-03-15'), 0); assert.equal(D.base.depenses[0].payee, false);
  D.supprime('depenses', 'r-20260210'); D.trouve('depenses', 'r-20260310').payee = true; D.enregistre(D.trouve('depenses', 'r-20260310'));
  const autre = normalise(JSON.parse(JSON.stringify(D.base))); autre.supprimes = {}; autre.depenses = [{ ...autre.depenses[0], id: 'r-20260210', maj: 1 }, { ...autre.depenses[0], id: 'r-20260310', maj: 1, payee: false }];
  const f = fusionne(autre, D.base); assert.deepEqual(f.depenses.map(d => d.id).sort(), ['r-20260110', 'r-20260310']); assert.equal(f.depenses.find(d => d.id === 'r-20260310').payee, true);
  assert.equal(D.genere('2026-04-10'), 1);
});
test('carnet : les anciens noms deviennent des adresses, sans doublon et de façon stable', () => {
  const b = brut({ travaux: [{ id: 't', bien: 'b', titre: 'x', artisan: 'Dupont', tel: '06 1' }], depenses: [op({ id: 'd1', fournisseur: ' dupont ' }), op({ id: 'd2', fournisseur: 'Leroy' }), op({ id: 'd3' })], recurrences: [{ id: 'r', bien: 'b', fournisseur: 'Banque' }] });
  const n = normalise(b); assert.deepEqual(n.contacts.map(c => [c.nom, c.genre, c.tel]), [['Dupont', 'artisan', '06 1'], ['Banque', 'organisme', ''], ['Leroy', 'magasin', '']]);
  assert.equal(n.depenses[0].contact, n.travaux[0].contact); assert.equal(n.depenses[2].contact, null);
  assert.deepEqual(normalise(JSON.parse(JSON.stringify(n))), n); assert.equal(fusionne(n, normalise(b)).contacts.length, 3);
  const c = n.contacts[2].id, f = fusionne({ ...n, depenses: [], contacts: n.contacts.slice(0, 2), supprimes: { [c]: 99 } }, n); assert.ok(f.contacts.some(x => x.id === c)); assert.equal(f.supprimes[c], undefined);
});
test('articles', () => { assert.equal(C.totalArticles([{ prix: 39.9, qte: 2 }, { prix: .1, qte: 3 }, { prix: null, qte: 1 }]), 80.1); });
test('à déclarer : valeur inconnue ou absente = à décider, transmise aux mouvements répétés', async () => {
  const n = normalise(brut({ depenses: [op({ id: 'a' }), op({ id: 'b', declarer: 'x' }), op({ id: 'c', declarer: 'oui' })] })); assert.deepEqual(n.depenses.map(d => d.declarer), ['', '', 'oui']);
  const D = await import('../js/donnees.js'); D.remplace(normalise(brut({ recurrences: [{ id: 'q', bien: 'b', montant: 5, debut: '2026-01-10', rythme: 'mois', declarer: 'non' }] }))); D.genere('2026-02-15');
  assert.deepEqual(D.base.depenses.map(d => d.declarer), ['non', 'non']);
});
test('documents : type choisi, sinon déduit de la fiche', async () => {
  const D = await import('../js/donnees.js'), d = (id, type, x) => ({ id, nom: 'n', type, ...x }), pdf = 'application/pdf';
  D.remplace(normalise(brut({ biens: [{ id: 'b', nom: 'A', maj: 1, docs: [d('1', pdf), d('2', 'image/jpeg'), d('3', pdf, { cat: 'Diagnostics', date: '2026-01-02' })] }], depenses: [op({ id: 'x', docs: [d('4', 'image/jpeg')] })], travaux: [{ id: 't', bien: 'b', docs: [d('5', pdf)] }], etats: [{ id: 'e', bien: 'b', docs: [d('6', pdf)] }] })));
  assert.deepEqual(Object.fromEntries(D.catalogue().map(x => [x.d.id, x.cat])), { 1: 'Autres', 2: 'Photos', 3: 'Diagnostics', 4: 'Factures', 5: 'Devis', 6: 'États des lieux' });
  D.deplace(D.base.biens[0].docs[0], D.base.biens[0], D.base.depenses[0]); assert.equal(D.tousDocs().length, 6); assert.equal(D.catalogue().find(x => x.d.id === '1').cat, 'Factures');
});
