import test from 'node:test';
import assert from 'node:assert/strict';
import { DECK, DECK_SIZE, Round, handSize, legalCards, ledSuit, mulberry32, resolveTrick, scoreRound } from '../js/engine.js';
import { chooseBid, chooseCard } from '../js/ai.js';

const C = id => DECK.find(c => c.id === id) ?? (() => { throw new Error(id); })();
const T = (...ids) => ids.map((id, p) => ({ p, card: C(id) }));
const win = (...ids) => resolveTrick(T(...ids));

test('deck', () => {
  assert.equal(DECK_SIZE, 70);
  assert.equal(new Set(DECK.map(c => c.id)).size, 70);
  assert.equal(handSize(10, 7), 10);
  assert.equal(handSize(10, 8), 8);
});

test('number cards: led suit, trump', () => {
  assert.equal(win('solar-5', 'solar-9', 'comet-14').idx, 1);
  assert.equal(win('solar-5', 'void-1', 'solar-14').idx, 1);
  assert.equal(win('solar-5', 'void-3', 'void-7').idx, 2);
  assert.equal(win('comet-2', 'nebula-14', 'solar-14').idx, 0);
  assert.equal(win('solar-5', 'void-1', 'solar-14').bonus, 10);
  assert.equal(win('void-14', 'solar-14').bonus, 30);
});

test('specials', () => {
  assert.equal(win('solar-14', 'drift-1', 'solar-2').idx, 0);
  assert.equal(win('drift-1', 'drift-2', 'drift-3').idx, 0);
  assert.equal(win('drift-1', 'solar-2', 'solar-3').idx, 2);
  assert.equal(win('void-14', 'fighter-1', 'fighter-2').idx, 1);
  assert.equal(win('void-14', 'sab-1', 'solar-2').idx, 1);
  assert.equal(win('sab-1', 'fighter-1').idx, 1);
  assert.deepEqual(win('fighter-1', 'dread', 'fighter-2'), { idx: 1, bonus: 60, note: 'dread' });
  assert.deepEqual(win('fighter-1', 'dread', 'sab-1'), { idx: 2, bonus: 40, note: 'sabotage' });
  assert.equal(win('dread', 'worm', 'solar-3', 'void-2').idx, 3);
  assert.equal(win('dread', 'worm', 'solar-3', 'comet-9').idx, 2);
  assert.equal(win('dread', 'worm', 'fighter-1').idx, 1);
});

test('following suit', () => {
  const hand = [C('solar-3'), C('comet-9'), C('fighter-1'), C('drift-1')];
  assert.equal(legalCards(hand, T('solar-9')).length, 3);
  assert.equal(legalCards(hand, T('nebula-9')).length, 4);
  assert.equal(legalCards(hand, T('fighter-2', 'solar-9')).length, 4);
  assert.equal(legalCards(hand, T('drift-2', 'solar-9')).length, 3);
  assert.equal(ledSuit(T('drift-2')), null);
});

test('scoring', () => {
  assert.equal(scoreRound(3, 3, 30, 5), 90);
  assert.equal(scoreRound(3, 1, 30, 5), -20);
  assert.equal(scoreRound(0, 0, 0, 7), 70);
  assert.equal(scoreRound(0, 2, 0, 7), -70);
});

test('full games with every AI level play out legally', () => {
  const rng = mulberry32(42);
  for (const level of ['easy', 'medium', 'hard']) {
    for (const n of [2, 5, 8]) {
      for (const roundNo of [1, 4, 10]) {
        const r = Round.deal(n, roundNo, roundNo % n, rng);
        for (let p = 0; p < n; p++) {
          r.bids[p] = chooseBid(r, p, level, rng);
          assert.ok(r.bids[p] >= 0 && r.bids[p] <= r.cards);
        }
        while (!r.over) r.play(r.turn, chooseCard(r, r.turn, level, rng));
        assert.equal(r.won.reduce((a, b) => a + b), r.cards);
      }
    }
  }
});

test('harder AI scores better than easier AI', () => {
  const rng = mulberry32(7), levels = ['easy', 'medium', 'hard', 'easy', 'medium', 'hard'];
  const total = { easy: 0, medium: 0, hard: 0 };
  for (let g = 0; g < 12; g++) {
    for (let roundNo = 1; roundNo <= 10; roundNo++) {
      const r = Round.deal(6, roundNo, (g + roundNo) % 6, rng);
      for (let p = 0; p < 6; p++) r.bids[p] = chooseBid(r, p, levels[(p + g) % 6], rng);
      while (!r.over) r.play(r.turn, chooseCard(r, r.turn, levels[(r.turn + g) % 6], rng));
      for (let p = 0; p < 6; p++) total[levels[(p + g) % 6]] += r.score(p);
    }
  }
  console.log('AI totals', total);
  assert.ok(total.hard > total.medium && total.medium > total.easy);
});
