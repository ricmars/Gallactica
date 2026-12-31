# Gallactica

A trick-taking card game of bids and starships, built for the phone browser.
Play solo against 1–7 computer captains at Easy, Medium or Hard difficulty, with a live scoreboard.

**Play:** https://ricmars.github.io/Gallactica/

## The game

Ten rounds; round *N* deals *N* cards each. Everyone secretly bids how many tricks they will win, then plays them out.
Hit your bid exactly to score; miss and lose points. Full rules are in the app under **How to play**.

| Card | Count | Effect |
| --- | --- | --- |
| Solar / Nebula / Comet | 3 × 14 | Ordinary suits; must follow the led suit |
| Void | 14 | Trump suit |
| Starfighter | 5 | Beats all number cards |
| Dreadnought | 1 | Beats Starfighters (+30 each captured) |
| Saboteur | 2 | Beats numbers, loses to Starfighters, destroys the Dreadnought (+40) |
| Wormhole | 1 | Cancels all specials in the trick; best number card wins |
| Drift | 5 | Always loses |

## Development

No dependencies — plain HTML, CSS and ES modules.

```sh
npm test        # rules-engine and AI tests
npm run serve   # http://localhost:8080  (add ?fast to speed up animations)
npm run build   # static site in dist/
```

Every push runs the tests, builds, and publishes `dist/` to the `gh-pages` branch via GitHub Actions
(`.github/workflows/deploy.yml`). GitHub Pages must be set to serve from the `gh-pages` branch
(Settings → Pages → Deploy from a branch → `gh-pages` / root).
