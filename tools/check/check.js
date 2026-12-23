// Exam Retake Prep regression check. Run from this folder: npm install && npm test   (node check.js [N])
// 1) every generator N times: no errors, no broken text, valid choices, its own key and its printed solution earn full credit
// 2) independent chemistry: masses, formulas, charges, balancing, configurations, VSEPR, oxidation states, names, solubility, trends
// 3) printed-number checks: sig fig counts, rounding, decimal places and scientific notation recomputed from the prompt text
// 4) grader table: equivalent forms, sig figs, signs, units, malformed input
// 5) mock exams: question count, 100 points, sections in order; question bank snapshot; corrupted saved progress
const path = require('path'), load = require('./load'), C = require('./chem');
const DIR = path.resolve(__dirname, '../..'), N = +(process.argv[2] || 300);
const X = load(DIR), D = X.document;
const fails = [], notes = {}; let checks = 0;
const fail = (id, msg) => { if (fails.filter(f => f.startsWith(id + ':')).length < 4) fails.push(id + ': ' + msg); };
const ok = (cond, id, msg) => { checks++; if (!cond) fail(id, msg); return cond; };
const strip = s => String(s == null ? '' : s).replace(/<sub>(.*?)<\/sub>/g, '$1').replace(/<sup>(.*?)<\/sup>/g, '^$1').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const host = D.createElement('div'); D.body.appendChild(host); let uid = 0;
function make(t) { const q = X.G[t](); q.type = t; host.innerHTML = X.renderQ(q, 1, 'k' + (++uid)); X.wireInteractive(q); return q; }
const el = id => D.getElementById(id);
if (X.errors.length) fail('page', 'errors on load: ' + X.errors.join(' | '));

/* ---------- 1) generator sweep ---------- */
const SUPD = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+' };
function fillKey(q, doc = D) {
  const el = id => doc.getElementById(id);
  q.allParts.forEach(p => {
    const e = el(p.id);
    if (p.kind === 'num') e.value = p.sf ? Number(p.ans).toExponential(p.sf - 1) : (p.dp != null ? p.ans.toFixed(p.dp) : String(p.ans));
    else if (p.kind === 'meas') e.value = p.ans.toFixed(p.dp) + ' ' + p.unit;
    else if (p.kind === 'text') e.value = p.ans[0];
    else if (p.kind === 'formula') e.value = p.ans;
    else if (p.kind === 'cfg') e.value = p.ion ? X.nobleStr(p.z) : X.cfgStr(X.config(p.z));
    else if (p.kind === 'sel') e.value = p.ans;
    else if (p.kind === 'mc') e.querySelectorAll('input')[p.ans].checked = true;
    else if (p.kind === 'orbital') X.config(p.z).forEach(([o, c]) => { const bx = [...e.querySelectorAll(`[data-sub="${o}"]`)]; const full = Math.max(0, c - bx.length), single = c - 2 * full; bx.forEach((b, i) => b.textContent = i < full ? '↑↓' : i < full + single ? '↑' : ''); });
    else if (p.kind === 'dots') { const d = [...e.querySelectorAll('.d')]; [0, 2, 4, 6, 1, 3, 5, 7].slice(0, p.val).forEach(k => d[k].classList.add('on')); }
    else if (p.kind === 'coef') e.querySelectorAll('input').forEach((inp, i) => inp.value = p.r[2][i]);
    else if (p.kind === 'wordeq') { const all = p.r[0].concat(p.r[1]); e.querySelectorAll('input.co').forEach((inp, i) => inp.value = p.r[2][i]); e.querySelectorAll('input.fo').forEach((inp, i) => inp.value = all[i]); }
    else if (p.kind === 'nuc') { el(p.id + '-A').value = p.A; el(p.id + '-Z').value = p.Z; el(p.id + '-S').value = p.sym; el(p.id + '-C').value = p.ch === 0 ? '' : (Math.abs(p.ch) === 1 ? '' : Math.abs(p.ch)) + (p.ch > 0 ? '+' : '-'); }
  });
}
const gradeSilently = q => { const t = X.window.ddTrack; X.window.ddTrack = null; const r = X.gradeQ(q); X.window.ddTrack = t; return r; };
const TYPES = Object.keys(X.G);
for (const t of TYPES) {
  for (let i = 0; i < N; i++) {
    let q; try { q = make(t); } catch (e) { fail(t, 'throws ' + e.message); break; }
    const txt = strip([q.prompt, q.hint, q.sol, ...q.allParts.map(p => [p.label, (p.opts || []).join('|')].join(' '))].join(' '));
    const bad = txt.match(/.{0,40}(\bNaN\b|undefined|Infinity|\[object|\bnull\b|\de[+-]\d|\^-?\d+e).{0,30}/);
    ok(!bad, t, 'broken text: ' + (bad && bad[0]));
    ok(Number.isFinite(q.pts) && q.pts > 0, t, 'bad points');
    for (const p of q.allParts) {
      if (p.kind === 'mc') { const o = p.opts.map(strip); ok(new Set(o).size === o.length, t, 'duplicate options: ' + o.join(' | ')); ok(p.ans >= 0 && p.ans < o.length, t, 'mc answer index out of range'); }
      if (p.kind === 'sel') ok(p.opts.includes(p.ans), t, 'select answer not among options: ' + p.ans);
      if (p.kind === 'num' || p.kind === 'meas') ok(Number.isFinite(p.ans), t, 'non-finite answer');
    }
    fillKey(q); const r = gradeSilently(q);
    ok(r.earned >= q.pts, t, `own key earns ${r.earned}/${q.pts}: ${r.msgs.join(' | ')} :: ${strip(q.prompt).slice(0, 80)}`);
    // the printed solution's final answer, typed exactly as shown, must earn full credit
    if (q.allParts.length === 1 && q.allParts[0].kind === 'num') {
      const p = q.allParts[0], m = [...q.sol.matchAll(/<span class="ans">(.*?)<\/span>/g)].pop();
      if (m) {
        const shown = strip(m[1]).replace(/\^/g, '').match(/^[−\-+]?[\d.,]+(?: × 10[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)?/);
        if (shown) { const g = X.gradeNum(shown[0], p.ans, { tol: p.tol == null ? .006 : p.tol, sf: p.sf == null ? null : p.sf, alts: p.alts || [] }); ok(g.score === 1, t, `printed answer "${shown[0]}" earns ${g.score} (${g.slip}); key ${p.ans}, ${p.sf} sf`); }
      }
    }
  }
}

/* ---------- 2) independent chemistry ---------- */
// molar masses and formula parsing
for (const f of [...X.CMPDS, 'Al2O3', 'MgCl2', 'SO2', 'N2O5', 'KMnO4', 'K2Cr2O7', '(NH4)3PO4', 'Ca(C2H3O2)2', 'Fe2(SO4)3']) {
  ok(C.sameAtoms(f, f) && JSON.stringify(Object.entries(C.atoms(f)).sort()) === JSON.stringify(Object.entries(X.countAtoms(f)).sort()), 'molarMass', 'atom count differs for ' + f);
  const ref = C.molar(f), got = X.molarMass(f); ok(Math.abs(got - ref) / ref < 5e-4, 'molarMass', `${f}: game ${got.toFixed(3)} vs reference ${ref.toFixed(3)}`);
}
for (const e of X.ELS) { if (C.MASS[e.sym]) ok(Math.abs(e.mass - C.MASS[e.sym]) / C.MASS[e.sym] < 6e-4, 'elements', `${e.sym} mass ${e.mass} vs ${C.MASS[e.sym]}`); ok(C.Z[e.sym] === e.z, 'elements', `${e.sym} Z`); ok(Math.abs(e.A - e.mass) < 0.51, 'elements', `${e.sym} mass number ${e.A} is not the rounded atomic mass ${e.mass}`); }
// ionic compounds: charge balance, cation first, correct name pieces
const fixedCats = X.CATIONS, anions = X.ANIONS;
for (const c of fixedCats) for (const a of anions) {
  const r = X.ionic(c, a); const s = C.splitIonic(r.formula);
  ok(s && s[0] === c.f && C.ANION[s[2]] && C.ANION[s[2]][0] === a.ch, 'ionic', `${r.formula} splits wrong`);
  if (s) { const qc = C.CATION_CHARGE[s[0]] * s[1], qa = C.ANION[s[2]][0] * s[3]; ok(qc + qa === 0, 'ionic', `${r.formula} not neutral`); ok(C.gcd(s[1], s[3]) === 1, 'ionic', `${r.formula} not reduced`); ok(r.name === c.name + ' ' + C.ANION[s[2]][1], 'ionic', `${r.formula} named ${r.name}`); }
}
for (const [s, ch, nm] of X.TM) for (const a of anions) { const r = X.ionic({ f: s, ch, name: nm }, a); const t = C.atoms(r.formula); const an = C.atoms(a.f); const nA = Object.keys(an).every(k => true) ? (t[Object.keys(an)[0]] / an[Object.keys(an)[0]]) : 0; ok(t[s] * ch + nA * a.ch === 0 || Object.keys(an)[0] === s, 'ionicTM', `${r.formula} not neutral`); }
// balanced equations
for (const [list, name] of [[X.RXN, 'RXN'], [X.RXN2, 'RXN2']]) for (const r of list) {
  const L = {}, R = {}; r[0].forEach((f, i) => { for (const [e, n] of Object.entries(C.atoms(f))) L[e] = (L[e] || 0) + n * r[2][i]; }); r[1].forEach((f, i) => { for (const [e, n] of Object.entries(C.atoms(f))) R[e] = (R[e] || 0) + n * r[2][r[0].length + i]; });
  ok(JSON.stringify(Object.entries(L).sort()) === JSON.stringify(Object.entries(R).sort()), name, `${r[0].join('+')} → ${r[1].join('+')} not balanced with ${r[2]}`);
  ok(r[2].reduce(C.gcd) === 1, name, `${r[0].join('+')}: coefficients ${r[2]} not lowest terms`);
  ok(r[2].length === r[0].length + r[1].length, name, 'coefficient count');
  if (/Combustion/.test(r[3])) ok(r[0].includes('O2') && r[1].includes('CO2') && r[1].includes('H2O'), name, 'combustion shape ' + r[0]);
  if (/Decomposition/.test(r[3])) ok(r[0].length === 1, name, 'decomposition with 2 reactants');
  if (/Combination|Synthesis/.test(r[3])) ok(r[1].length === 1, name, 'synthesis with 2 products');
  if (/precipitation/.test(r[3])) ok(r[1].some(f => C.soluble(f) === false), name, `${r[0]}: no insoluble product`);
}
for (const f of Object.keys(X.SPECIES)) try { C.atoms(f); } catch (e) { fail('SPECIES', f + ' ' + e.message); }
// empirical formulas
for (const [mol, emp] of X.EMP) { const a = C.atoms(mol), g = Object.values(a).reduce(C.gcd); const red = {}; for (const k in a) red[k] = a[k] / g; ok(JSON.stringify(Object.entries(red).sort()) === JSON.stringify(Object.entries(C.atoms(emp)).sort()), 'EMP', `${mol} → ${emp}`); }
// configurations
for (let z = 1; z <= 56; z++) { const ref = C.configOf(z), got = {}; X.config(z).forEach(([o, n]) => got[o] = n); const tot = Object.values(got).reduce((a, b) => a + b, 0); ok(tot === z, 'config', `Z=${z} has ${tot} electrons`); for (const o of new Set([...Object.keys(ref), ...Object.keys(got)])) ok((ref[o] || 0) === (got[o] || 0), 'config', `Z=${z} ${o}: ${got[o]} vs ${ref[o]}`); for (const o in got) ok(got[o] <= C.CAPS[o[1]], 'config', `Z=${z} ${o} over capacity`); }
for (const z of [2, 10, 18, 36, 54]) ok(X.nobleStr(z + 1).startsWith('[' + ({ 2: 'He', 10: 'Ne', 18: 'Ar', 36: 'Kr', 54: 'Xe' })[z] + ']'), 'nobleCfg', 'core for Z=' + (z + 1));
// VSEPR, polarity, lone pairs, valence electrons
for (const m of X.MOLS) { const v = C.vsepr(m[0], m[5]); ok(v.shape === m[1], 'MOLS', `${m[0]} shape ${m[1]} vs ${v.shape}`); ok(v.angle === m[2], 'MOLS', `${m[0]} angle ${m[2]} vs ${v.angle}`); ok(v.lp === m[4], 'MOLS', `${m[0]} lone pairs ${m[4]} vs ${v.lp}`); ok(v.polarity === m[3], 'MOLS', `${m[0]} ${m[3]} vs ${v.polarity}`); ok(Object.entries(C.atoms(m[0])).reduce((s, [e, n]) => s + C.VALENCE(e) * n, 0) === v.V, 'MOLS', 'valence ' + m[0]); }
// oxidation states
for (const [e, f, n] of X.OX) { const r = C.oxState(e, f); ok(r === n, 'OX', `${e} in ${f}: ${n} vs ${r}`); }
// solubility table and precipitation predictions
for (const [f, a] of X.SOL) { const s = C.soluble(f); ok(s === (a === 'Soluble'), 'SOL', `${f}: ${a} vs rules ${s}`); }
for (const p of X.PPT) { const [a, b] = p[0]; const A = C.splitIonic(a), B = C.splitIonic(b); const mk = (cat, an) => { const qc = C.CATION_CHARGE[cat] || { Pb: 2, Cu: 2, Fe: 3, Ag: 1 }[cat], qa = -C.ANION[an][0]; const l = qc * qa / C.gcd(qc, qa); const nc = l / qc, na = l / qa; const w = (x, n) => n === 1 ? x : (/[A-Z].*[A-Z]|\d/.test(x) ? `(${x})${n}` : x + n); return w(cat, nc) + w(an, na); };
  const p1 = mk(A[0], B[2]), p2 = mk(B[0], A[2]); const ins = [p1, p2].filter(f => C.soluble(f) === false);
  if (p[1]) { ok(ins.length === 1 && C.sameAtoms(ins[0], p[1]), 'PPT', `${a}+${b}: precipitate ${p[1]} vs rules ${ins}`); ok([p1, p2].some(f => C.sameAtoms(f, p[2])), 'PPT', `${a}+${b}: other product ${p[2]}`); }
  else ok(ins.length === 0, 'PPT', `${a}+${b}: listed as no reaction but ${ins} is insoluble`); }
// names
for (const [f, n] of X.MOLEC) ok(C.molecularName(f) === n, 'MOLEC', `${f}: "${n}" vs "${C.molecularName(f)}"`);
for (const [f, n] of X.ACIDS) ok(C.acidName(f) === n, 'ACIDS', `${f}: "${n}" vs "${C.acidName(f)}"`);
// electronegativity lines strictly follow the trend in Pauling values
for (const line of X.EN_LINES) { for (const e of line) ok(Math.abs(X.EN[e] - C.PAULING[e]) < .02, 'EN', e); }
// boiling point and liquid property orders
for (const [set] of X.BP) ok(set.every((f, i) => !i || C.BP[f] > C.BP[set[i - 1]]), 'BP', set.join('<'));
for (const [set, , props] of X.LIQ) { if (props.includes('b')) ok(set.every((f, i) => !i || C.BP[f] > C.BP[set[i - 1]]), 'LIQ', 'bp ' + set); if (props.includes('s')) ok(set.every((f, i) => !i || C.VISC[f] > C.VISC[set[i - 1]]), 'LIQ', 'viscosity ' + set); if (props.includes('t')) ok(set.every((f, i) => !i || C.SURF[f] > C.SURF[set[i - 1]]), 'LIQ', 'surface tension ' + set); }
// periodic trend questions against data
for (let i = 0; i < N; i++) { const q = make('periodicTrend'); const pr = strip(q.prompt); const set = pr.split(':').pop().replace('?', '').split(',').map(s => s.trim()); const ans = q.parts[0].opts[q.parts[0].ans];
  if (/radius/.test(pr)) ok(set.every(s => C.RADIUS[ans] >= C.RADIUS[s]), 'periodicTrend', `${pr} → ${ans}`);
  if (/ionization/.test(pr)) ok(set.every(s => C.IE1[ans] >= C.IE1[s]), 'periodicTrend', `${pr} → ${ans}`); }
for (let i = 0; i < N; i++) { const q = make('enTrend'); const p = q.parts[0], ans = p.opts[p.ans]; const most = /most/.test(q.prompt); ok(p.opts.every(s => most ? C.PAULING[ans] >= C.PAULING[s] : C.PAULING[ans] <= C.PAULING[s]), 'enTrend', `${p.opts} → ${ans}`); }

/* ---------- 3) printed numbers, recomputed from the text the student sees ---------- */
for (let i = 0; i < N; i++) {
  { const q = make('sfCount'); q.parts.forEach(p => { const v = p.label.replace(/^[a-e]\) /, '').replace(/ [a-zA-Z°]+$/, '').replace(/\s/g, ''); ok(C.sigFigsOf(v) === p.ans, 'sfCount', `${p.label}: key ${p.ans} vs ${C.sigFigsOf(v)}`); }); }
  { const q = make('roundSF'); const n = q.parts[0].sf; q.parts.forEach(p => { const v = p.label.replace(/^[ab]\) /, ''); const r = C.decNum(C.decRoundSig(C.dec(v), n)); ok(Math.abs(r - p.ans) <= Math.abs(r) * 1e-12, 'roundSF', `${v} to ${n} sf: key ${p.ans} vs ${r}`); }); }
  { const q = make('roundDP'); q.parts.forEach(p => { const v = p.label.replace(/^[ab]\) /, ''); const r = C.decNum(C.decRound(C.dec(v), p.dp)); ok(Math.abs(r - p.ans) < 1e-9, 'roundDP', `${v} to ${p.dp} dp: key ${p.ans} vs ${r}`); }); }
  { const q = make('addSF'); const nums = strip(q.prompt).match(/[\d.]+(?= cm)/g); const sum = C.decAdd(...nums.map(C.dec)); const dp = Math.min(...nums.map(C.decimalsOf)); const r = C.decRound(sum, dp); const want = (Number(r.n) / 10 ** dp).toFixed(Math.max(dp, 0)) + ' cm'; const p = q.parts[0]; ok(p.opts[p.ans] === want, 'addSF', `${nums.join(' + ')}: key ${p.opts[p.ans]} vs ${want}`); }
  { const q = make('sciNot'); const plain = q.prompt.match(/<b>([\d.]+)<\/b>/)[1]; const p = q.parts[0]; const good = strip(p.opts[p.ans]); const m = good.match(/^([\d.]+) × 10\^(-?\d+)$/); ok(m && Math.abs(+m[1] * 10 ** +m[2] - +plain) <= +plain * 1e-12 && C.sigFigsOf(m[1]) === C.sigFigsOf(plain), 'sciNot', `${plain} → ${good}`); }
  { const q = make('healthDose'); const p = q.parts[0]; const pr = strip(q.prompt); const rate = +pr.match(/([\d.]+) mg per kg/)[1], nd = +pr.match(/(\d) equal doses/)[1], lb = +pr.match(/([\d.]+) lb\?/)[1]; const want = rate * lb / 2.20 / nd; ok(Math.abs(numOf(p.opts[p.ans]) - want) / want < .006, 'healthDose', `${pr.slice(0, 60)} key ${strip(p.opts[p.ans])} vs ${want}`); }
  { const q = make('densityLab'); const pr = strip(q.prompt); const [m, v0, v1] = pr.match(/[\d.]+(?= g| mL)/g).map(Number); const p = q.parts[0]; const sf = Math.min(C.sigFigsOf(pr.match(/([\d.]+) g/)[1]), C.sigFigsOf((v1 - v0).toFixed(1))); ok(Math.abs(p.ans - m / (v1 - v0)) < 1e-9 && p.sf === sf, 'densityLab', `${pr.slice(0, 80)}: key ${p.ans} ${p.sf} sf vs ${sf}`); }
  { const q = make('avgMass'); const rows = [...q.prompt.matchAll(/<td>([\d.]+) amu<\/td><td>([\d.]+)%<\/td>/g)].map(m => [+m[1], +m[2]]); const want = rows.reduce((s, [m, a]) => s + m * a / 100, 0).toFixed(2) + ' amu'; const p = q.parts[0]; ok(strip(p.opts[p.ans]) === want, 'avgMass', `key ${strip(p.opts[p.ans])} vs ${want}`); ok(Math.abs(rows.reduce((s, r) => s + r[1], 0) - 100) < 1e-9, 'avgMass', 'abundances do not add to 100%'); }
  for (const t of ['gToMol', 'molToParticles', 'pctComp', 'qmcdt', 'phaseHeat', 'heatMulti', 'densityFactor', 'metricL', 'metricG', 'prefixes', 'healthTablets']) {
    const q = make(t); const p = q.parts[0]; const pr = strip(q.prompt);
    const pr2 = pr.replace(/\b\d+ mg (?=[\w ]+ tablets)/, '').replace(/\b(100|0) °C/g, '');
    const given = [...pr2.matchAll(/(?<![\w.])([\d.,]+(?: × 10\^?-?\d+)?)\s*(g|mol|mL|L|µL|µg|nm|cm|mm|kg|mg|km|m|J|°C|molecules|g\/mL)\b/g)].map(m => m[1]).filter(s => !/^0\.?$/.test(s));
    if (p.sf != null && given.length) { const lim = Math.min(...given.map(s => C.sigFigsOf(s.replace(/ × 10.*$/, '')))); (notes[t] = notes[t] || new Set()).add(`${p.sf} vs given ${lim}`); ok(p.sf <= lim || t === 'heatMulti' && p.sf <= lim + 1 /* a sum can gain a digit */ || t === 'pctComp' || t === 'molToParticles' && /mol\b/.test(pr) && lim >= 4, t, `answer wants ${p.sf} sf but a given value has only ${lim}: ${pr.slice(0, 90)}`); }
  }
}
function numOf(s) { return X.numVal(strip(s).replace(/ mg\/dose$/, '')); }

/* ---------- 4) grader table ---------- */
const GN = (input, ans, o = {}) => X.gradeNum(input, ans, o).score;
const T = [
  ['0.00450', .0045, { sf: 3 }, 1], ['4.50E-3', .0045, { sf: 3 }, 1], ['4.50e-3', .0045, { sf: 3 }, 1], ['4.50 × 10⁻³', .0045, { sf: 3 }, 1], ['4.50 x 10^-3', .0045, { sf: 3 }, 1], ['4.50*10^-3', .0045, { sf: 3 }, 1], ['4.50×10^−3', .0045, { sf: 3 }, 1],
  ['4.5E-3', .0045, { sf: 3 }, .5], ['0.0045', .0045, { sf: 3 }, .5], ['150.', 150, { sf: 3 }, 1], ['1.50 × 10²', 150, { sf: 3 }, 1], ['150', 150, { sf: 3 }, .5], ['150', 150, { sf: 2 }, 1],
  ['6.022 × 10²³', 6.022e23, { sf: 4 }, 1], ['6.022e23', 6.022e23, { sf: 4 }, 1], ['6.022E+23', 6.022e23, { sf: 4 }, 1], ['  2.50 g ', 2.5, { sf: 3 }, 1], ['2.50g', 2.5, { sf: 3 }, 1], ['2,500', 2500, { sf: 2 }, 1],
  ['', 1, {}, 0], ['   ', 1, {}, 0], ['abc', 1, {}, 0], ['1..2', 1.2, {}, 0], ['−2.5', -2.5, {}, 1], ['+2.5', 2.5, {}, 1], ['2.5', -2.5, {}, 0], ['0', 0, {}, 1], ['7.1 × 10⁻³', .0071, { sf: 2 }, 1],
  ['4.50E-3', .045, { sf: 3 }, 0], ['4.50E-3', 4.5, { sf: 3 }, 0], ['222', 1 / 222, {}, 0], ['1.23', 1.234, { sf: 3 }, 1], ['1.2', 1.234, { sf: 3 }, 0], ['101.5', 100, {}, .5], ['98.2', 100, {}, .5], ['103', 100, {}, 0], ['95', 100, {}, 0], ['((', 1, {}, 0], ['1e999', 1, {}, 0], ['NaN', 1, {}, 0], ['Infinity', 1, {}, 0],
];
for (const [i, a, o, want] of T) { let got; try { got = GN(i, a, o); } catch (e) { got = 'throws ' + e.message; } ok(got === want, 'gradeNum', `"${i}" vs ${a} ${JSON.stringify(o)}: ${got}, expected ${want}`); }
for (const [s, n] of [['1200', 2], ['1200.', 4], ['1.2 × 10³', 2], ['1.20 × 10³', 3], ['1.200 × 10³', 4], ['0.00450', 3], ['100', 1], ['100.0', 4], ['0.000', 3], ['+3', 1], ['4.50*10^-3', 3]]) ok(X.sigFigs(s) === n, 'sigFigs', `"${s}" → ${X.sigFigs(s)}, expected ${n}`);
// whole-part grading through the real inputs
function gradeTyped(t, setter, pick) { for (let i = 0; i < 60; i++) { const q = make(t); const ps = q.allParts.filter(pick || (() => true)); ps.forEach(p => setter(p, el(p.id))); const r = ps.map(p => X.gradePart(p)); if (r.some(g => g.score < 1)) return r.find(g => g.score < 1); } return null; }
let bad = gradeTyped('oxStates', (p, e) => e.value = (p.ans > 0 ? '+' : '') + p.ans); ok(!bad, 'oxStates', 'answer typed with its sign ("+3") is rejected: ' + JSON.stringify(bad));
bad = gradeTyped('oxStates', (p, e) => e.value = (p.ans < 0 ? '−' : '') + Math.abs(p.ans)); ok(!bad, 'oxStates', 'unicode minus rejected');
// sign-less positive oxidation state: full credit with a note to include the sign (his call, 2026-12-01)
{ let seen = 0; for (let i = 0; i < 40 && !seen; i++) { const q = make('oxStates'); const p = q.allParts.find(p => p.ans > 0); if (!p) continue; seen++; el(p.id).value = String(p.ans); const g = X.gradePart(p); ok(g.score === 1 && /sign/.test(g.msg || ''), 'oxStates', 'sign-less "' + p.ans + '" should be full credit with a sign note: ' + JSON.stringify(g)); el(p.id).value = '+' + p.ans; ok(!X.gradePart(p).msg, 'oxStates', 'signed answer should carry no note'); } ok(seen, 'oxStates', 'no positive item found'); }
{ const q = make('oxStates'); const p = q.allParts.find(p => p.ans < 0); if (p) { el(p.id).value = String(-p.ans); { const g = X.gradePart(p); ok(g.score === 0 && /sign/.test(g.msg || ''), 'oxStates', 'negative state typed without its minus should be wrong, with a sign note: ' + JSON.stringify(g)); } } }
// orbital diagrams: credit per subshell; a Hund's-rule slip in one subshell is half of that subshell
{ const q = make('orbital'); const p = q.allParts[0]; const cfg = X.config(p.z), n = cfg.length; fillKey(q);
  const bx = [...el(p.id).querySelectorAll(`[data-sub="${cfg[n - 1][0]}"]`)]; bx.forEach(b => b.textContent = '');
  let g = X.gradePart(p); ok(Math.abs(g.score - (n - 1) / n) < 1e-9 && /of \d+ subshells/.test(g.msg), 'orbital', `one empty subshell: score ${g.score}, expected ${(n - 1) / n}; ${g.msg}`);
  fillKey(q); const two = cfg.find(([o, c]) => o[1] === 'p' && c >= 2 && c <= 4); if (two) { const b2 = [...el(p.id).querySelectorAll(`[data-sub="${two[0]}"]`)]; b2.forEach(b => b.textContent = ''); b2[0].textContent = '↑↓'; if (two[1] > 2) b2[1].textContent = two[1] === 3 ? '↑' : '↑↓'; g = X.gradePart(p); ok(Math.abs(g.score - (n - .5) / n) < 1e-9 && /Hund/.test(g.msg), 'orbital', `Hund slip in ${two[0]}: score ${g.score}, expected ${(n - .5) / n}`); }
  el(p.id).querySelectorAll('.obox').forEach(b => b.textContent = ''); ok(X.gradePart(p).slip === 'blank', 'orbital', 'empty diagram not blank'); }
bad = gradeTyped('valenceCount', (p, e) => e.value = ' ' + p.ans + ' e⁻'); ok(!bad, 'valenceCount', 'answer with unit "e⁻" rejected');
bad = gradeTyped('fullCfg', (p, e) => e.value = X.cfgStr(X.config(p.z)).replace(/ /g, '')); ok(!bad, 'fullCfg', 'configuration typed without spaces (1s22s22p6…) rejected: ' + JSON.stringify(bad));
bad = gradeTyped('fullCfg', (p, e) => e.value = X.cfgStr(X.config(p.z)).replace(/([spdf])(\d+)/g, (m, a, d) => a + d.replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]))); ok(!bad, 'fullCfg', 'configuration with superscripts rejected');
{ const q = make('fullCfg'); const p = q.allParts.find(p => p.z > 10); if (p) { el(p.id).value = X.nobleStr(p.z); const g = X.gradePart(p); ok(g.score < 1 && g.msg, 'fullCfg', 'noble-gas shorthand given full credit on a "complete configuration" question'); } }
{ for (let i = 0; i < 40; i++) { const q = make('writeFormula'); const p = q.allParts.find(p => /\(/.test(p.ans)); if (!p) continue; const a = X.countAtoms(p.ans); el(p.id).value = Object.entries(a).map(([e, n]) => e + (n > 1 ? n : '')).join(''); const g = X.gradePart(p); ok(g.score < 1, 'writeFormula', `"${el(p.id).value}" for ${p.ans} gets full credit (atoms match, notation wrong)`); break; } }
{ const q = make('writeFormula'); const p = q.allParts[0]; el(p.id).value = p.ans.replace(/(\d)/g, c => '₀₁₂₃₄₅₆₇₈₉'[c]); ok(X.gradePart(p).score === 1, 'writeFormula', 'subscripted formula rejected'); }
{ const q = make('nameMixed'); const p = q.allParts[0]; el(p.id).value = '  ' + p.ans[0].toUpperCase() + ' '; ok(X.gradePart(p).score === 1, 'nameMixed', 'case/space variant rejected'); }
{ const q = make('measure'); const p = q.allParts[1]; el(p.id).value = p.ans.toFixed(1) + 'ml'; ok(X.gradePart(p).score === 1, 'measure', 'lower-case "ml" rejected'); el(p.id).value = p.ans.toFixed(1); ok(X.gradePart(p).score === .5, 'measure', 'missing unit not half credit'); }
{ const q = make('balance'); const p = q.allParts[0]; el(p.id).querySelectorAll('input').forEach((inp, i) => inp.value = p.r[2][i] * 2); ok(X.gradePart(p).score === .5, 'balance', 'doubled coefficients not half credit'); el(p.id).querySelectorAll('input').forEach((inp, i) => inp.value = 'x'); ok(X.gradePart(p).score === 0, 'balance', 'letters accepted'); }
// nothing a student can type may crash a grader
const JUNK = ['', ' ', '-', '+', '.', 'e', '^', '×', '()', '))((', '1/0', '0/0', '10^400', '[Xe]', '1s', '2p99', 'Na+Cl−', '<b>', '"', '\\', '😀', 'NaN', '1e-400', '٣'];
for (const t of TYPES) { const q = make(t); for (const j of JUNK) { q.allParts.forEach(p => { const e = el(p.id); if (!e) return; if (e.tagName === 'INPUT') e.value = j; e.querySelectorAll && e.querySelectorAll('input:not([type=radio])').forEach(i => i.value = j); }); try { q.allParts.forEach(p => { const g = X.gradePart(p); if (!(g.score >= 0 && g.score <= 1)) throw new Error('score ' + g.score); }); } catch (e) { fail(t, `input "${j}" crashes the grader: ${e.message}`); break; } } }

/* ---------- 5) mock exams, bank, saved progress ---------- */
for (const ex of [1, 2]) {
  const E = X.EXAMS[ex]; const want = ex === 1 ? 26 : 28;
  ok(E.blueprint.length === want, 'mock' + ex, `blueprint has ${E.blueprint.length} questions, expected ${want}`);
  for (let i = 0; i < 100; i++) {
    const qs = E.blueprint.map(t => { const q = X.G[t](); q.type = t; return q; });
    const pts = qs.reduce((s, q) => s + q.pts, 0); ok(pts === 100, 'mock' + ex, `points total ${pts}`);
    // Exam 1 follows the paper exam's question order, which returns to sig figs at Q11 (adding measurements); every question still maps to a section
    qs.forEach(q => ok(E.sections.some(s => s[0] === X.secFor(ex, q.type)), 'mock' + ex, `${q.type} has no section`));
  }
  for (const t of X.poolFor(ex)) ok(X.G[t] && X.TYPE_NAMES[t], 'mock' + ex, `${t} missing a generator or a name`);
}
{ // a graded mock: answering with the key scores 100, blank scores 0
  for (const ex of [1, 2]) {
    X.state.exam = ex; X.state.mode = 'mock'; X.state.mock = null; X.window.document.getElementById('mock').classList.remove('hidden'); X.buildMock(); X.state.mock.exam = ex;
    X.state.mock.qs.forEach(q => fillKey(q)); el('bGrade').click(); const big = strip(el('result').querySelector('.big').innerHTML); ok(/^100 \/ 100/.test(big), 'mock' + ex, 'key-filled mock scores ' + big);
    X.buildMock(); X.state.mock.exam = ex; el('bGrade').click(); const big0 = strip(el('result').querySelector('.big').innerHTML); ok(/^0 \/ 100/.test(big0), 'mock' + ex, 'blank mock scores ' + big0);
  }
}
// question bank snapshot
const bankIds = new Set();
for (const b of X.BANK_SNAPSHOT) {
  const id = 'bank:' + b.sk + ':' + b.id; ok(!bankIds.has(b.id), 'bank', 'duplicate id ' + b.id); bankIds.add(b.id);
  if (b.t === 'mc') ok(Array.isArray(b.c) && b.c.includes(b.a), id, 'answer not among choices');
  if (b.t === 'number') ok(Number.isFinite(+b.a), id, 'non-numeric answer');
  ok(!/\bNaN\b|undefined/.test(strip(b.p + ' ' + (b.e || ''))), id, 'broken text');
  const ex = X.bankSec(1, b) ? 1 : X.bankSec(2, b) ? 2 : null; if (!ex) continue;
  const q = X.bankToQ(b, ex); host.innerHTML = X.renderQ(q, 1, 'k' + (++uid)); X.wireInteractive(q); fillKey(q); const r = gradeSilently(q); ok(r.earned >= q.pts, id, `own key earns ${r.earned}/${q.pts} ${r.msgs.join(' ')}`);
}
// corrupted or old saved progress must not break the page
for (const bad of ['{', 'null', '[]', '"x"', '{"xp":"a","badges":null}']) {
  let Y; try { Y = load(DIR, { storage: { 'itsdrdan-retakeprep-journey': bad, 'itsdrdan-retakeprep-rec': bad, 'itsdrdan-retakeprep-ui': bad } }); } catch (e) { fail('storage', `saved value ${bad} stops the page from starting: ${e.message.slice(0, 120)}`); continue; }
  ok(!Y.errors.length, 'storage', `saved value ${bad} breaks the page: ${Y.errors[0]}`);
  try { Y.document.querySelector('[data-m="weak"]').click(); Y.document.querySelector('[data-m="train"]').click(); } catch (e) { fail('storage', `saved value ${bad}: ${e.message}`); }
  ok(!Y.errors.length, 'storage', `saved value ${bad} breaks a mode: ${Y.errors[0]}`);
}

/* ---------- 6) Train tutoring flow, Weak Spots, mock safeguards (fresh page) ---------- */
{
  const Y = load(DIR), d = Y.document, $ = id => d.getElementById(id), S = Y.state;
  const click = id => $(id).click();
  d.querySelector('[data-m="train"]').click();
  const next = t => { S.forceType = t; click('bSkip'); return S.q; };
  // a wrong first try: Try again appears, the record counts one try, the right multiple-choice answer is not lit up
  let q = next('ionCharge'); const p = q.allParts[0]; const wrongIdx = (p.ans + 1) % p.opts.length;
  $(p.id).querySelectorAll('input')[wrongIdx].checked = true; click('bCheck');
  ok(!$('bRetry').classList.contains('hidden'), 'train', 'no Try again button after a miss');
  ok(!$(p.id).querySelectorAll('label')[p.ans].classList.contains('good'), 'train', 'a first miss reveals the right choice');
  ok(Y.window.__X.state === S && (Y.window.__X.REC.ionCharge || {}).n === 1, 'train', 'first try not recorded once');
  click('bRetry'); ok(!$(p.id).querySelector('input').disabled, 'train', 'Try again does not unlock the inputs');
  $(p.id).querySelectorAll('input')[p.ans].checked = true; click('bCheck');
  const rec = Y.window.__X.REC.ionCharge; ok(rec.n === 1 && rec.fixed === 1, 'train', `retry changed the record: ${JSON.stringify(rec)}`);
  ok($('bRetry').classList.contains('hidden'), 'train', 'Try again still showing after a fix');
  // hints step through the worked solution and never print the final step
  q = next('healthTablets'); const steps = Y.window.eval('hintSteps')(q); ok(steps.length === 3, 'hints', `healthTablets has ${steps.length} hint levels`);
  for (let i = 0; i < 5; i++) click('bHint');
  const shown = [...$(q.qid).querySelectorAll('.fb.hint')]; ok(shown.length === 3 && $('bHint').disabled, 'hints', `${shown.length} hints shown, button disabled ${$('bHint').disabled}`);
  ok(!shown.some(h => h.innerHTML.includes('class="ans"')), 'hints', 'a hint shows the final answer');
  fillKey(q, d); click('bCheck'); ok(Y.window.__X.REC.healthTablets.help === 1 && !Y.window.__X.REC.healthTablets.own, 'hints', 'a hinted answer is recorded as independent');
  ok($(q.qid).querySelectorAll('.fb.hint').length === 3, 'hints', 'checking wipes the hints');
  // show solution without trying: recorded as a 0 with help, no retry
  q = next('molarMass'); click('bShow'); ok($('bRetry').classList.contains('hidden') && Y.window.__X.REC.molarMass.n === 1 && Y.window.__X.REC.molarMass.help === 1, 'train', 'show solution record/retry state');
  // Weak Spots renders evidence labels and a prerequisite suggestion
  for (let i = 0; i < 3; i++) { q = next('densityLab'); d.getElementById(q.allParts[0].id).value = '1'; click('bCheck'); }
  d.querySelector('[data-m="weak"]').click(); const wl = strip($('weakList').innerHTML);
  ok(/Needs work/.test(wl) && /Too early to tell/.test(wl), 'weak', 'status labels missing: ' + wl.slice(0, 160));
  ok(/Start here/.test(wl) && /Density as a conversion factor/.test(wl), 'weak', 'no prerequisite suggestion for density by displacement: ' + wl.slice(0, 200));
  // mock: in progress is protected from an exam switch and an accidental grade
  d.querySelector('[data-m="mock"]').click(); const M = S.mock; const q0 = M.qs[0]; d.getElementById(q0.allParts[0].id).value = '3';
  Y.window.confirm = () => false; d.querySelector('.exam-card[data-e="2"]').click(); ok(S.exam === 1 && S.mock === M, 'mock', 'switching exams threw away a mock in progress');
  click('bGrade'); ok(!M.graded, 'mock', 'grade ran without confirmation');
  const T = []; Y.window.ddTrack = o => T.push(o);
  Y.window.confirm = () => true; click('bGrade');
  ok(T.length === M.qs.length && T.filter(t => t.slip === 'blank').length === M.qs.length - 1 && T[0].slip !== 'blank' && T.every(t => t.mode === 'Mock Exam'), 'track', 'mock exam should log unanswered questions as blank, not wrong: ' + JSON.stringify(T.slice(0, 3))); ok(M.graded && /About this score/.test($('result').textContent), 'mock', 'graded mock missing the score note');
  ok(!Y.errors.length, 'train', 'page errors: ' + Y.errors.join(' | '));
}

// student-typed answers that are right but written a little differently
{
  const F = (raw, ans) => X.gradeFormula(raw, ans, true).score;
  ok(F('HCl(aq)', 'HCl') === 1 && F('H2SO4 (aq)', 'H2SO4') === 1 && F('NaCl(s)', 'NaCl') === 1 && F('H2O(l)', 'H2O') === 1 && F('O2(g)', 'O2') === 1, 'grader', 'state labels like (aq) should not make a correct formula wrong');
  ok(F('Ca(NO3)2(aq)', 'Ca(NO3)2') === 1 && F('Cu(OH)2(s)', 'Cu(OH)2') === 1, 'grader', 'state label after a polyatomic group');
  ok(X.gradeText('hydrochloric acid (aq)', ['hydrochloric acid']).score === 1, 'grader', 'acid name with (aq) should count');
}
/* units typed after the number, including units with powers (s⁻¹, s^-1, 1/s, J·s) */
for (const [u, v] of [['2.51 g Ca / g O',2.51],['2.51 g Ca/g O',2.51],['2.51 gCa/gO',2.51],['0.75 mol per L',0.75],['5.64 × 10^14 s^-1',5.64e14],['5.64 × 10^14 s⁻¹',5.64e14],['5.64×10^14s^-1',5.64e14],['5.64 x 10^14 1/s',5.64e14],['3.46 × 10^6 m s^-1',3.46e6],['6.02 x 10^23 mol^-1',6.02e23],['6.626e-34 J s',6.626e-34],['6.626 × 10^-34 J·s',6.626e-34],['2.70 g/cm^3',2.7],['2.0 × 10⁻³ mol',2e-3],['-92 kJ/mol',-92],['1.5E-4 M',1.5e-4],['6.02x10^23',6.02e23],['12.30 mL',12.3],['40.0%',40]]) { checks++; const got = X.numVal(X.stripUnit(u)); if (!(Math.abs(got - v) <= Math.abs(v) * 1e-9)) fails.push(`unit: ${u} read as ${got}`); }
console.log(`${checks} checks, ${TYPES.length} generators × ${N}, ${X.BANK_SNAPSHOT.length} bank items`);
if (process.env.NOTES) for (const t in notes) console.log('  sf', t, [...notes[t]].join('; '));
if (fails.length) { console.log(`\n${fails.length} FAIL${fails.length > 1 ? 'S' : ''}:`); fails.forEach(f => console.log(' ✗ ' + f)); process.exit(1); }
console.log('all checks pass');
