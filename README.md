# Kids Keyboard Adventure

A playful keyboard-learning game for children aged 3–10, guided by **KeyBot**, a robot who talks, cheers and wears whatever the child buys in the Robot Shop.

- **Learn:** Meet Your Keyboard (every key, aloud), Find the Key (Easy / Medium / Advanced), Alphabet Adventure (A–Z picture cards), Number Keyboard (find, count, missing numbers, how many, big numbers), Memory Challenge.
- **Play:** Falling Letters, Bubble Pop, Letter Catcher (slow / medium / fast), Word Builder, Treasure Hunt. Word Adventure has six islands of words.
- **Type:** Typing Challenge from single letters to sentences, with live accuracy and words per minute.
- **Smart Difficulty:** 90%+ moves up, 70–89% stays, under 70% steps down and turns hints on. A level unlocks the next one at 70%. Missed keys come back more often.
- **Rewards:** stars, coins, 12 badges, trophies, robot colours and accessories, game worlds, treasure chests, three daily challenges.
- **Parent Dashboard:** behind a maths question. Learning time, lessons, level, accuracy, typing speed, hardest keys, charts, history, export and reset.
- **Private:** no accounts, no network calls for data, no analytics. Progress lives in localStorage.
- **Accessible:** physical and on-screen keyboards, Esc to pause, focus rings, screen-reader labels and live regions, high contrast, dark mode, less movement, separate music / effects / voice controls.

## Lesson map (Start learning)

`src/lib/lessons.ts` generates 95 short lessons in 8 units (home row F J, D K, S L, A ;, G H; top row; bottom row;
numbers; Shift and capitals; punctuation; words; sentences). Lesson types: new-key intro, drill lines, word lines,
short stories with a picture per sentence, and game checkpoints that reuse the existing games. Each lesson scores
0–5 stars from accuracy and speed against a gentle per-unit words-a-minute goal, and opens when the one before it
has a star. The finger guide colours keys by finger and shows two hands with the next finger; words can be read
aloud as they're finished; the last try of each lesson can be replayed (also from the parent dashboard). Settings
add bigger text and a one-hand mode that filters the map. Progress from the old 20-lesson path carries over.

## Run

```sh
npm install
npm run dev        # http://localhost:5360
npm run build      # type-check + production build into dist/
npm test           # unit tests (Smart Difficulty, key model, rewards)
node tools/smoke.mjs            # plays every activity in headless Chrome, reports console errors
SMOKE_MOBILE=1 node tools/smoke.mjs
node tools/shots.mjs            # portfolio screenshots (prototype/shots, tools/web-keyboard.jpg)
```

Deploys on Vercel as a static Vite build (`vercel.json`). Works offline after the first visit (service worker).

## Structure

- `src/lib` — key model (`keys.ts`), content, Smart Difficulty (`adaptive.ts`), progress store, audio (Web Audio + speech), key bus for physical and virtual input.
- `src/components` — KeyBot, VirtualKeyboard, Frame (intro, pause, results), illustrations, UI pieces, bar chart.
- `src/screens` — one file per screen; games in `screens/games`.

Design: structure and tokens follow the Kolam design system (8-point grid, AA contrast, light / dark / contrast themes, one primary family per app); the look is the brief's bright, chunky toy style with Fredoka for display and Lato for text.

Web only: a responsive website that also installs to the home screen as a PWA. There is no Android or iOS app.
