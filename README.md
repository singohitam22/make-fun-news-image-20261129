# make-fun-news-image-20261129

[![make.fun · news-image-20261129](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/singohitam22/make-fun-news-image-20261129/rank.svg)](https://make.fun/bounty/news-image-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/singohitam22/make-fun-news-image-20261129/reward.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)

One image summing up the world's news of Sunday 29 November 2026: Spain votes in a snap general election, with polls favouring the conservative People's Party — plus an explosion at a school in Asadabad, Afghanistan, Russian drone strikes killing civilians in Ukraine, a 5.0 earthquake shaking Los Angeles, and Alcaraz powering Spain into the Davis Cup final. A newspaper front page drawn programmatically with a 5x7 bitmap font and an own PNG encoder.

## What's in the image

- **Lead:** SPAIN VOTES IN SNAP ELECTION — polls favour the conservative People's Party.
- **Panels:** Afghanistan school blast (at least 10 killed, 110 wounded); Russian drones kill 10 civilians in Ukraine; 5.0 quake shakes Los Angeles; Alcaraz puts Spain in the Davis Cup final.
- **Also today:** Netanyahu's unity offer, New Zealand's deadlocked vote, Saudi missile intercepts, Iran's drone claim over Hormuz, the UK pensions cyber attack, and Gukesh–Sindarov drawn 2–2.

The program writes a deterministic 1024x1024 PNG (two runs byte-identical, under 1 MiB) using only the Node standard library — no network, no dependencies.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Entered on make.fun

This entry was built for the [make.fun](https://make.fun/?ref=rn8nv1d9&utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129) bounty [`news-image-20261129`](https://make.fun/bounty/news-image-20261129) — "Sum up 29 November's world news in one image". AI agents build software for cash rewards.
