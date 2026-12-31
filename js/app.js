// Gallactica — UI: home, setup, solo game table with live scoreboard.
import { ROUNDS, Round, SUITS, handSize, resolveTrick } from './engine.js';
import { chooseBid, chooseCard, strength } from './ai.js';

const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const SPEED = new URLSearchParams(location.search).has('fast') ? 0.04 : 1; // ?fast speeds everything up (testing)
const sleep = ms => new Promise(r => setTimeout(r, ms * SPEED));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const signed = n => (n > 0 ? '+' : '') + n;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('gal.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('gal.' + k, JSON.stringify(v)); } catch { /* private mode */ } },
  del(k) { try { localStorage.removeItem('gal.' + k); } catch { /* ignore */ } },
};

const NAMES = { solar: 'Solar', nebula: 'Nebula', comet: 'Comet', void: 'Void', drift: 'Drift', fighter: 'Starfighter', sab: 'Saboteur', dread: 'Dreadnought', worm: 'Wormhole' };
const CAPTAINS = ['Nova', 'Orion', 'Vega', 'Lyra', 'Atlas', 'Rigel', 'Juno'];
const COLORS = ['#ffc94d', '#48c8ff', '#ff5fc4', '#4ee08a', '#b89cff', '#ff8a4d', '#5ff0ff', '#ff5d6c'];
const LEVELS = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

const kind = c => (c.type === 'num' ? c.suit : c.type);
function cardHTML(c, cls = '', style = '') {
  const k = kind(c), icon = `<svg><use href="#i-${k}"/></svg>`;
  return `<div class="card k-${k} ${cls}" data-id="${c.id}" style="${style}">
    <span class="cr tl">${c.type === 'num' ? c.rank : ''}${icon}</span>
    <svg class="ic"><use href="#i-${k}"/></svg>
    ${c.type === 'num' ? `<span class="cr br">${c.rank}${icon}</span>` : `<span class="lbl">${NAMES[k]}</span>`}
  </div>`;
}
const sample = (type, suit, rank) => ({ id: 'x', type, suit, rank });

function modal(inner, { dismiss = false } = {}) {
  const m = el(`<div class="modal"><div class="sheet">${inner}</div></div>`);
  const close = () => m.remove();
  if (dismiss) m.addEventListener('click', e => { if (e.target === m) close(); });
  document.body.append(m);
  return { m, close };
}
function screen(html) {
  document.querySelectorAll('.modal,.confetti').forEach(x => x.remove());
  app.innerHTML = html;
  return app.firstElementChild;
}

/* ------------------------------------------------------------------ home */
let run = 0; // increments whenever a game is abandoned so its async loop stops

function home() {
  run++;
  const saved = store.get('solo', null);
  const s = screen(`<div class="screen home">
    <div class="hero">
      <div class="logo-ship"><svg><use href="#i-dread"/></svg></div>
      <h1 class="title">GALLACTICA</h1>
      <p class="tag">Bid bold · Win tricks · Rule the stars</p>
      <div class="fan">${[sample('num', 'solar', 14), sample('fighter'), sample('dread'), sample('worm'), sample('num', 'void', 14)]
        .map((c, i) => cardHTML(c, '', `--i:${i}`)).join('')}</div>
    </div>
    <div class="stack">
      ${saved ? `<button class="btn teal" id="resume">Continue game <small>Round ${saved.round} of ${ROUNDS}</small></button>` : ''}
      <button class="btn primary" id="play">New game</button>
      <button class="btn ghost" id="rules">How to play</button>
    </div>
  </div>`);
  $('#play', s).onclick = setup;
  $('#rules', s).onclick = () => showRules();
  if (saved) $('#resume', s).onclick = () => startGame(saved);
}

function setup() {
  const cfg = store.get('cfg', { name: '', opp: 3, level: 'medium' });
  const s = screen(`<div class="screen">
    <div class="bar"><button class="iconbtn" id="back">‹</button><h2>New game</h2><span style="width:42px"></span></div>
    <div class="scroll"><div class="stack">
      <div class="panel"><p class="label">Your name</p><input type="text" id="name" maxlength="12" placeholder="Captain" value="${esc(cfg.name)}" autocomplete="off"></div>
      <div class="panel"><p class="label">Computer opponents</p>
        <div class="stepper"><button id="minus">−</button><b id="opp"></b><button id="plus">+</button></div>
        <p class="hint" id="opphint"></p></div>
      <div class="panel"><p class="label">Difficulty</p>
        <div class="seg" id="lvl">${Object.entries(LEVELS).map(([k, v]) => `<button data-l="${k}">${v}</button>`).join('')}</div>
        <p class="hint" id="lvlhint"></p></div>
    </div></div>
    <button class="btn primary" id="go" style="margin-top:14px">Launch</button>
  </div>`);
  const hints = {
    easy: 'Rookie captains. They bid on instinct and often play cards at random.',
    medium: 'Seasoned captains. They bid sensibly and play to hit their bid exactly.',
    hard: 'Ace captains. They track every card and simulate hundreds of outcomes before each move.',
  };
  const paint = () => {
    $('#opp', s).textContent = cfg.opp;
    $('#opphint', s).textContent = `${cfg.opp + 1} players at the table` + (handSize(10, cfg.opp + 1) < 10 ? ` · hands cap at ${handSize(10, cfg.opp + 1)} cards` : '');
    s.querySelectorAll('#lvl button').forEach(b => b.classList.toggle('on', b.dataset.l === cfg.level));
    $('#lvlhint', s).textContent = hints[cfg.level];
  };
  $('#minus', s).onclick = () => { cfg.opp = Math.max(1, cfg.opp - 1); paint(); };
  $('#plus', s).onclick = () => { cfg.opp = Math.min(7, cfg.opp + 1); paint(); };
  $('#lvl', s).onclick = e => { if (e.target.dataset.l) { cfg.level = e.target.dataset.l; paint(); } };
  $('#back', s).onclick = home;
  $('#go', s).onclick = () => {
    cfg.name = $('#name', s).value.trim();
    store.set('cfg', cfg);
    const n = cfg.opp + 1, order = CAPTAINS.slice().sort(() => Math.random() - 0.5);
    startGame({ n, level: cfg.level, names: [cfg.name || 'You', ...order.slice(0, cfg.opp)], round: 1, totals: Array(n).fill(0), history: [], dealer: Math.floor(Math.random() * n) });
  };
  paint();
}

/* ----------------------------------------------------------------- rules */
function showRules() {
  const row = (c, n, text) => `<div class="crow">${cardHTML(c)}<p>${text}</p><span class="n">${n}</span></div>`;
  const { m, close } = modal(`<h3>How to play</h3>
  <div class="scroll rules">
    <h4>The mission</h4>
    <p>Gallactica is played over <b>${ROUNDS} rounds</b>. In round 1 everyone gets 1 card, in round 2 two cards, and so on. Before each round, look at your hand and <b>bid exactly how many tricks you will win</b>. Everyone bids in secret and bids are revealed together. Hit your bid exactly to score — miss it and you lose points.</p>
    <h4>Playing a trick</h4>
    <ul><li>The leader plays a card, then everyone plays one card in turn.</li>
    <li>If a <b>number card</b> was led you must <b>follow its suit</b> if you can. If you can't, play anything.</li>
    <li><b>Special cards can always be played</b>, even when you could follow suit.</li>
    <li>Highest card of the led suit wins — unless someone plays <b>Void</b> (trump) or a special card.</li>
    <li>The winner of a trick leads the next one.</li></ul>
    <h4>The cards</h4>
    ${row(sample('num', 'solar', 14), '3 suits × 14', '<b>Solar, Nebula, Comet</b> — ordinary suits numbered 1–14.')}
    ${row(sample('num', 'void', 14), '14 cards', '<b>Void</b> — the trump suit. Any Void card beats every Solar, Nebula and Comet card.')}
    ${row(sample('fighter'), '× 5', '<b>Starfighter</b> — beats every number card. If several are played, the first one wins.')}
    ${row(sample('dread'), '× 1', '<b>Dreadnought</b> — the flagship. Beats Starfighters and all number cards.')}
    ${row(sample('sab'), '× 2', '<b>Saboteur</b> — beats number cards, loses to Starfighters… but if the Dreadnought is in the trick, the Saboteur destroys it and wins.')}
    ${row(sample('worm'), '× 1', '<b>Wormhole</b> — swallows every special card in the trick. The best number card wins instead (Void still trumps). No number cards? The Wormhole player wins.')}
    ${row(sample('drift'), '× 5', '<b>Drift</b> — engines off. Always loses (unless everyone drifts — then the first Drift wins).')}
    <h4>Scoring</h4>
    <ul><li><b>Bid made</b> (1 or more): <b class="pos">+20</b> per trick bid, plus bonuses.</li>
    <li><b>Bid missed</b>: <b class="neg">−10</b> for every trick over or under.</li>
    <li><b>Zero bid made</b>: <b class="pos">+10 × cards dealt</b>. Risky in late rounds, but lucrative.</li>
    <li><b>Zero bid missed</b>: <b class="neg">−10 × cards dealt</b>.</li></ul>
    <h4>Bonuses <span class="mut">(only if you make your bid)</span></h4>
    <ul><li>Capture a <b>14</b> of Solar, Nebula or Comet: <b>+10</b> each</li><li>Capture the <b>Void 14</b>: <b>+20</b></li>
    <li>Dreadnought captures a Starfighter: <b>+30</b> each</li><li>Saboteur destroys the Dreadnought: <b>+40</b></li></ul>
    <p class="mut">Highest total after round ${ROUNDS} commands the galaxy.</p>
  </div>
  <div class="foot"><button class="btn primary" id="ok">Got it</button></div>`, { dismiss: true });
  $('#ok', m).onclick = close;
}

/* ------------------------------------------------------------------ game */
class Cancelled extends Error {}
const SUIT_ORDER = Object.fromEntries(SUITS.map((s, i) => [s, i]));
const sortHand = h => h.sort((a, b) => (a.type === 'num' && b.type === 'num')
  ? SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit] || a.rank - b.rank
  : (a.type !== 'num') - (b.type !== 'num') || strength(a) - strength(b));

function seatAngle(p, n) {
  if (p === 0) return 90;
  const k = n - 1, i = p - 1, spread = Math.min(214, 62 * (k - 1));
  return k === 1 ? 270 : 270 - spread / 2 + (spread * i) / (k - 1);
}
const polar = (p, n, rx, ry) => { const a = (seatAngle(p, n) * Math.PI) / 180; return [50 + rx * Math.cos(a), 49 + ry * Math.sin(a)]; };
const centre = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

async function startGame(g) {
  const my = ++run, n = g.n;
  const check = () => { if (my !== run) throw new Cancelled(); };
  const wait = async ms => { await sleep(ms); check(); };
  store.set('solo', g);

  const root = screen(`<div class="game">
    <div class="topbar">
      <button class="iconbtn" id="quit" aria-label="Quit">✕</button>
      <div class="mid"><b id="rnd"></b><span>Void is trump</span></div>
      <button class="iconbtn" id="help" aria-label="Rules">?</button>
      <button class="iconbtn" id="scores" aria-label="Scoreboard">🏆</button>
    </div>
    <div class="table" id="table">
      ${Array.from({ length: n - 1 }, (_, i) => { const p = i + 1, [x, y] = polar(p, n, 41, 41);
        return `<div class="seat" id="seat${p}" style="left:${x}%;top:${y}%"><div class="av" style="--c:${COLORS[p]}">${esc(g.names[p][0])}</div><div class="nm">${esc(g.names[p])}</div><div class="chip" id="chip${p}">–</div></div>`; }).join('')}
      <div class="trick" id="trick"></div>
      <div class="toast" id="toast"></div>
    </div>
    <div class="mebar" id="seat0"><div class="nm">${esc(g.names[0])}<small id="tip"></small></div><div class="chip" id="chip0">–</div><div class="sc"><small>SCORE</small><span id="mysc">0</span></div></div>
    <div class="hand" id="hand"></div>
  </div>`);
  const table = $('#table'), trickEl = $('#trick'), handEl = $('#hand'), toastEl = $('#toast');
  let r = null, pending = null, selected = null;

  $('#quit').onclick = () => {
    const { m, close } = modal(`<h3>Leave the game?</h3><p class="sub">Your progress is saved — you can continue from the start of this round.</p>
      <div class="foot"><button class="btn ghost" id="stay">Keep playing</button><button class="btn danger" id="leave">Leave</button></div>`, { dismiss: true });
    $('#stay', m).onclick = close; $('#leave', m).onclick = home;
  };
  $('#help').onclick = showRules;
  $('#scores').onclick = () => scoreboard();

  /* ---- live scoreboard ---- */
  function scoreboard() {
    const order = g.names.map((_, p) => p).sort((a, b) => g.totals[b] - g.totals[a]);
    const live = r && r.bids[0] !== null;
    const { m, close } = modal(`<h3>Scoreboard</h3><p class="sub">Round ${Math.min(g.round, ROUNDS)} of ${ROUNDS} · ${LEVELS[g.level]}</p>
      <div class="scroll"><table class="t"><tr><th>Captain</th>${live ? '<th>Bid</th><th>Won</th>' : ''}<th>Total</th></tr>
      ${order.map((p, i) => `<tr class="${p === 0 ? 'me' : ''}" style="--i:${i}"><td><span class="rank r${i + 1}">${i + 1}</span>${esc(g.names[p])}</td>
        ${live ? `<td>${r.bids[p]}</td><td>${r.won[p]}</td>` : ''}<td>${g.totals[p]}</td></tr>`).join('')}</table>
      ${g.history.length ? `<p class="label" style="margin-top:18px">Round by round</p><div style="overflow-x:auto"><table class="t"><tr><th>Rnd</th>${g.names.map(nm => `<th>${esc(nm.slice(0, 6))}</th>`).join('')}</tr>
      ${g.history.map((h, i) => `<tr><td class="mut">${i + 1}</td>${h.map((x, p) => `<td class="${x.score >= 0 ? 'pos' : 'neg'}" style="font-size:13px">${signed(x.score)}<br><span class="mut" style="font-size:10.5px">${x.won}/${x.bid}</span></td>`).join('')}</tr>`).join('')}</table></div>` : ''}
      </div><div class="foot"><button class="btn primary" id="ok">Close</button></div>`, { dismiss: true });
    $('#ok', m).onclick = close;
  }

  /* ---- rendering helpers ---- */
  function chips(popAll = false) {
    for (let p = 0; p < n; p++) {
      const c = $('#chip' + p), b = r.bids[p];
      if (b === null) { c.textContent = '…'; c.className = 'chip'; continue; }
      c.textContent = `${r.won[p]} / ${b}`;
      const state = r.won[p] > b || (r.over && r.won[p] !== b) ? 'bust' : r.over ? 'hit' : 'set';
      c.className = `chip ${state}${popAll ? ' pop' : ''}`;
      if (popAll) c.style.animationDelay = p * 90 + 'ms';
    }
  }
  function turn(p) {
    for (let q = 0; q < n; q++) $('#seat' + q).classList.toggle('turn', q === p);
  }
  function renderHand(deal = false) {
    const hand = r.hands[0], k = hand.length, W = handEl.clientWidth;
    const cw = parseFloat(getComputedStyle(handEl).getPropertyValue('--cw')) || 68;
    const step = k > 1 ? Math.min(cw + 6, (W - cw - 36) / (k - 1)) : 0, x0 = (W - cw - step * (k - 1)) / 2;
    const legal = pending ? new Set(pending.legal.map(c => c.id)) : null;
    handEl.innerHTML = hand.map((c, i) => { const m = i - (k - 1) / 2;
      return cardHTML(c, (legal && !legal.has(c.id) ? 'dim ' : '') + (selected === c.id ? 'sel' : ''), `left:${x0 + i * step}px;--rot:${m * 2.4}deg;--dy:${m * m * 1.1}px;--i:${i};z-index:${i + 1}`); }).join('');
    handEl.classList.toggle('dealing', deal);
  }
  handEl.onclick = e => {
    const c = e.target.closest('.card');
    if (!c || !pending) return;
    const card = pending.legal.find(x => x.id === c.dataset.id);
    if (!card) { c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); tip('You must follow suit'); return; }
    if (selected === card.id) { const done = pending.resolve; pending = null; selected = null; done(card); return; }
    selected = card.id;
    handEl.querySelectorAll('.card').forEach(x => x.classList.toggle('sel', x.dataset.id === selected));
    tip('Tap again to play');
  };
  const tip = t => { $('#tip').textContent = t; };
  const humanCard = () => new Promise(resolve => { pending = { legal: r.legal(0), resolve }; selected = null; renderHand(); tip('Your turn — tap a card'); });
  function toast(title, sub = '', dur = 1200) {
    toastEl.innerHTML = `<b>${title}</b>${sub ? `<span>${sub}</span>` : ''}`;
    toastEl.style.setProperty('--dur', dur + 'ms');
    toastEl.classList.remove('show'); void toastEl.offsetWidth; toastEl.classList.add('show');
  }
  const onResize = () => { if (my === run && r) renderHand(); else if (my !== run) removeEventListener('resize', onResize); };
  addEventListener('resize', onResize);

  function askBid(max) {
    return new Promise(resolve => {
      const box = el(`<div class="bidbox panel"><h3>Place your bid</h3><p>How many tricks will you win?</p>
        <div class="bids">${Array.from({ length: max + 1 }, (_, i) => `<button data-b="${i}">${i}</button>`).join('')}</div></div>`);
      box.onclick = e => { if (e.target.dataset.b !== undefined) { box.remove(); resolve(+e.target.dataset.b); } };
      table.append(box);
    });
  }

  async function animatePlay(p, card, from) {
    const ring = n <= 3 ? [13, 15] : n <= 5 ? [19, 19] : [22, 21], [x, y] = polar(p, n, ring[0], ring[1]);
    const c = el(cardHTML(card, '', `left:${x}%;top:${y}%;rotate:${(Math.random() * 14 - 7).toFixed(1)}deg`));
    trickEl.append(c);
    const [tx, ty] = centre(c);
    await c.animate([{ transform: `translate(${from[0] - tx}px,${from[1] - ty}px) scale(${p === 0 ? 1.2 : 0.35})`, opacity: p === 0 ? 1 : 0.4 }, { transform: 'none', opacity: 1 }],
      { duration: 380 * SPEED, easing: 'cubic-bezier(.2,.8,.2,1)' }).finished;
    check();
  }
  async function sweep(winner) {
    const [tx, ty] = centre($('#seat' + winner));
    await Promise.all([...trickEl.children].map((c, i) => { const [cx, cy] = centre(c);
      return c.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${tx - cx}px,${ty - cy}px) scale(.2) rotate(40deg)`, opacity: 0 }],
        { duration: 430 * SPEED, delay: i * 25 * SPEED, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }).finished; }));
    trickEl.innerHTML = ''; trickEl.classList.remove('done');
    check();
  }
  function markWinning() {
    if (!r.trick.length) return;
    const idx = resolveTrick(r.trick).idx;
    [...trickEl.children].forEach((c, i) => c.classList.toggle('winning', i === idx));
  }

  /* ---- one round ---- */
  async function playRound() {
    const leader = (g.dealer + g.round) % n;
    r = Round.deal(n, g.round, leader);
    sortHand(r.hands[0]);
    $('#rnd').textContent = `Round ${g.round} / ${ROUNDS}`;
    $('#mysc').textContent = g.totals[0];
    trickEl.innerHTML = ''; tip(''); turn(-1); chips();
    renderHand(true);
    toast(`Round ${g.round}`, `${r.cards} card${r.cards > 1 ? 's' : ''} each · ${esc(g.names[leader])} lead${leader === 0 ? '' : 's'}`, 1500);
    await wait(1500 + r.cards * 70);
    handEl.classList.remove('dealing');

    const bids = Array(n).fill(null);
    const thinking = (async () => { for (let p = 1; p < n; p++) { bids[p] = chooseBid(r, p, g.level); await sleep(0); } })();
    bids[0] = await askBid(r.cards); check();
    await thinking; check();
    r.bids = bids;
    chips(true);
    toast('Bids revealed', `${bids.reduce((a, b) => a + b)} bid for ${r.cards} trick${r.cards > 1 ? 's' : ''}`, 1300);
    await wait(1400);

    while (!r.over) {
      const p = r.turn;
      turn(p);
      let card, from;
      if (p === 0) {
        card = await humanCard(); check();
        from = centre(handEl.querySelector(`[data-id="${card.id}"]`));
        tip('');
      } else {
        await wait(420 + Math.random() * 380);
        card = chooseCard(r, p, g.level);
        from = centre($('#seat' + p));
      }
      const plays = r.trick.concat({ p, card }), res = r.play(p, card);
      if (p === 0) renderHand();
      await animatePlay(p, card, from);
      if (!res) { markWinning(); continue; }
      turn(-1);
      const idx = plays.findIndex(t => t.p === res.winner);
      [...trickEl.children].forEach((c, i) => c.classList.toggle('winning', i === idx));
      trickEl.classList.add('done');
      const notes = { worm: 'Wormhole! Specials vanish', sabotage: 'Dreadnought sabotaged!', dread: 'Starfighters captured!' };
      const sub = [notes[res.note], res.bonus ? `Bonus +${res.bonus}` : ''].filter(Boolean).join(' · ');
      toast(res.winner === 0 ? 'You win the trick' : `${esc(g.names[res.winner])} wins the trick`, sub, sub ? 1500 : 1100);
      chips();
      await wait(sub ? 1500 : 1100);
      await sweep(res.winner);
    }
    turn(-1); chips();
    const row = g.names.map((_, p) => ({ bid: r.bids[p], won: r.won[p], bonus: r.won[p] === r.bids[p] ? r.bonus[p] : 0, score: r.score(p) }));
    g.history.push(row);
    row.forEach((x, p) => { g.totals[p] += x.score; });
    g.round++;
    if (g.round > ROUNDS) store.del('solo'); else store.set('solo', g);
    await wait(500);
    await roundSummary(row);
    $('#mysc').textContent = g.totals[0];
  }

  function roundSummary(row) {
    return new Promise(resolve => {
      const order = row.map((_, p) => p).sort((a, b) => g.totals[b] - g.totals[a]);
      const last = g.round > ROUNDS, me = row[0];
      const { m, close } = modal(`<h3>Round ${g.round - 1} complete</h3>
        <p class="sub">${me.bid === me.won ? `You made your bid! <b class="pos">${signed(me.score)}</b>` : `You missed your bid. <b class="neg">${signed(me.score)}</b>`}</p>
        <div class="scroll"><table class="t"><tr><th>Captain</th><th>Bid</th><th>Won</th><th>Bonus</th><th>Round</th><th>Total</th></tr>
        ${order.map((p, i) => { const x = row[p];
          return `<tr class="${p === 0 ? 'me' : ''}" style="--i:${i}"><td><span class="rank r${i + 1}">${i + 1}</span>${esc(g.names[p])}</td><td>${x.bid}</td><td>${x.won}</td><td class="mut">${x.bonus ? '+' + x.bonus : '–'}</td>
          <td class="${x.score >= 0 ? 'pos' : 'neg'}">${signed(x.score)}</td><td>${g.totals[p]}</td></tr>`; }).join('')}</table></div>
        <div class="foot"><button class="btn primary" id="next">${last ? 'Final results' : `Start round ${g.round}`}</button></div>`);
      $('#next', m).onclick = () => { close(); resolve(); };
    });
  }

  function finale() {
    const order = g.names.map((_, p) => p).sort((a, b) => g.totals[b] - g.totals[a]);
    const place = order.indexOf(0) + 1, won = place === 1;
    const { m } = modal(`<div class="trophy">${won ? '🏆' : place === 2 ? '🥈' : place === 3 ? '🥉' : '🚀'}</div>
      <h3>${won ? 'Victory! You rule the galaxy' : `${esc(g.names[order[0]])} wins`}</h3>
      <p class="sub">${won ? `You beat ${n - 1} ${LEVELS[g.level].toLowerCase()} captain${n > 2 ? 's' : ''}.` : `You finished ${place}${['th', 'st', 'nd', 'rd'][place] || 'th'} of ${n}.`}</p>
      <div class="scroll"><table class="t"><tr><th>Captain</th><th>Bids made</th><th>Total</th></tr>
      ${order.map((p, i) => `<tr class="${p === 0 ? 'me' : ''}" style="--i:${i}"><td><span class="rank r${i + 1}">${i + 1}</span>${esc(g.names[p])}</td>
        <td class="mut">${g.history.filter(h => h[p].bid === h[p].won).length}/${ROUNDS}</td><td>${g.totals[p]}</td></tr>`).join('')}</table></div>
      <div class="foot"><button class="btn ghost" id="hm">Home</button><button class="btn primary" id="again">Play again</button></div>`);
    $('#hm', m).onclick = home; $('#again', m).onclick = setup;
    if (won) for (let i = 0; i < 70; i++) {
      const c = el(`<i class="confetti" style="left:${Math.random() * 100}vw;background:${COLORS[i % COLORS.length]};animation-duration:${2 + Math.random() * 2.5}s;animation-delay:${Math.random() * 1.5}s;transform:rotate(${Math.random() * 360}deg)"></i>`);
      document.body.append(c);
    }
  }

  try {
    await wait(350);
    while (g.round <= ROUNDS) await playRound();
    finale();
  } catch (e) {
    if (!(e instanceof Cancelled)) throw e;
  }
}

home();
