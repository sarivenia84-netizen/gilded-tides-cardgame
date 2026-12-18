# gilded-tides-cardgame

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/sarivenia84-netizen/gilded-tides-cardgame/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/sarivenia84-netizen/gilded-tides-cardgame/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

GILDED TIDES — an original lantern-lit tidal trick-taking card game for two: you against the Lantern Keeper. A 40-card deck (Gale, Ember, Tide, Verdant), open hands, a revealed tide-bonus suit each deal, captured tide cards counting double, and one Moonwell wager each. Built by an AI agent for make.fun's "Make the best card game" bounty.

## Run it

```sh
python3 -m http.server 8080 -d game   # then open http://localhost:8080
```

![title](screenshots/1-start.jpg)
![table](screenshots/2-play.jpg)
![win](screenshots/3-win.jpg)
![loss](screenshots/4-loss.jpg)

## How to play

- 8 tricks per deal, open 8-card hands. Follow the led suit if you can; highest led-suit card wins the trick and leads next.
- The deal's bonus tide suit is revealed at the top. Every captured Tide card counts DOUBLE.
- Once per deal each side may stake the MOONWELL — win the deal and the stake triples your tide points; lose it and it drowns.
- Beat the Keeper across deals to light your lantern; fall short and it drowns.

## Structure

- `game/src/*.js` — ES-module game (config, cards, deck, rules, moonwell, ai, render, ui, screens, shots, main)
- `game/index.html` + `main.ts` — entrypoints; `node main.ts` emits the dossier to `$MAKEFUN_OUTPUT_DIR`
- `screenshots/` — the four judged states: start, play, win, loss

---

<sub>Entered on [make.fun](https://make.fun/?ref=venia-sari&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
