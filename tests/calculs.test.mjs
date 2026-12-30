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
test('comparaison entrée / sortie', () => {
  const p = (...e) => ({ pieces: [{ id: 'p', nom: 'Séjour', elements: e.map(([nom, etat]) => ({ nom, etat })) }] });
  const r = C.degradations(p(['Murs', 'bon'], ['Sol', 'use'], ['Porte', '']), p(['murs', 'mauvais'], ['Sol', 'bon'], ['Porte', 'mauvais'], ['Neuf', 'use']));
  assert.deepEqual(r.map(x => x.element.nom), ['murs']);
});
const brut = x => ({ biens: [{ id: 'b', nom: 'Appart', adresse: '12 rue X', maj: 1 }], ...x });
test('normalise : écarte les données étrangères et les liens cassés', () => {
  const n = normalise(brut({ depenses: [op({ travail: 'absent' }), op({ bien: 'autre' }), op({ montant: '<img>' })], etats: [{ id: 'e', bien: 'b', ref: 'e', pieces: [null, { id: 'p', elements: [{ nom: 'Sol', etat: 'x' }] }] }], biens: [{ id: 'b' }, { id: '"><x' }, 3] }));
  assert.equal(n.biens.length, 1); assert.equal(n.depenses.length, 2); assert.equal(n.depenses[0].travail, null); assert.equal(n.depenses[1].montant, 0);
  assert.equal(n.etats[0].ref, null); assert.equal(n.etats[0].pieces[0].elements[0].etat, '');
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
