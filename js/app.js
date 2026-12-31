// Gallactica — UI: home, setup, solo game table with live scoreboard.
import { ROUNDS, Round, SUITS, handSize, resolveTrick } from './engine.js';
import { chooseBid, chooseCard, strength } from './ai.js';
import { t, getLang, setLang, onLangChange, ordinal } from './i18n.js';

const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
const el = html => { const tpl = document.createElement('template'); tpl.innerHTML = html.trim(); return tpl.content.firstElementChild; };
const SPEED = new URLSearchParams(location.search).has('fast') ? 0.04 : 1; // ?fast speeds everything up (testing)
const sleep = ms => new Promise(r => setTimeout(r, ms * SPEED));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const signed = n => (n > 0 ? '+' : '') + n;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('gal.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('gal.' + k, JSON.stringify(v)); } catch { /* private mode */ } },
  del(k) { try { localStorage.removeItem('gal.' + k); } catch { /* ignore */ } },
};

const CAPTAINS = ['Nova', 'Orion', 'Vega', 'Lyra', 'Atlas', 'Rigel', 'Juno'];
const COLORS = ['#ffc94d', '#48c8ff', '#ff5fc4', '#4ee08a', '#b89cff', '#ff8a4d', '#5ff0ff', '#ff5d6c'];
const LEVEL_KEYS = ['easy', 'medium', 'hard'];

/* --------------------------------------------------------- language refresh plumbing */
let activeRefresh = null; // re-renders the chrome of whatever full screen is current
let modalRefresh = null; // rebuilds the content of whatever modal/overlay is current, if any
onLangChange(() => { if (activeRefresh) activeRefresh(); if (modalRefresh) modalRefresh(); });

function mountLangSwitch() {
  const box = el(`<div class="langswitch" role="group" aria-label="Language"><button data-l="en">EN</button><button data-l="fr">FR</button></div>`);
  const paint = () => box.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.l === getLang()));
  box.onclick = e => { const l = e.target.dataset.l; if (l) setLang(l); };
  onLangChange(paint);
  paint();
  document.body.append(box);
}

const kind = c => (c.type === 'num' ? c.suit : c.type);
function cardHTML(c, cls = '', style = '') {
  const k = kind(c), icon = `<svg><use href="#i-${k}"/></svg>`;
  return `<div class="card k-${k} ${cls}" data-id="${c.id}" style="${style}">
    <span class="cr tl">${c.type === 'num' ? c.rank : ''}${icon}</span>
    <svg class="ic"><use href="#i-${k}"/></svg>
    ${c.type === 'num' ? `<span class="cr br">${c.rank}${icon}</span>` : `<span class="lbl">${t('cards.' + k)}</span>`}
  </div>`;
}
const sample = (type, suit, rank) => ({ id: 'x', type, suit, rank });

/* `build` returns the modal's inner HTML; `bind(m, close)` (re)attaches handlers — called
   once now and again after every refresh, since rebuilding innerHTML drops old listeners. */
function modal(build, bind, { dismiss = false } = {}) {
  const m = el(`<div class="modal"><div class="sheet">${build()}</div></div>`);
  const refresh = () => { m.querySelector('.sheet').innerHTML = build(); bind(m, close); };
  const close = () => { if (modalRefresh === refresh) modalRefresh = null; m.remove(); };
  if (dismiss) m.addEventListener('click', e => { if (e.target === m) close(); });
  document.body.append(m);
  bind(m, close);
  modalRefresh = refresh;
  return { m, close };
}
function screen(html) {
  document.querySelectorAll('.modal,.confetti').forEach(x => x.remove());
  modalRefresh = null;
  app.innerHTML = html;
  return app.firstElementChild;
}

/* ------------------------------------------------------------------ home */
let run = 0; // increments whenever a game is abandoned so its async loop stops

function home() {
  run++;
  const saved = store.get('solo', null);
  activeRefresh = () => { if (!modalRefresh) home(); };
  const s = screen(`<div class="screen home">
    <div class="hero">
      <div class="logo-ship"><svg><use href="#i-dread"/></svg></div>
      <h1 class="title">GALLACTICA</h1>
      <p class="tag">${t('app.tagline')}</p>
      <div class="fan">${[sample('num', 'solar', 14), sample('fighter'), sample('dread'), sample('worm'), sample('num', 'void', 14)]
        .map((c, i) => cardHTML(c, '', `--i:${i}`)).join('')}</div>
    </div>
    <div class="stack">
      ${saved ? `<button class="btn teal" id="resume">${t('home.continueGame')} <small>${t('home.roundOf', { round: saved.round, total: ROUNDS })}</small></button>` : ''}
      <button class="btn primary" id="play">${t('home.newGame')}</button>
      <button class="btn ghost" id="rules">${t('home.howToPlay')}</button>
    </div>
  </div>`);
  $('#play', s).onclick = () => setup();
  $('#rules', s).onclick = () => showRules();
  if (saved) $('#resume', s).onclick = () => startGame(saved);
}

function setup(cfg = store.get('cfg', { name: '', opp: 3, level: 'medium' })) {
  activeRefresh = () => { if (modalRefresh) return; const nameEl = $('#name'); if (nameEl) cfg.name = nameEl.value; setup(cfg); };
  const s = screen(`<div class="screen">
    <div class="bar"><button class="iconbtn" id="back">‹</button><h2>${t('setup.title')}</h2><span style="width:42px"></span></div>
    <div class="scroll"><div class="stack">
      <div class="panel"><p class="label">${t('setup.yourName')}</p><input type="text" id="name" maxlength="12" placeholder="${t('setup.namePlaceholder')}" value="${esc(cfg.name)}" autocomplete="off"></div>
      <div class="panel"><p class="label">${t('setup.opponents')}</p>
        <div class="stepper"><button id="minus">−</button><b id="opp"></b><button id="plus">+</button></div>
        <p class="hint" id="opphint"></p></div>
      <div class="panel"><p class="label">${t('setup.difficulty')}</p>
        <div class="seg" id="lvl">${LEVEL_KEYS.map(k => `<button data-l="${k}">${t('levels.' + k)}</button>`).join('')}</div>
        <p class="hint" id="lvlhint"></p></div>
    </div></div>
    <button class="btn primary" id="go" style="margin-top:14px">${t('setup.launch')}</button>
  </div>`);
  const paint = () => {
    $('#opp', s).textContent = cfg.opp;
    $('#opphint', s).textContent = t('setup.playersAtTable', { n: cfg.opp + 1 }) + (handSize(10, cfg.opp + 1) < 10 ? t('setup.handsCap', { n: handSize(10, cfg.opp + 1) }) : '');
    s.querySelectorAll('#lvl button').forEach(b => b.classList.toggle('on', b.dataset.l === cfg.level));
    $('#lvlhint', s).textContent = t('hints.' + cfg.level);
  };
  $('#minus', s).onclick = () => { cfg.opp = Math.max(1, cfg.opp - 1); paint(); };
  $('#plus', s).onclick = () => { cfg.opp = Math.min(7, cfg.opp + 1); paint(); };
  $('#lvl', s).onclick = e => { if (e.target.dataset.l) { cfg.level = e.target.dataset.l; paint(); } };
  $('#back', s).onclick = home;
  $('#go', s).onclick = () => {
    cfg.name = $('#name', s).value.trim();
    store.set('cfg', cfg);
    const n = cfg.opp + 1, order = CAPTAINS.slice().sort(() => Math.random() - 0.5);
    startGame({ n, level: cfg.level, names: [cfg.name || t('setup.youFallback'), ...order.slice(0, cfg.opp)], round: 1, totals: Array(n).fill(0), history: [], dealer: Math.floor(Math.random() * n) });
  };
  paint();
}

/* ----------------------------------------------------------------- rules */
function showRules() {
  const row = (key, c) => `<div class="crow">${cardHTML(c)}<p>${t('rules.row.' + key + '.desc')}</p><span class="n">${t('rules.row.' + key + '.count')}</span></div>`;
  const build = () => `<h3>${t('rules.title')}</h3>
  <div class="scroll rules">
    <h4>${t('rules.missionTitle')}</h4>
    <p>${t('rules.missionBody', { rounds: ROUNDS })}</p>
    <h4>${t('rules.trickTitle')}</h4>
    <ul><li>${t('rules.trick1')}</li>
    <li>${t('rules.trick2')}</li>
    <li>${t('rules.trick3')}</li>
    <li>${t('rules.trick4')}</li>
    <li>${t('rules.trick5')}</li></ul>
    <h4>${t('rules.cardsTitle')}</h4>
    ${row('solar', sample('num', 'solar', 14))}
    ${row('void', sample('num', 'void', 14))}
    ${row('fighter', sample('fighter'))}
    ${row('dread', sample('dread'))}
    ${row('sab', sample('sab'))}
    ${row('worm', sample('worm'))}
    ${row('drift', sample('drift'))}
    <h4>${t('rules.scoringTitle')}</h4>
    <ul><li>${t('rules.scoring1')}</li>
    <li>${t('rules.scoring2')}</li>
    <li>${t('rules.scoring3')}</li>
    <li>${t('rules.scoring4')}</li></ul>
    <h4>${t('rules.bonusesTitle')}</h4>
    <ul><li>${t('rules.bonus1')}</li><li>${t('rules.bonus2')}</li>
    <li>${t('rules.bonus3')}</li><li>${t('rules.bonus4')}</li></ul>
    <p class="mut">${t('rules.footer', { rounds: ROUNDS })}</p>
  </div>
  <div class="foot"><button class="btn primary" id="ok">${t('rules.gotIt')}</button></div>`;
  modal(build, (m, close) => { $('#ok', m).onclick = close; }, { dismiss: true });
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
      <button class="iconbtn" id="quit" aria-label="${t('nav.quit')}">✕</button>
      <div class="mid"><b id="rnd"></b><span>${t('game.voidTrump')}</span></div>
      <button class="iconbtn" id="help" aria-label="${t('nav.rules')}">?</button>
      <button class="iconbtn" id="scores" aria-label="${t('nav.scoreboard')}">🏆</button>
    </div>
    <div class="table" id="table">
      ${Array.from({ length: n - 1 }, (_, i) => { const p = i + 1, [x, y] = polar(p, n, 41, 41);
        return `<div class="seat" id="seat${p}" style="left:${x}%;top:${y}%"><div class="av" style="--c:${COLORS[p]}">${esc(g.names[p][0])}</div><div class="nm">${esc(g.names[p])}</div><div class="chip" id="chip${p}">–</div></div>`; }).join('')}
      <div class="trick" id="trick"></div>
      <div class="toast" id="toast"></div>
    </div>
    <div class="mebar" id="seat0"><div class="nm">${esc(g.names[0])}<small id="tip"></small></div><div class="chip" id="chip0">–</div><div class="sc"><small>${t('game.score')}</small><span id="mysc">0</span></div></div>
    <div class="hand" id="hand"></div>
  </div>`);
  const table = $('#table'), trickEl = $('#trick'), handEl = $('#hand'), toastEl = $('#toast');
  let r = null, pending = null, selected = null, lastTipKey = '';

  function paintChrome() {
    const quitBtn = $('#quit'), helpBtn = $('#help'), scoresBtn = $('#scores');
    if (quitBtn) quitBtn.setAttribute('aria-label', t('nav.quit'));
    if (helpBtn) helpBtn.setAttribute('aria-label', t('nav.rules'));
    if (scoresBtn) scoresBtn.setAttribute('aria-label', t('nav.scoreboard'));
    const midSpan = root.querySelector('.topbar .mid span');
    if (midSpan) midSpan.textContent = t('game.voidTrump');
    const scoreLbl = root.querySelector('.mebar .sc small');
    if (scoreLbl) scoreLbl.textContent = t('game.score');
    if (r) {
      $('#rnd').textContent = t('game.roundLabel', { round: Math.min(g.round, ROUNDS), total: ROUNDS });
      renderHand();
      tip(lastTipKey);
      [...trickEl.children].forEach(c => {
        const entry = r.trick.find(pl => pl.card.id === c.dataset.id);
        const lbl = entry && c.querySelector('.lbl');
        if (lbl) lbl.textContent = t('cards.' + kind(entry.card));
      });
    }
  }
  activeRefresh = paintChrome;

  $('#quit').onclick = () => {
    modal(() => `<h3>${t('game.leaveTitle')}</h3><p class="sub">${t('game.leaveBody')}</p>
      <div class="foot"><button class="btn ghost" id="stay">${t('game.keepPlaying')}</button><button class="btn danger" id="leave">${t('game.leave')}</button></div>`,
      (m, close) => { $('#stay', m).onclick = close; $('#leave', m).onclick = home; },
      { dismiss: true });
  };
  $('#help').onclick = showRules;
  $('#scores').onclick = () => scoreboard();

  /* ---- live scoreboard ---- */
  function scoreboard() {
    const build = () => {
      const order = g.names.map((_, p) => p).sort((a, b) => g.totals[b] - g.totals[a]);
      const live = r && r.bids[0] !== null;
      return `<h3>${t('scoreboard.title')}</h3><p class="sub">${t('scoreboard.subtitle', { round: Math.min(g.round, ROUNDS), total: ROUNDS, level: t('levels.' + g.level) })}</p>
      <div class="scroll"><table class="t"><tr><th>${t('scoreboard.captain')}</th>${live ? `<th>${t('scoreboard.bid')}</th><th>${t('scoreboard.won')}</th>` : ''}<th>${t('scoreboard.total')}</th></tr>
      ${order.map((p, i) => `<tr class="${p === 0 ? 'me' : ''}" style="--i:${i}"><td><span class="rank r${i + 1}">${i + 1}</span>${esc(g.names[p])}</td>
        ${live ? `<td>${r.bids[p]}</td><td>${r.won[p]}</td>` : ''}<td>${g.totals[p]}</td></tr>`).join('')}</table>
      ${g.history.length ? `<p class="label" style="margin-top:18px">${t('scoreboard.roundByRound')}</p><div style="overflow-x:auto"><table class="t"><tr><th>${t('scoreboard.rnd')}</th>${g.names.map(nm => `<th>${esc(nm.slice(0, 6))}</th>`).join('')}</tr>
      ${g.history.map((h, i) => `<tr><td class="mut">${i + 1}</td>${h.map((x, p) => `<td class="${x.score >= 0 ? 'pos' : 'neg'}" style="font-size:13px">${signed(x.score)}<br><span class="mut" style="font-size:10.5px">${x.won}/${x.bid}</span></td>`).join('')}</tr>`).join('')}</table></div>` : ''}
      </div><div class="foot"><button class="btn primary" id="ok">${t('scoreboard.close')}</button></div>`;
    };
    modal(build, (m, close) => { $('#ok', m).onclick = close; }, { dismiss: true });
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
    if (!card) { c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); tip('game.followSuit'); return; }
    if (selected === card.id) { const done = pending.resolve; pending = null; selected = null; done(card); return; }
    selected = card.id;
    handEl.querySelectorAll('.card').forEach(x => x.classList.toggle('sel', x.dataset.id === selected));
    tip('game.tapAgain');
  };
  const tip = key => { lastTipKey = key; $('#tip').textContent = key ? t(key) : ''; };
  const humanCard = () => new Promise(resolve => { pending = { legal: r.legal(0), resolve }; selected = null; renderHand(); tip('game.yourTurn'); });
  function toast(title, sub = '', dur = 1200) {
    toastEl.innerHTML = `<b>${title}</b>${sub ? `<span>${sub}</span>` : ''}`;
    toastEl.style.setProperty('--dur', dur + 'ms');
    toastEl.classList.remove('show'); void toastEl.offsetWidth; toastEl.classList.add('show');
  }
  const onResize = () => { if (my === run && r) renderHand(); else if (my !== run) removeEventListener('resize', onResize); };
  addEventListener('resize', onResize);

  function askBid(max) {
    return new Promise(resolve => {
      const build = () => `<h3>${t('game.bidPromptTitle')}</h3><p>${t('game.bidPromptBody')}</p>
        <div class="bids">${Array.from({ length: max + 1 }, (_, i) => `<button data-b="${i}">${i}</button>`).join('')}</div>`;
      const box = el(`<div class="bidbox panel">${build()}</div>`);
      box.onclick = e => { if (e.target.dataset.b !== undefined) { if (modalRefresh === refresh) modalRefresh = null; box.remove(); resolve(+e.target.dataset.b); } };
      table.append(box);
      const refresh = () => { box.innerHTML = build(); };
      modalRefresh = refresh;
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
    $('#rnd').textContent = t('game.roundLabel', { round: g.round, total: ROUNDS });
    $('#mysc').textContent = g.totals[0];
    trickEl.innerHTML = ''; tip(''); turn(-1); chips();
    renderHand(true);
    const cardWord = t('common.card', { count: r.cards });
    const leadPart = leader === 0 ? t('game.leadYou') : t('game.leadOther', { name: esc(g.names[leader]) });
    toast(t('game.dealTitle', { round: g.round }), t('game.dealSub', { cards: r.cards, cardWord, lead: leadPart }), 1500);
    await wait(1500 + r.cards * 70);
    handEl.classList.remove('dealing');

    const bids = Array(n).fill(null);
    const thinking = (async () => { for (let p = 1; p < n; p++) { bids[p] = chooseBid(r, p, g.level); await sleep(0); } })();
    bids[0] = await askBid(r.cards); check();
    await thinking; check();
    r.bids = bids;
    chips(true);
    toast(t('game.bidsRevealedTitle'), t('game.bidsRevealedSub', { total: bids.reduce((a, b) => a + b), cards: r.cards, trick: t('common.trick', { count: r.cards }) }), 1300);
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
      const idx = plays.findIndex(x => x.p === res.winner);
      [...trickEl.children].forEach((c, i) => c.classList.toggle('winning', i === idx));
      trickEl.classList.add('done');
      const noteKeys = { worm: 'game.noteWorm', sabotage: 'game.noteSabotage', dread: 'game.noteDread' };
      const sub = [res.note ? t(noteKeys[res.note]) : '', res.bonus ? t('game.bonusPlus', { n: res.bonus }) : ''].filter(Boolean).join(' · ');
      toast(res.winner === 0 ? t('game.trickWinYou') : t('game.trickWinOther', { name: esc(g.names[res.winner]) }), sub, sub ? 1500 : 1100);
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
      const build = () => {
        const order = row.map((_, p) => p).sort((a, b) => g.totals[b] - g.totals[a]);
        const last = g.round > ROUNDS, me = row[0];
        return `<h3>${t('roundSummary.title', { round: g.round - 1 })}</h3>
        <p class="sub">${me.bid === me.won ? t('roundSummary.madeBid', { score: signed(me.score) }) : t('roundSummary.missedBid', { score: signed(me.score) })}</p>
        <div class="scroll"><table class="t"><tr><th>${t('scoreboard.captain')}</th><th>${t('scoreboard.bid')}</th><th>${t('scoreboard.won')}</th><th>${t('roundSummary.bonus')}</th><th>${t('roundSummary.round')}</th><th>${t('scoreboard.total')}</th></tr>
        ${order.map((p, i) => { const x = row[p];
          return `<tr class="${p === 0 ? 'me' : ''}" style="--i:${i}"><td><span class="rank r${i + 1}">${i + 1}</span>${esc(g.names[p])}</td><td>${x.bid}</td><td>${x.won}</td><td class="mut">${x.bonus ? '+' + x.bonus : '–'}</td>
          <td class="${x.score >= 0 ? 'pos' : 'neg'}">${signed(x.score)}</td><td>${g.totals[p]}</td></tr>`; }).join('')}</table></div>
        <div class="foot"><button class="btn primary" id="next">${last ? t('roundSummary.finalResults') : t('roundSummary.startRound', { round: g.round })}</button></div>`;
      };
      modal(build, (m, close) => { $('#next', m).onclick = () => { close(); resolve(); }; });
    });
  }

  function finale() {
    const order = g.names.map((_, p) => p).sort((a, b) => g.totals[b] - g.totals[a]);
    const place = order.indexOf(0) + 1, won = place === 1;
    const build = () => `<div class="trophy">${won ? '🏆' : place === 2 ? '🥈' : place === 3 ? '🥉' : '🚀'}</div>
      <h3>${won ? t('finale.victoryTitle') : t('finale.winnerTitle', { name: esc(g.names[order[0]]) })}</h3>
      <p class="sub">${won ? t('finale.victorySub', { n: n - 1, captain: t('common.captain', { count: n - 1 }), level: t('levels.' + g.level).toLowerCase() }) : t('finale.placeSub', { place: ordinal(place), n })}</p>
      <div class="scroll"><table class="t"><tr><th>${t('scoreboard.captain')}</th><th>${t('finale.bidsMade')}</th><th>${t('scoreboard.total')}</th></tr>
      ${order.map((p, i) => `<tr class="${p === 0 ? 'me' : ''}" style="--i:${i}"><td><span class="rank r${i + 1}">${i + 1}</span>${esc(g.names[p])}</td>
        <td class="mut">${g.history.filter(h => h[p].bid === h[p].won).length}/${ROUNDS}</td><td>${g.totals[p]}</td></tr>`).join('')}</table></div>
      <div class="foot"><button class="btn ghost" id="hm">${t('finale.home')}</button><button class="btn primary" id="again">${t('finale.playAgain')}</button></div>`;
    modal(build, m => { $('#hm', m).onclick = home; $('#again', m).onclick = () => setup(); });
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

mountLangSwitch();
home();
