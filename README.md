# Kids Keyboard Adventure

A playful keyboard-learning game for children aged 3–10, guided by **KeyBot**, a robot who talks, cheers and wears whatever the child buys in the Robot Shop.

- **Learn:** Meet Your Keyboard (every key, aloud), Find the Key (Easy / Medium / Advanced), Alphabet Adventure (A–Z picture cards), Number Keyboard (find, count, missing numbers, how many, big numbers), Memory Challenge, Finger Lessons (home row ASDF JKL;, then top row, bottom row and all rows, with an on-screen keyboard and hands coloured by finger).
- **Play:** Falling Letters, Bubble Pop, Letter Catcher (slow / medium / fast), Word Builder, Treasure Hunt. Word Adventure has six islands of words.
- **Type:** Typing Challenge from single letters to sentences, with live accuracy and words per minute.
- **Tamil typing (தமிழ்):** Tamil letters on the Tamil 99 keyboard (Tamil Nadu Government standard): உயிர் vowels, மெய் consonants, உயிர்மெய் joined letters (க + ஆ = கா, as Tamil 99 joins them), புள்ளி and first words. Letters are read aloud where the device has a Tamil voice; otherwise KeyBot shows the sound in English letters.
- **Several children:** a "Who is playing?" picker (name, picture, colour). Each child has their own progress, coins, badges, Robot Shop items and settings. Saves from before profiles become the first child.
- **Smart Difficulty:** 90%+ moves up, 70–89% stays, under 70% steps down and turns hints on. A level unlocks the next one at 70%. Missed keys come back more often.
- **Rewards:** stars, coins, 14 badges, trophies, robot colours and accessories, game worlds, treasure chests, three daily challenges.
- **Parent Dashboard:** behind a maths question. A switcher for each child (add, rename, play as, remove with confirmation). Learning time, lessons, level, accuracy, typing speed, hardest keys, charts, history, export and reset.
- **Private:** no accounts, no network calls for data, no analytics. Progress lives in localStorage.
- **Accessible:** physical and on-screen keyboards, Esc to pause, focus rings, screen-reader labels and live regions, high contrast, dark mode, less movement, separate music / effects / voice controls.

## Run

```sh
npm install
npm run dev        # http://localhost:5360
npm run build      # type-check + production build into dist/
npm test           # unit tests (Smart Difficulty, key model, rewards, profile migration, Tamil 99 layout and typing rules)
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
