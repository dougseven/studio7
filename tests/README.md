# Neon Arcade tests

Browser tests for everything in `games/`. They open each page in Chromium,
emulating four screens: desktop (1280×800), iPhone 13 upright, iPhone 13
sideways and iPad. Then they check that the pages and games work.

Most tests draw the page at 1× pixel density (the selector and Stormydoku tests
use each device's real density). Layout, touch input and the mobile browser are
the same, since they work in CSS pixels. Without a graphics card, drawing a 3D
game at an iPad's 2× density takes about a third of a second a frame, which is
slow enough to make taps and screenshots time out on GitHub's machines.

## Run them

You need Node.js 22 or newer. Run these once:

```bash
cd tests
npm install
npx playwright install chromium
```

Then run everything:

```bash
npm test
```

You can also run part of the suite:

```bash
npm test -- neon-tower              # only the tests named neon-tower
npm test -- pages selector          # several tests by name
npm test -- --device=iphone         # one screen: desktop, iphone, iphoneL or ipad
npm test -- --list                  # list the tests without running them
CPU_SLOWDOWN=4 npm test -- neon-tower   # run 4× slower, to find tests that only pass on a fast machine
```

Each test prints `PASS` or `FAIL`, with each failed check and why it failed.
Logs, screenshots, `report.md` and `results.json` go to `tests/out/`, which
git ignores. The command exits with code 1 if anything failed.

GitHub Actions runs the whole suite on every pull request that changes
`games/`, `tests/` or `tools/`, split into 4 parts that run side by side (see
`.github/workflows/arcade-tests.yml`). The results table is on the run's
summary page. When a part fails, its logs and screenshots are attached to the
run as `test-output-N`.

## What's tested

| Test | Screens | What it checks |
|---|---|---|
| `pages` | all 4 | For every page: it loads with no errors and fetches nothing from outside the site. The Arcade link is on screen, not covered, and goes back to the arcade. In a game, the menu shows and Start starts the game with a Pause button. On touch screens, the controls are on screen, uncovered, big enough and not on top of each other. |
| `arcade-buttons` | all 4 | Every arcade game's Pause and Game Over screens have an Arcade button that's on screen and works. |
| `selector` | all 4 | The SELECT GAME panel: one tile per game, grouped, one colour per group, readable, big enough to tap. Keyboard navigation (desktop) and tapping (iPhone). |
| `stormydoku-view` | all 4 | Stormydoku's 2D / 3D switch: switching keeps the board, timer and Undo; taps work in both views; the choice survives a reload; the V key. |
| `stormydoku-ladder` | all 4 | Stormydoku's size ladder: start on 6×6, a board solved without hints moves you up, with hints you stay; the ladder survives a reload; Start over; 12×12 is made ahead of time and uses 12 colors; finishing 12×12 shows the champion screen and starts again at 6×6; a puzzle in progress from before the ladder is kept. |
| `offline-app` | all 4 | The Home Screen app: the offline cache installs, the manifest and icons are right, and every page opens with the network cut. On desktop it also checks that `games/sw.js` is up to date. |
| `neon-apex`, `neon-bloom`, `neon-digger`, `neon-guardian`, `neon-horizon`, `neon-riot`, `neon-tower` | desktop | The game's rules, keyboard and gamepad. |
| the same 7 games | iPhone ×2, iPad | The game's touch controls. |

If `offline-app` says `games/sw.js` is out of date, run
`python3 tools/update-offline-cache.py` from the top of the repository.

## Folder layout

```
tests/
  run.js            the command behind npm test
  lib/              shared code: screens, web server, game loader, runner
  site/<name>.js    one site-wide test each
  games/<game>/     tests for one game:
    hook.js           gives the tests access to the game's internals
    desktop.js        rules, keyboard and gamepad (runs on desktop)
    touch.js          touch controls (runs on the iPhone and iPad screens)
    weights.json      optional: rough run time in tens of seconds, used to
                      split the tests into even parts ({"desktop": 11})
```

The runner finds tests by these names, so there's no list to update.

## Adding tests for a game

1. Make a folder `tests/games/<game>/`, named after `games/<game>.html`.
2. Write `hook.js`. The test runner inserts it into the game just before the
   `/* ---------- loop ---------- */` comment, where it can see the game's
   variables. It should set `window.__K` to an object the tests can use: a
   getter for the state (score, lives, phase...), a way to step the game a
   number of frames, and anything else the tests need to set up. The game
   file itself is never changed. Copy one of the existing hooks as a start.
3. Write `desktop.js` and/or `touch.js`:

   ```js
   module.exports = async (page, mode, OUT, t) => {
     const ok = t.ok;                       // ok(description, passed, details)
     await page.keyboard.press('Enter');
     const s = await page.evaluate(() => window.__K.s);
     ok('Enter starts the game', !s.demo, s);
   };
   ```

   `page` is a Playwright page with the game open, `mode` is the screen name,
   and `OUT` is a folder for screenshots. Each `ok()` is one check. Any page
   error also fails the test.
4. Run `npm test -- <game>`.

A new page in `games/` is picked up by `pages`, `offline-app` and
`arcade-buttons` automatically.

To add a site-wide test, make `site/<name>.js` exporting
`run({ browser, device, deviceName, t, out, url, server, games })`. Set
`exports.devices` to limit which screens it runs on. `url` is a local web
server for the repository, so the arcade is at `${url}/games/`.
