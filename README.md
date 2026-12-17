# Sway Memory

Open [Sway.html](outputs/Sway.html) in a browser to play offline. Sway has 104 untimed levels across six puzzles. Choose a game at the top, tap the level number to switch boards, or open **?** for the rules and research notes. Progress stays in the app or browser where you play.

| Game | Challenge |
| --- | --- |
| Cascade | Find hidden trios and track where the remaining stones slide. |
| Unwind | Replay a sequence of ribbons and remember their directions. |
| Sort | Send each stone to its matching tube as hidden tubes trade places. |
| Patch | Rebuild a pattern by placing each piece on its remembered square. |
| Echo | Recall the front of a hidden row as new symbols join the back. |
| Swap | Spot pairs of tiles that traded places and put them back. |

## Build and test

Run from the repository root with Node.js 22 or newer. The HTML build and game logic tests use only Node.js.

```sh
node work/sway/build.cjs
node --test work/sway/*-test.cjs
```

For optional browser tests, install Playwright Core and its browsers. Run each script without arguments for Chromium or with `wk` for WebKit. The tests use temporary profiles. The older HTML under `previous/six-before` is a fixture for checking saved progress after an upgrade.

```sh
npm install --no-save --no-package-lock playwright-core
npx playwright-core install chromium webkit
node work/sway/memory-replay.cjs
node work/sway/six-ui.cjs
node work/sway/keep-three.cjs
```

## Mac app

On macOS with the Xcode command line tools, run these commands after building the HTML. The script packages a universal app in `outputs/Sway.app`. The self-test uses a temporary save.

```sh
work/sway/mac/build.sh "$PWD/outputs/Sway.html" "$PWD/outputs/Sway.app" "$PWD/work/sway/minicon/Sway.icns"
outputs/Sway.app/Contents/MacOS/Sway --self-test
```
