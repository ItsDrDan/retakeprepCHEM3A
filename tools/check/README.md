# Regression check

```
cd tools/check
npm install
npm test            # node check.js (300 cases per generator) && node signup-test.js
node check.js 1000  # more cases per generator
```

`check.js` loads `index.html` in jsdom (no network) and checks:

1. **Every generator**, N times each: no errors or broken text (NaN, `undefined`, raw `1e+23`), unique choices, valid keys, its own answer key earns full credit, and the final answer printed in the solution, typed exactly as shown, earns full credit.
2. **Independent chemistry** (`chem.js`, written separately from the game): molar masses from a separate IUPAC table, formula parsing, ionic charge balance and names, balanced equations in lowest terms, empirical formulas, electron configurations (with the Cr/Cu/Ag exceptions), VSEPR shape, angle, lone pairs and polarity from valence electrons, oxidation states, molecular and acid names, solubility rules and precipitates, boiling point / viscosity / surface tension orders against data, periodic trends against radius and ionization-energy data.
3. **Numbers as printed**: sig fig counts, rounding to sig figs or decimal places, the addition decimal-place rule and scientific notation are recomputed with exact decimal arithmetic from the text the student sees; answer sig figs never exceed the given data.
4. **Grader table**: equivalent numeric forms (0.00450, 4.50E-3, 4.50 × 10⁻³, 4.50*10^-3), sig-fig partial credit, signs (+3, −2), units, configurations typed with or without spaces, formula notation, and a junk-input sweep that must never crash a grader.
5. **Mock exams**: 26 / 28 questions, 100 points, every question in a section; a key-filled mock scores 100 and a blank one 0. The question-bank snapshot's own answers. Corrupted saved progress.
6. **Train flow**: Try again after a miss (first try recorded once, the fix counted separately), progressive hints that never print the final step, hinted answers recorded as "with help", Weak Spots labels and prerequisite suggestions, mock exam confirmations.

`signup-test.js` runs `signup-apps-script.gs` against an in-memory fake of Google Sheets, Mail and Lock with synthetic students only (it never contacts the real web app): booking, changing a day, ID-takeover refusal, formula-injection escaping in every tab, field validation and caps, the 48-hour cutoff, slot and walk-in caps, late requests, and the lab practical form.
