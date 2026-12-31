// Gallactica — rules engine (pure logic, no DOM). Shared by the UI, the AI and the tests.

export const SUITS = ['solar', 'nebula', 'comet', 'void'];
export const TRUMP = 'void';
export const MAX_RANK = 14;
export const ROUNDS = 10;

export function buildDeck() {
  const d = [];
  for (const s of SUITS) for (let r = 1; r <= MAX_RANK; r++) d.push({ id: `${s}-${r}`, type: 'num', suit: s, rank: r });
  for (let i = 1; i <= 5; i++) d.push({ id: `drift-${i}`, type: 'drift' });
  for (let i = 1; i <= 5; i++) d.push({ id: `fighter-${i}`, type: 'fighter' });
  for (let i = 1; i <= 2; i++) d.push({ id: `sab-${i}`, type: 'sab' });
  d.push({ id: 'dread', type: 'dread' });
  d.push({ id: 'worm', type: 'worm' });
  return d;
}
export const DECK = Object.freeze(buildDeck());
export const DECK_SIZE = DECK.length; // 70

/** Cards dealt to each player in a round (capped when the deck runs out, e.g. 8 players). */
export const handSize = (round, n) => Math.min(round, Math.floor(DECK_SIZE / n));

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Suit that must be followed, or null if none (nothing but Drifts so far, or a special card was led). */
export function ledSuit(plays) {
  for (const { card } of plays) {
    if (card.type === 'drift') continue;
    return card.type === 'num' ? card.suit : null;
  }
  return null;
}

/** Cards from `hand` that may legally be played onto `plays`. Special cards are always legal. */
export function legalCards(hand, plays) {
  const s = ledSuit(plays);
  if (!s || !hand.some(c => c.type === 'num' && c.suit === s)) return hand.slice();
  return hand.filter(c => c.type !== 'num' || c.suit === s);
}

function bestNumber(plays) {
  let lead = null, best = -1;
  for (let i = 0; i < plays.length; i++) {
    const c = plays[i].card;
    if (c.type !== 'num') continue;
    if (lead === null) lead = c.suit;
    if (best < 0) { best = i; continue; }
    const b = plays[best].card;
    if (c.suit === b.suit ? c.rank > b.rank : (c.suit === TRUMP && b.suit !== TRUMP)) best = i;
    else if (c.suit !== b.suit && b.suit !== TRUMP && b.suit !== lead && c.suit === lead) best = i;
  }
  return best;
}

/**
 * Decide who wins a trick (also works on a partial trick: "who is winning so far").
 * Returns { idx: index into plays, bonus, note }.
 */
export function resolveTrick(plays) {
  const first = t => plays.findIndex(p => p.card.type === t);
  const count = t => plays.reduce((k, p) => k + (p.card.type === t), 0);
  let idx, bonus = 0, note = '';
  const worm = first('worm'), dread = first('dread'), sab = first('sab'), fighter = first('fighter');
  if (worm >= 0) {
    const b = bestNumber(plays);
    idx = b >= 0 ? b : worm;
    note = 'worm';
  } else if (dread >= 0 && sab >= 0) {
    idx = sab; bonus += 40; note = 'sabotage';
  } else if (dread >= 0) {
    idx = dread; const k = count('fighter'); bonus += 30 * k; if (k) note = 'dread';
  } else if (fighter >= 0) {
    idx = fighter;
  } else if (sab >= 0) {
    idx = sab;
  } else {
    const b = bestNumber(plays);
    idx = b >= 0 ? b : 0; // nothing but Drifts: the first one takes it
  }
  for (const { card } of plays) if (card.type === 'num' && card.rank === MAX_RANK) bonus += card.suit === TRUMP ? 20 : 10;
  return { idx, bonus, note };
}

/** Score for one player for one round. `cards` = cards dealt that round. */
export function scoreRound(bid, won, bonus, cards) {
  if (bid === 0) return won === 0 ? 10 * cards : -10 * cards;
  return won === bid ? 20 * bid + bonus : -10 * Math.abs(won - bid);
}

export class Round {
  constructor(n, hands, leader) {
    this.n = n;
    this.hands = hands;
    this.cards = hands[0].length;
    this.bids = Array(n).fill(null);
    this.won = Array(n).fill(0);
    this.bonus = Array(n).fill(0);
    this.trick = [];
    this.turn = leader;
    this.played = [];
    this.voids = Array.from({ length: n }, () => ({}));
  }
  static deal(n, roundNo, leader, rng = Math.random) {
    const deck = shuffle(DECK, rng), k = handSize(roundNo, n);
    const hands = Array.from({ length: n }, (_, p) => deck.slice(p * k, p * k + k));
    return new Round(n, hands, leader);
  }
  legal(p) { return legalCards(this.hands[p], this.trick); }
  get over() { return this.hands.every(h => h.length === 0) && this.trick.length === 0; }
  /** Play a card. Returns null, or { winner, bonus, note, plays } when the trick completes. */
  play(p, card) {
    const h = this.hands[p], i = h.findIndex(c => c.id === card.id);
    if (p !== this.turn || i < 0) throw new Error('illegal play');
    const s = ledSuit(this.trick);
    if (s && card.type === 'num' && card.suit !== s) {
      if (h.some(c => c.type === 'num' && c.suit === s)) throw new Error('must follow suit');
      this.voids[p][s] = true;
    }
    h.splice(i, 1);
    this.trick.push({ p, card });
    if (this.trick.length < this.n) { this.turn = (this.turn + 1) % this.n; return null; }
    const plays = this.trick, res = resolveTrick(plays), winner = plays[res.idx].p;
    this.won[winner]++;
    this.bonus[winner] += res.bonus;
    for (const t of plays) this.played.push(t.card);
    this.trick = [];
    this.turn = winner;
    return { winner, bonus: res.bonus, note: res.note, plays };
  }
  score(p) { return scoreRound(this.bids[p], this.won[p], this.bonus[p], this.cards); }
  clone() {
    const r = new Round(this.n, this.hands.map(h => h.slice()), this.turn);
    r.cards = this.cards;
    r.bids = this.bids.slice(); r.won = this.won.slice(); r.bonus = this.bonus.slice();
    r.trick = this.trick.slice(); r.played = this.played.slice();
    r.voids = this.voids.map(v => ({ ...v }));
    return r;
  }
}
