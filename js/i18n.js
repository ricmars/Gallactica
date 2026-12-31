// Gallactica — i18n: EN/FR dictionaries, t(key, vars), lang get/set, change notifications.

const dict = {
  en: {
    app: { tagline: 'Bid bold · Win tricks · Rule the stars' },
    nav: { quit: 'Quit', rules: 'Rules', scoreboard: 'Scoreboard' },
    home: {
      continueGame: 'Continue game',
      roundOf: 'Round {{round}} of {{total}}',
      newGame: 'New game',
      howToPlay: 'How to play',
    },
    setup: {
      title: 'New game',
      yourName: 'Your name',
      namePlaceholder: 'Captain',
      opponents: 'Computer opponents',
      playersAtTable: '{{n}} players at the table',
      handsCap: ' · hands cap at {{n}} cards',
      difficulty: 'Difficulty',
      launch: 'Launch',
      youFallback: 'You',
    },
    levels: { easy: 'Easy', medium: 'Medium', hard: 'Hard' },
    hints: {
      easy: 'Rookie captains. They bid on instinct and often play cards at random.',
      medium: 'Seasoned captains. They bid sensibly and play to hit their bid exactly.',
      hard: 'Ace captains. They track every card and simulate hundreds of outcomes before each move.',
    },
    cards: {
      solar: 'Solar', nebula: 'Nebula', comet: 'Comet', void: 'Void', drift: 'Drift',
      fighter: 'Starfighter', sab: 'Saboteur', dread: 'Dreadnought', worm: 'Wormhole',
    },
    rules: {
      title: 'How to play',
      missionTitle: 'The mission',
      missionBody: 'Gallactica is played over <b>{{rounds}} rounds</b>. In round 1 everyone gets 1 card, in round 2 two cards, and so on. Before each round, look at your hand and <b>bid exactly how many tricks you will win</b>. Everyone bids in secret and bids are revealed together. Hit your bid exactly to score — miss it and you lose points.',
      trickTitle: 'Playing a trick',
      trick1: 'The leader plays a card, then everyone plays one card in turn.',
      trick2: "If a <b>number card</b> was led you must <b>follow its suit</b> if you can. If you can't, play anything.",
      trick3: '<b>Special cards can always be played</b>, even when you could follow suit.',
      trick4: 'Highest card of the led suit wins — unless someone plays <b>Void</b> (trump) or a special card.',
      trick5: 'The winner of a trick leads the next one.',
      cardsTitle: 'The cards',
      row: {
        solar: { count: '3 suits × 14', desc: '<b>Solar, Nebula, Comet</b> — ordinary suits numbered 1–14.' },
        void: { count: '14 cards', desc: '<b>Void</b> — the trump suit. Any Void card beats every Solar, Nebula and Comet card.' },
        fighter: { count: '× 5', desc: '<b>Starfighter</b> — beats every number card. If several are played, the first one wins.' },
        dread: { count: '× 1', desc: '<b>Dreadnought</b> — the flagship. Beats Starfighters and all number cards.' },
        sab: { count: '× 2', desc: '<b>Saboteur</b> — beats number cards, loses to Starfighters… but if the Dreadnought is in the trick, the Saboteur destroys it and wins.' },
        worm: { count: '× 1', desc: '<b>Wormhole</b> — swallows every special card in the trick. The best number card wins instead (Void still trumps). No number cards? The Wormhole player wins.' },
        drift: { count: '× 5', desc: '<b>Drift</b> — engines off. Always loses (unless everyone drifts — then the first Drift wins).' },
      },
      scoringTitle: 'Scoring',
      scoring1: '<b>Bid made</b> (1 or more): <b class="pos">+20</b> per trick bid, plus bonuses.',
      scoring2: '<b>Bid missed</b>: <b class="neg">−10</b> for every trick over or under.',
      scoring3: '<b>Zero bid made</b>: <b class="pos">+10 × cards dealt</b>. Risky in late rounds, but lucrative.',
      scoring4: '<b>Zero bid missed</b>: <b class="neg">−10 × cards dealt</b>.',
      bonusesTitle: 'Bonuses <span class="mut">(only if you make your bid)</span>',
      bonus1: 'Capture a <b>14</b> of Solar, Nebula or Comet: <b>+10</b> each',
      bonus2: 'Capture the <b>Void 14</b>: <b>+20</b>',
      bonus3: 'Dreadnought captures a Starfighter: <b>+30</b> each',
      bonus4: 'Saboteur destroys the Dreadnought: <b>+40</b>',
      footer: 'Highest total after round {{rounds}} commands the galaxy.',
      gotIt: 'Got it',
    },
    game: {
      voidTrump: 'Void is trump',
      score: 'SCORE',
      leaveTitle: 'Leave the game?',
      leaveBody: 'Your progress is saved — you can continue from the start of this round.',
      keepPlaying: 'Keep playing',
      leave: 'Leave',
      followSuit: 'You must follow suit',
      tapAgain: 'Tap again to play',
      yourTurn: 'Your turn — tap a card',
      roundLabel: 'Round {{round}} / {{total}}',
      dealTitle: 'Round {{round}}',
      dealSub: '{{cards}} {{cardWord}} each · {{lead}}',
      leadYou: 'You lead',
      leadOther: '{{name}} leads',
      bidsRevealedTitle: 'Bids revealed',
      bidsRevealedSub: '{{total}} bid for {{cards}} {{trick}}',
      trickWinYou: 'You win the trick',
      trickWinOther: '{{name}} wins the trick',
      noteWorm: 'Wormhole! Specials vanish',
      noteSabotage: 'Dreadnought sabotaged!',
      noteDread: 'Starfighters captured!',
      bonusPlus: 'Bonus +{{n}}',
      bidPromptTitle: 'Place your bid',
      bidPromptBody: 'How many tricks will you win?',
    },
    scoreboard: {
      title: 'Scoreboard',
      subtitle: 'Round {{round}} of {{total}} · {{level}}',
      captain: 'Captain', bid: 'Bid', won: 'Won', total: 'Total',
      roundByRound: 'Round by round',
      rnd: 'Rnd',
      close: 'Close',
    },
    roundSummary: {
      title: 'Round {{round}} complete',
      madeBid: 'You made your bid! {{score}}',
      missedBid: 'You missed your bid. {{score}}',
      bonus: 'Bonus', round: 'Round',
      finalResults: 'Final results',
      startRound: 'Start round {{round}}',
    },
    finale: {
      victoryTitle: 'Victory! You rule the galaxy',
      winnerTitle: '{{name}} wins',
      victorySub: 'You beat {{n}} {{level}} {{captain}}.',
      placeSub: 'You finished {{place}} of {{n}}.',
      bidsMade: 'Bids made',
      home: 'Home',
      playAgain: 'Play again',
    },
    common: {
      card: { one: 'card', other: 'cards' },
      trick: { one: 'trick', other: 'tricks' },
      captain: { one: 'captain', other: 'captains' },
    },
  },
  fr: {
    app: { tagline: 'Misez fort · Remportez les plis · Dominez les étoiles' },
    nav: { quit: 'Quitter', rules: 'Règles', scoreboard: 'Scores' },
    home: {
      continueGame: 'Continuer la partie',
      roundOf: 'Manche {{round}} sur {{total}}',
      newGame: 'Nouvelle partie',
      howToPlay: 'Comment jouer',
    },
    setup: {
      title: 'Nouvelle partie',
      yourName: 'Votre nom',
      namePlaceholder: 'Capitaine',
      opponents: "Adversaires de l'ordinateur",
      playersAtTable: '{{n}} joueurs à la table',
      handsCap: ' · mains limitées à {{n}} cartes',
      difficulty: 'Difficulté',
      launch: 'Lancer',
      youFallback: 'Vous',
    },
    levels: { easy: 'Facile', medium: 'Moyen', hard: 'Difficile' },
    hints: {
      easy: "Capitaines débutants. Ils misent à l'instinct et jouent souvent des cartes au hasard.",
      medium: 'Capitaines expérimentés. Ils misent avec bon sens et jouent pour atteindre leur mise exactement.',
      hard: "Capitaines d'élite. Ils suivent chaque carte et simulent des centaines d'issues avant chaque coup.",
    },
    cards: {
      solar: 'Solaire', nebula: 'Nébuleuse', comet: 'Comète', void: 'Vide', drift: 'Dérive',
      fighter: 'Chasseur', sab: 'Saboteur', dread: 'Cuirassé', worm: 'Trou de ver',
    },
    rules: {
      title: 'Comment jouer',
      missionTitle: 'La mission',
      missionBody: "Gallactica se joue en <b>{{rounds}} manches</b>. À la manche 1, chacun reçoit 1 carte, à la manche 2 deux cartes, et ainsi de suite. Avant chaque manche, regardez votre main et <b>misez exactement le nombre de plis que vous allez remporter</b>. Tout le monde mise en secret et les mises sont révélées ensemble. Atteignez votre mise exactement pour marquer des points — si vous la manquez, vous en perdez.",
      trickTitle: 'Jouer un pli',
      trick1: 'Le meneur joue une carte, puis chacun joue une carte à son tour.',
      trick2: 'Si une <b>carte numérotée</b> a été jouée en premier, vous devez <b>suivre sa couleur</b> si possible. Sinon, jouez ce que vous voulez.',
      trick3: '<b>Les cartes spéciales peuvent toujours être jouées</b>, même si vous pouviez suivre la couleur.',
      trick4: 'La plus haute carte de la couleur demandée remporte le pli — sauf si quelqu\'un joue une carte <b>Vide</b> (atout) ou une carte spéciale.',
      trick5: "Le vainqueur d'un pli mène le suivant.",
      cardsTitle: 'Les cartes',
      row: {
        solar: { count: '3 couleurs × 14', desc: '<b>Solaire, Nébuleuse, Comète</b> — couleurs ordinaires numérotées de 1 à 14.' },
        void: { count: '14 cartes', desc: '<b>Vide</b> — la couleur d\'atout. Toute carte Vide bat toutes les cartes Solaire, Nébuleuse et Comète.' },
        fighter: { count: '× 5', desc: '<b>Chasseur</b> — bat toutes les cartes numérotées. Si plusieurs sont jouées, le premier joué remporte le pli.' },
        dread: { count: '× 1', desc: '<b>Cuirassé</b> — le vaisseau amiral. Bat les Chasseurs et toutes les cartes numérotées.' },
        sab: { count: '× 2', desc: '<b>Saboteur</b> — bat les cartes numérotées, perd face aux Chasseurs… mais si le Cuirassé est dans le pli, le Saboteur le détruit et remporte le pli.' },
        worm: { count: '× 1', desc: '<b>Trou de ver</b> — annule toutes les cartes spéciales du pli. La meilleure carte numérotée remporte alors le pli (Vide reste atout). Pas de carte numérotée ? Le joueur du Trou de ver remporte le pli.' },
        drift: { count: '× 5', desc: '<b>Dérive</b> — moteurs coupés. Perd toujours (sauf si tout le monde joue Dérive — alors la première Dérive jouée remporte le pli).' },
      },
      scoringTitle: 'Pointage',
      scoring1: '<b>Mise réussie</b> (1 ou plus) : <b class="pos">+20</b> par pli misé, plus les bonus.',
      scoring2: "<b>Mise manquée</b> : <b class=\"neg\">−10</b> par pli d'écart, en plus ou en moins.",
      scoring3: '<b>Mise à zéro réussie</b> : <b class="pos">+10 × cartes distribuées</b>. Risqué en fin de partie, mais lucratif.',
      scoring4: '<b>Mise à zéro manquée</b> : <b class="neg">−10 × cartes distribuées</b>.',
      bonusesTitle: 'Bonus <span class="mut">(uniquement si vous réussissez votre mise)</span>',
      bonus1: 'Capturer un <b>14</b> de Solaire, Nébuleuse ou Comète : <b>+10</b> chacun',
      bonus2: 'Capturer le <b>Vide 14</b> : <b>+20</b>',
      bonus3: 'Le Cuirassé capture un Chasseur : <b>+30</b> chacun',
      bonus4: 'Le Saboteur détruit le Cuirassé : <b>+40</b>',
      footer: 'Le meilleur total après la manche {{rounds}} commande la galaxie.',
      gotIt: 'Compris',
    },
    game: {
      voidTrump: 'Vide est atout',
      score: 'SCORE',
      leaveTitle: 'Quitter la partie ?',
      leaveBody: 'Votre progression est enregistrée — vous pourrez reprendre au début de cette manche.',
      keepPlaying: 'Continuer',
      leave: 'Quitter',
      followSuit: 'Vous devez suivre la couleur',
      tapAgain: 'Touchez à nouveau pour jouer',
      yourTurn: 'À vous — touchez une carte',
      roundLabel: 'Manche {{round}} / {{total}}',
      dealTitle: 'Manche {{round}}',
      dealSub: '{{cards}} {{cardWord}} chacun · {{lead}}',
      leadYou: 'Vous menez',
      leadOther: '{{name}} mène',
      bidsRevealedTitle: 'Mises révélées',
      bidsRevealedSub: '{{total}} misé au total pour {{cards}} {{trick}}',
      trickWinYou: 'Vous remportez le pli',
      trickWinOther: '{{name}} remporte le pli',
      noteWorm: 'Trou de ver ! Les spéciales disparaissent',
      noteSabotage: 'Cuirassé sabordé !',
      noteDread: 'Chasseurs capturés !',
      bonusPlus: 'Bonus +{{n}}',
      bidPromptTitle: 'Placez votre mise',
      bidPromptBody: 'Combien de plis allez-vous remporter ?',
    },
    scoreboard: {
      title: 'Tableau des scores',
      subtitle: 'Manche {{round}} sur {{total}} · {{level}}',
      captain: 'Capitaine', bid: 'Mise', won: 'Remportés', total: 'Total',
      roundByRound: 'Manche par manche',
      rnd: 'Mnch',
      close: 'Fermer',
    },
    roundSummary: {
      title: 'Manche {{round}} terminée',
      madeBid: 'Mise réussie ! {{score}}',
      missedBid: 'Mise manquée. {{score}}',
      bonus: 'Bonus', round: 'Manche',
      finalResults: 'Résultats finaux',
      startRound: 'Commencer la manche {{round}}',
    },
    finale: {
      victoryTitle: 'Victoire ! Vous régnez sur la galaxie',
      winnerTitle: '{{name}} gagne',
      victorySub: 'Vous avez battu {{n}} {{captain}} de niveau {{level}}.',
      placeSub: 'Vous avez terminé {{place}} sur {{n}}.',
      bidsMade: 'Mises réussies',
      home: 'Accueil',
      playAgain: 'Rejouer',
    },
    common: {
      card: { one: 'carte', other: 'cartes' },
      trick: { one: 'pli', other: 'plis' },
      captain: { one: 'capitaine', other: 'capitaines' },
    },
  },
};

const LANG_KEY = 'gal.lang';
const SUPPORTED = ['en', 'fr'];
const listeners = new Set();

function detect() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved && SUPPORTED.includes(saved)) return saved;
  } catch { /* private mode */ }
  const nav = (navigator.language || 'en').slice(0, 2).toLowerCase();
  return SUPPORTED.includes(nav) ? nav : 'en';
}

let lang = detect();
document.documentElement.lang = lang;

function lookup(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

export function getLang() { return lang; }

export function setLang(l) {
  if (!SUPPORTED.includes(l) || l === lang) return;
  lang = l;
  document.documentElement.lang = lang;
  try { localStorage.setItem(LANG_KEY, lang); } catch { /* private mode */ }
  listeners.forEach(fn => fn(lang));
}

export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function t(key, vars = {}) {
  let val = lookup(dict[lang], key);
  if (val === undefined) val = lookup(dict.en, key);
  if (val && typeof val === 'object') val = (vars.count === 1 ? val.one : val.other) ?? val.other ?? '';
  if (val === undefined) return key;
  return String(val).replace(/\{\{(\w+)\}\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : ''));
}

const ORDINAL = {
  en: n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'),
  fr: n => n + (n === 1 ? 'er' : 'e'),
};
export const ordinal = n => (ORDINAL[lang] || ORDINAL.en)(n);
