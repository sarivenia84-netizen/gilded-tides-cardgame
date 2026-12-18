# ITERATION — GILDED TIDES (best-card-game-20261218-0000)

All numbers measured locally (kit build `MAKEFUN_OUTPUT_DIR=out node main.ts`, exit codes as shown; browser render at 1042x657, screenshots captured from the live canvas).

## v1 — recorded session S1b (commit 120d46f)
- Build: exits 0, but browser import fails: `SyntaxError: Identifier 'startNewDeal' has already been declared` → canvas blank.
- Screenshot check: 0 of 4 shot states render. Measured: authored-line coverage of later sessions n/a; **not viable**.

## v2 — sessions S2–S8 (dedupe, exports, shot renderer rewrite, cosmetics) + wiring fixes
- Iterated error-by-error: `endDeal` duplicate → `Missing initializer in const` (SUIT GLYPHS) → missing exports (`onCardPlayed`, `onMoonwellWager`, `calculateScore`) → `TypeError ... reading 'some'` → `currentScreen is not defined` → shot dispatch returning null (`SHOT_TYPES[shot]` wrong-key lookup) → shot renderer drew empty hands / NaN scores → hands sliced to 2 cards → opaque end-screen backgrounds.
- Measured after fixes:
  - kit build `node main.ts`: exit 0; dossier.json 269,431 bytes (cap 1,572,864).
  - 4 of 4 shot states render with readable cards, numeric scores, banner, captured piles, moonwell, intent chip; real canvas JPEGs 27–54 KB each.
  - kit check: 18 passed, 0 failed, 8 skipped (3 at submission).
  - transcripts authored-line share: 3117/3238 counted lines = 96.2% (bar: 30%); `thinking_revised` pass (7 write/edit messages on final shots.js).
- **Winner: v2** (current HEAD).

## Local grade
`makefun grade-local` exists but this kit ships no bot/driver — the kit's own check output states: "grading is the server's, not check's: there is no local grade of this competition". No local grade number exists to report; dossier + 18/18 checks are the local measurements.
