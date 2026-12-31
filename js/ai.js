// Gallactica — computer players. Easy: mostly random. Medium: solid heuristics.
// Hard: Monte-Carlo search over possible deals (uses only information a real player would have).
import { DECK, Round, resolveTrick, shuffle, TRUMP } from './engine.js';

const SPECIAL_STR = { drift: 0, worm: 16, sab: 36, fighter: 40, dread: 50 };
export const strength = c => (c.type === 'num' ? (c.suit === TRUMP ? 20 + c.rank : c.rank) : SPECIAL_STR[c.type]);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];
const minBy = (arr, f) => arr.reduce((a, b) => (f(b) < f(a) ? b : a));
const maxBy = (arr, f) => arr.reduce((a, b) => (f(b) > f(a) ? b : a));

/** Rough expected number of tricks a hand will take. */
export function estimateTricks(hand, n) {
  let e = 0;
  const crowd = n - 2;
  for (const c of hand) {
    if (c.type === 'dread') e += 0.92;
    else if (c.type === 'fighter') e += 0.78 - 0.025 * crowd;
    else if (c.type === 'sab') e += 0.38 - 0.02 * crowd;
    else if (c.type === 'worm') e += 0.15;
    else if (c.type === 'num' && c.suit === TRUMP) e += clamp(0.22 + (c.rank - 1) * 0.05 - 0.02 * crowd, 0.05, 0.9);
    else if (c.type === 'num' && c.rank >= 11) e += clamp([0.18, 0.28, 0.4, 0.55][c.rank - 11] - 0.04 * crowd, 0.03, 0.6);
  }
  return e;
}

/** Medium-level card choice; also the playout policy for the Hard search. */
export function heuristicPlay(round, p) {
  const legal = round.legal(p);
  if (legal.length === 1) return legal[0];
  const plays = round.trick, need = round.bids[p] - round.won[p];
  if (plays.length === 0) {
    if (need > 0) return maxBy(legal, strength);
    const lowNums = legal.filter(c => c.type === 'num' && c.suit !== TRUMP && c.rank <= 4);
    if (lowNums.length) return minBy(lowNums, strength);
    return minBy(legal, strength);
  }
  const wins = c => { const t = [...plays, { p, card: c }]; return t[resolveTrick(t).idx].p === p; };
  const winners = [], losers = [];
  for (const c of legal) (wins(c) ? winners : losers).push(c);
  const last = plays.length === round.n - 1;
  if (need > 0) {
    if (!winners.length) return minBy(legal, strength);
    if (last) return minBy(winners, strength);
    const top = maxBy(winners, strength);
    return strength(top) >= 11 || !losers.length ? top : minBy(losers, strength);
  }
  if (losers.length) return maxBy(losers, strength);
  return last ? maxBy(winners, strength) : minBy(winners, strength);
}

function playout(sim) {
  while (!sim.over) sim.play(sim.turn, heuristicPlay(sim, sim.turn));
}

/** Deal the unseen cards to the other players, respecting suits they are known to be out of. */
function determinize(round, me, unseen, rng) {
  const sim = round.clone();
  const others = [];
  for (let q = 0; q < round.n; q++) if (q !== me) others.push(q);
  others.sort((a, b) => Object.keys(round.voids[b]).length - Object.keys(round.voids[a]).length);
  for (let attempt = 0; attempt < 6; attempt++) {
    const pool = shuffle(unseen, rng), strict = attempt < 5;
    let ok = true;
    for (const q of others) {
      const want = round.hands[q].length, got = [];
      for (let i = 0; i < pool.length && got.length < want; i++) {
        const c = pool[i];
        if (strict && c.type === 'num' && round.voids[q][c.suit]) continue;
        got.push(c); pool.splice(i--, 1);
      }
      if (got.length < want) { ok = false; break; }
      sim.hands[q] = got;
    }
    if (ok) break;
  }
  return sim;
}

function unseenFor(round, p) {
  const seen = new Set();
  for (const c of round.played) seen.add(c.id);
  for (const t of round.trick) seen.add(t.card.id);
  for (const c of round.hands[p]) seen.add(c.id);
  return DECK.filter(c => !seen.has(c.id));
}

const cardKey = c => (c.type === 'num' ? c.id : c.type);
function distinct(cards) {
  const m = new Map();
  for (const c of cards) if (!m.has(cardKey(c))) m.set(cardKey(c), c);
  return [...m.values()];
}

function searchPlay(round, p, rng, budget = 260) {
  const options = distinct(round.legal(p));
  if (options.length === 1) return options[0];
  const unseen = unseenFor(round, p);
  const favourite = cardKey(heuristicPlay(round, p));
  const totals = options.map(c => (cardKey(c) === favourite ? 0.5 : 0));
  const K = Math.max(10, Math.floor(budget / options.length));
  for (let k = 0; k < K; k++) {
    const world = determinize(round, p, unseen, rng);
    options.forEach((c, i) => {
      const sim = world.clone();
      sim.play(p, c);
      playout(sim);
      let others = 0;
      for (let q = 0; q < sim.n; q++) if (q !== p) others += sim.score(q);
      totals[i] += sim.score(p) - 0.1 * others / (sim.n - 1);
    });
  }
  return options[totals.indexOf(Math.max(...totals))];
}

function searchBid(hand, n, p, leader, rng, samples = 36) {
  const cards = hand.length, est = estimateTricks(hand, n), base = Math.round(est);
  const cands = [...new Set([base - 1, base, base + 1, est < 1.7 ? 0 : base].map(b => clamp(b, 0, cards)))];
  const mine = new Set(hand.map(c => c.id)), unseen = DECK.filter(c => !mine.has(c.id));
  const totals = cands.map(b => (b === base ? 1 : 0));
  for (let k = 0; k < samples; k++) {
    const pool = shuffle(unseen, rng), hands = [];
    for (let q = 0; q < n; q++) hands.push(q === p ? hand.slice() : pool.splice(0, cards));
    const world = new Round(n, hands, leader);
    for (let q = 0; q < n; q++) if (q !== p) world.bids[q] = clamp(Math.round(estimateTricks(hands[q], n)), 0, cards);
    cands.forEach((b, i) => {
      const sim = world.clone();
      sim.bids[p] = b;
      playout(sim);
      totals[i] += sim.score(p);
    });
  }
  return cands[totals.indexOf(Math.max(...totals))];
}

/** Choose a bid for player p. level: 'easy' | 'medium' | 'hard'. */
export function chooseBid(round, p, level, rng = Math.random) {
  const hand = round.hands[p], n = round.n, est = estimateTricks(hand, n);
  if (level === 'easy') return clamp(Math.round(est + (rng() - 0.5) * 2.6), 0, hand.length);
  if (level === 'medium') return clamp(Math.round(est + (rng() - 0.5) * 0.5), 0, hand.length);
  return searchBid(hand, n, p, round.turn, rng);
}

/** Choose a card for player p (whose turn it is). */
export function chooseCard(round, p, level, rng = Math.random) {
  const legal = round.legal(p);
  if (legal.length === 1) return legal[0];
  if (level === 'easy') return rng() < 0.6 ? pick(legal, rng) : heuristicPlay(round, p);
  if (level === 'medium') return heuristicPlay(round, p);
  const c = searchPlay(round, p, rng);
  return legal.find(x => cardKey(x) === cardKey(c));
}
