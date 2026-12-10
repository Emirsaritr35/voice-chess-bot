// Run: node test.js
const assert = require('assert');
const { parse, resolve, T } = require('./bot.js');

const start = {};
'rnbqkbnr'.split('').forEach((p, i) => {
  const f = 'abcdefgh'[i];
  start[f + '1'] = 'w' + p; start[f + '2'] = 'wp'; start[f + '7'] = 'bp'; start[f + '8'] = 'b' + p;
});
const move = (text, board = start, me = 'w', lang = 'tr') => {
  const mv = parse(text, lang);
  if (!mv) return 'parse yok';
  const r = resolve(board, me, mv);
  return r.error || r.from + r.to;
};

// Turkish / English / SAN
assert.strictEqual(move('e4'), 'e2e4');
assert.strictEqual(move('E4'), 'e2e4');
assert.strictEqual(move('e dört'), 'e2e4');
assert.strictEqual(move('e 4'), 'e2e4');
assert.strictEqual(move('at f3'), 'g1f3');
assert.strictEqual(move("at f3'e"), 'g1f3');
assert.strictEqual(move('atı f3e'), 'g1f3');
assert.strictEqual(move('Nf3'), 'g1f3');
assert.strictEqual(move('nf3'), 'g1f3');
assert.strictEqual(move('knight to c3'), 'b1c3');
assert.strictEqual(move('f3'), 'f2f3');
assert.strictEqual(move('e2 e4'), 'e2e4');
assert.strictEqual(move('e5', start, 'b'), 'e7e5');
assert.strictEqual(move('at c6', start, 'b'), 'b8c6');
assert.strictEqual(move('e5'), 'noReach');

// Turkish capture phrases
const cap = { ...start, e4: 'wp', d5: 'bp', c4: 'bn', f3: 'wn' }; delete cap.e2; delete cap.d7; delete cap.g1; delete cap.b1;
cap.a3 = 'wn';
assert.strictEqual(move('e alır d5', cap), 'e4d5');
assert.strictEqual(move('exd5', cap), 'e4d5');
assert.strictEqual(move('e piyonu d5i alır', cap), 'e4d5');
assert.strictEqual(move('at alır c4', cap), 'a3c4');
assert.strictEqual(move('Nxc4', cap), 'a3c4');
assert.strictEqual(move('nxc4', cap), 'a3c4');
assert.strictEqual(move("atla c4'ü al", cap), 'a3c4');
assert.strictEqual(move('at c4ü alıyor', cap), 'a3c4');
assert.strictEqual(move('at c dördü yer', cap), 'a3c4');
const open = { ...start, e4: 'wp' }; delete open.e2;
assert.strictEqual(move('fil c4', open), 'f1c4');

const c = { e1: 'wk', h1: 'wr', a1: 'wr', e8: 'bk' };
assert.strictEqual(move('kısa rok', c), 'e1g1');
assert.strictEqual(move('uzun rok', c), 'e1c1');
assert.strictEqual(move('kale d1', c), 'a1d1');
assert.strictEqual(move('kaleyle d1', c), 'a1d1');

const two = { a1: 'wr', h1: 'wr', e3: 'wk' };
assert.strictEqual(move('kale d1', two), 'multi');
assert.strictEqual(move('kale a d1', two), 'a1d1');

const promo = { e7: 'wp', e1: 'wk', a8: 'bk' };
assert.deepStrictEqual(resolve(promo, 'w', parse('e8')), { from: 'e7', to: 'e8', promo: 'wq' });
assert.deepStrictEqual(resolve(promo, 'w', parse('e8 at')), { from: 'e7', to: 'e8', promo: 'wn' });

// German
assert.strictEqual(move('Springer f drei', start, 'w', 'de'), 'g1f3');
assert.strictEqual(move('e vier', start, 'w', 'de'), 'e2e4');
assert.strictEqual(move('kurze Rochade', c, 'w', 'de'), 'e1g1');
assert.strictEqual(move('Turm a d1', two, 'w', 'de'), 'a1d1');

// Spanish ("a" = "to" preposition)
assert.strictEqual(move('caballo a f3', start, 'w', 'es'), 'g1f3');
assert.strictEqual(move('e cuatro', start, 'w', 'es'), 'e2e4');
assert.strictEqual(move('a cuatro', start, 'w', 'es'), 'a2a4');
assert.strictEqual(move('enroque largo', c, 'w', 'es'), 'e1c1');
assert.strictEqual(move('torre a d1', c, 'w', 'es'), 'a1d1');

// Every language has the same messages
for (const l of Object.keys(T)) assert.deepStrictEqual(Object.keys(T[l]).sort(), Object.keys(T.tr).sort(), l);

console.log('Tüm testler geçti');
