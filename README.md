[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000) [![rank](https://make.fun/badge/best-arcade-game-20261201-2000/cosmiklispos-design/starshard-harvest-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000) [![reward](https://make.fun/badge/best-arcade-game-20261201-2000/cosmiklispos-design/starshard-harvest-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# Starshard Harvest

A complete neon arcade game for the [make.fun bounty](https://make.fun/bounty/best-arcade-game-20261201-2000): pilot a harvester ship through waves of spiker drones, blast them out of the sky, and catch the falling starshards they leave behind. Shards build a combo multiplier; gunners shoot back; three lives stand between you and game over. Original art, sounds and names — everything drawn and synthesised in code, no assets, no network.

## How to play

- **Arrow keys / A,D or mouse** — steer the ship
- **Space (hold) or click** — fire bolts
- **P / Esc** — pause

Catch green starshards for +50 and a growing combo. Darts are worth 100, weaving spikers 100, gunners 150 — and gunners take three hits. Clear a wave for a bonus and the next wave comes faster, with more of them. An enemy that slips past the bottom costs a life.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Static files only: `game/index.html` opens in desktop Chrome and plays with no network request.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
