# hedgeway-home

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/LilFannn/hedgeway-home/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/LilFannn/hedgeway-home/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**Hedgeway Home** — a timed hedge-maze game for make.fun's [Make the best maze game](https://make.fun/bounty/best-maze-game-20261212-1200) bounty. Guide Pip the fox through eight seeded hedge gardens: find the gold key, open the gold gate before the clock runs out, grab apples for bonus, dodge patrolling bees (a sting costs 5 seconds), and use portal rings to bend your route. The side map fills in as you explore; every run is timed, step-counted against par, and scored.

Controls: arrows / WASD walk, click a path to route there, Shift dashes, Space pulses the map, P pauses, M mutes, R retries the garden, N starts a new seeded run.

## Run it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server --directory game
# then open http://localhost:8000
```

Hand-in check (Node 22.18+):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
