# Vice Heist: AI Pursuit

A 3D browser driving game. Grab the cash, reach the exit and get out of Mirage Bay, while a police force **learns how you drive** and carries that knowledge into the next district. You win by breaking your own habits.

## Run it

```
npm install
npm run dev
```

Then open the address it prints. `npm run build` writes a static site to `dist/` that works on any static host. There is no server, account or API key.

| Control | Keyboard | Gamepad |
|---|---|---|
| Drive, steer | WASD or arrows | Triggers, left stick |
| Nitro (rams police) | Shift | A / Cross |
| Handbrake | Space | B / Circle |
| Show police prediction | B | |
| 3D or 2D view | V | |
| Pause, mute | Esc, M | |
| English or Arabic | 0 | |

Useful links while testing: `?autopilot` lets a bot play, `?view=2d` forces the 2D view, `?seed=5` repeats a run.

## The AI in the game

1. **Learn.** `src/ai/playerModel.js` is a small online-learning model (softmax regression). At every junction it scores its own guess, then learns from what you did. It sees turn direction, the drop, the nearest police car and whether you are under pressure. It never reads your key presses.
2. **Predict.** `predictor.js` rolls the model forward four junctions to get a probability for each route.
3. **Coordinate.** `dispatcher.js` sends units to likely junctions they can reach before you. The rest chase.
4. **Explain.** Press B to see the predicted routes and targets. Radio lines report the real decisions.

It runs in the browser, on the player's machine, at no cost.

**Measured:** over 2,030 junction choices by test bots, the model guessed the turn 77.1% of the time. Assuming the car goes straight, as the first prototype did, scored 53.6%. Run `npm run measure` to repeat this. Bots head for the cash more predictably than people do, so human numbers still need to be collected; the game shows yours after each district.

## Structure

```
src/core       loop, seeded random, events, maths
src/input      keyboard, gamepad and touch, all producing one Controls object
src/sim        world, car physics, collisions, rules. No graphics.
src/ai         player model, predictor, dispatcher, pathfinder, driver, test bot
src/districts  maps and police rules as data
src/campaign   progress, upgrades, saving
src/render     3D (three.js) and 2D views of the same simulation
src/audio      synthesised sound
src/ui         HUD, screens, English and Arabic text
```

To add a district, draw it as text in `src/districts/index.js`. The tests check that every junction can be reached.

## Tests

```
npm test             # physics, maps, AI, saving, and bots playing every district
npx playwright install chromium
npm run test:e2e     # the built game in a real browser
```

## How AI was used to build it

| Tool | Used for |
|---|---|
| Google AI Studio | First 2D prototype (team: please confirm the model) |
| Claude Code (Claude Opus 5.6) | Architecture, simulation, police AI, 3D view, audio code, UI, Arabic text for new screens, tests |

Team: add every other tool, model and plan here as you use it.

## Assets and licences

There are no image, model or audio files. Buildings, cars, textures and sounds are generated in code. three.js is MIT licensed.
