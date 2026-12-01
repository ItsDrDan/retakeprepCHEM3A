// Independent chemistry reference used by check.js. Written separately from index.html on purpose:
// nothing here calls the game's own parser, mass table, configuration builder or answer keys.

// conventional atomic masses (IUPAC abridged, as printed on a typical intro periodic table)
const MASS = { H: 1.008, He: 4.0026, Li: 6.94, Be: 9.0122, B: 10.81, C: 12.011, N: 14.007, O: 15.999, F: 18.998, Ne: 20.180, Na: 22.990, Mg: 24.305, Al: 26.982, Si: 28.085, P: 30.974, S: 32.06, Cl: 35.45, Ar: 39.95, K: 39.098, Ca: 40.078, Sc: 44.956, Ti: 47.867, V: 50.942, Cr: 51.996, Mn: 54.938, Fe: 55.845, Co: 58.933, Ni: 58.693, Cu: 63.546, Zn: 65.38, Ga: 69.723, Ge: 72.630, As: 74.922, Se: 78.971, Br: 79.904, Kr: 83.798, Rb: 85.468, Sr: 87.62, Ag: 107.87, Cd: 112.41, Sn: 118.71, I: 126.90, Xe: 131.29, Cs: 132.91, Ba: 137.33, Au: 196.97, Hg: 200.59, Pb: 207.2 };
const Z = { H: 1, He: 2, Li: 3, Be: 4, B: 5, C: 6, N: 7, O: 8, F: 9, Ne: 10, Na: 11, Mg: 12, Al: 13, Si: 14, P: 15, S: 16, Cl: 17, Ar: 18, K: 19, Ca: 20, Sc: 21, Ti: 22, V: 23, Cr: 24, Mn: 25, Fe: 26, Co: 27, Ni: 28, Cu: 29, Zn: 30, Ga: 31, Ge: 32, As: 33, Se: 34, Br: 35, Kr: 36, Rb: 37, Sr: 38, Ag: 47, Cd: 48, Sn: 50, I: 53, Xe: 54, Cs: 55, Ba: 56, Au: 79, Hg: 80, Pb: 82 };
const GROUP = { H: 1, Li: 1, Na: 1, K: 1, Rb: 1, Cs: 1, Be: 2, Mg: 2, Ca: 2, Sr: 2, Ba: 2, B: 13, Al: 13, Ga: 13, C: 14, Si: 14, Ge: 14, Sn: 14, Pb: 14, N: 15, P: 15, As: 15, O: 16, S: 16, Se: 16, F: 17, Cl: 17, Br: 17, I: 17, He: 18, Ne: 18, Ar: 18, Kr: 18, Xe: 18 };
const PAULING = { H: 2.20, Li: 0.98, Be: 1.57, B: 2.04, C: 2.55, N: 3.04, O: 3.44, F: 3.98, Na: 0.93, Mg: 1.31, Al: 1.61, Si: 1.90, P: 2.19, S: 2.58, Cl: 3.16, K: 0.82, Ca: 1.00, Br: 2.96, Sr: 0.95, I: 2.66, Ba: 0.89 };
// atomic radius (pm) and first ionization energy (kJ/mol)
const RADIUS = { Li: 152, Be: 112, B: 85, C: 77, N: 75, O: 73, F: 72, Na: 186, Mg: 160, Al: 143, Si: 118, P: 110, S: 103, Cl: 99, K: 227, Rb: 248, Cs: 265, Ca: 197, Sr: 215, Ba: 222, Br: 114, I: 133 };
const IE1 = { Li: 520, Be: 899, B: 801, C: 1086, N: 1402, O: 1314, F: 1681, Na: 496, Mg: 738, Al: 578, Si: 786, P: 1012, S: 1000, Cl: 1251, K: 419, Rb: 403, Cs: 376, Ca: 590, Sr: 550, Ba: 503, Br: 1140, I: 1008 };
// normal boiling points (°C; CO2 sublimes)
const BP = { CH4: -161.5, H2S: -60, H2O: 100, F2: -188, HCl: -85, HF: 19.5, CO2: -78.5, SO2: -10, N2: -196, CH2O: -19, CH3OH: 64.7, He: -269, Ne: -246, Ar: -186, C3H8: -42, C8H18: 125.6, C5H12: 36.1, C6H14: 68.7, CH3CH2OH: 78.4, 'C3H5(OH)3': 290 };
// 25 °C viscosity (mPa·s) and surface tension (mN/m)
const VISC = { C5H12: 0.22, C6H14: 0.30, C8H18: 0.51, CH3CH2OH: 1.07, H2O: 0.89, 'C3H5(OH)3': 934 };
const SURF = { C5H12: 15.5, C6H14: 17.9, C8H18: 21.1, CH3CH2OH: 22.0, H2O: 72.0, 'C3H5(OH)3': 63.4 };

// ---------- formula parsing ----------
function atoms(f) {
  f = String(f).replace(/[₀-₉]/g, c => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).replace(/\s/g, '');
  const total = {};
  for (const part of f.split(/[·.*]/)) {
    const m = part.match(/^(\d+)(.*)$/), k = m ? +m[1] : 1, body = m ? m[2] : part;
    let i = 0;
    const group = () => {
      const out = {};
      while (i < body.length && body[i] !== ')') {
        let sub;
        if (body[i] === '(') { i++; sub = group(); if (body[i] !== ')') throw new Error('paren ' + f); i++; }
        else { const e = body.slice(i).match(/^[A-Z][a-z]?/); if (!e) throw new Error('bad ' + f); i += e[0].length; if (!(e[0] in MASS)) throw new Error('element ' + e[0]); sub = { [e[0]]: 1 }; }
        const n = body.slice(i).match(/^\d+/); const c = n ? +n[0] : 1; if (n) i += n[0].length;
        for (const el in sub) out[el] = (out[el] || 0) + sub[el] * c;
      }
      return out;
    };
    const g = group(); if (i !== body.length) throw new Error('trailing ' + f);
    for (const el in g) total[el] = (total[el] || 0) + g[el] * k;
  }
  return total;
}
const molar = f => Object.entries(atoms(f)).reduce((s, [e, n]) => s + MASS[e] * n, 0);
const sameAtoms = (a, b) => { const A = atoms(a), B = atoms(b); const k = new Set([...Object.keys(A), ...Object.keys(B)]); for (const e of k) if ((A[e] || 0) !== (B[e] || 0)) return false; return true; };
const gcd = (a, b) => b ? gcd(b, a % b) : a;

// ---------- ions ----------
const CATION_CHARGE = { Li: 1, Na: 1, K: 1, Rb: 1, Cs: 1, Ag: 1, NH4: 1, Be: 2, Mg: 2, Ca: 2, Sr: 2, Ba: 2, Zn: 2, Cd: 2, Al: 3, Ga: 3 };
const ANION = { N: [-3, 'nitride'], P: [-3, 'phosphide'], O: [-2, 'oxide'], S: [-2, 'sulfide'], Se: [-2, 'selenide'], F: [-1, 'fluoride'], Cl: [-1, 'chloride'], Br: [-1, 'bromide'], I: [-1, 'iodide'],
  NO3: [-1, 'nitrate'], NO2: [-1, 'nitrite'], SO4: [-2, 'sulfate'], SO3: [-2, 'sulfite'], PO4: [-3, 'phosphate'], CO3: [-2, 'carbonate'], HCO3: [-1, 'hydrogen carbonate'], OH: [-1, 'hydroxide'], CN: [-1, 'cyanide'], C2H3O2: [-1, 'acetate'], ClO4: [-1, 'perchlorate'], ClO3: [-1, 'chlorate'], ClO2: [-1, 'chlorite'], ClO: [-1, 'hypochlorite'], MnO4: [-1, 'permanganate'], CrO4: [-2, 'chromate'], Cr2O7: [-2, 'dichromate'], HSO4: [-1, 'hydrogen sulfate'], HPO4: [-2, 'hydrogen phosphate'], H2PO4: [-1, 'dihydrogen phosphate'] };
// split an ionic formula written cation-first into [cation, nCation, anion, nAnion]
function splitIonic(f) {
  const m = f.match(/^(\(NH4\)(\d+)|NH4|[A-Z][a-z]?)(\d*)(.*)$/); if (!m) return null;
  let cat, nc;
  if (m[1].startsWith('(NH4)')) { cat = 'NH4'; nc = +m[2]; } else { cat = m[1]; nc = m[3] ? +m[3] : 1; }
  let rest = m[1].startsWith('(NH4)') ? m[3] + m[4] : m[4], an, na;
  const p = rest.match(/^\((.+)\)(\d+)$/);
  if (p) { an = p[1]; na = +p[2]; }
  else if (/^[A-Z][a-z]?\d*$/.test(rest)) { const q = rest.match(/^([A-Z][a-z]?)(\d*)$/); an = q[1]; na = q[2] ? +q[2] : 1; }
  else { an = rest; na = 1; }
  return [cat, nc, an, na];
}
// solubility rules as printed on a typical intro "green sheet"
function soluble(f) {
  const s = splitIonic(f); if (!s) return null; const [c, , a] = s;
  if (['Li', 'Na', 'K', 'Rb', 'Cs', 'NH4'].includes(c)) return true;
  if (['NO3', 'C2H3O2'].includes(a)) return true;
  if (['Cl', 'Br', 'I'].includes(a)) return !['Ag', 'Pb', 'Hg2'].includes(c);
  if (a === 'SO4') return !['Sr', 'Ba', 'Pb', 'Ca'].includes(c);
  if (['OH', 'S', 'CO3', 'PO4', 'CrO4'].includes(a)) return false;
  return null;
}

// ---------- electron configurations ----------
const AUFBAU = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p'];
const CAPS = { s: 2, p: 6, d: 10, f: 14 };
const EXCEPTIONS = { 24: { '4s': 1, '3d': 5 }, 29: { '4s': 1, '3d': 10 }, 47: { '5s': 1, '4d': 10 }, 79: { '6s': 1, '5d': 10 } };
function configOf(z) {
  const out = {}; let left = z;
  for (const o of AUFBAU) { if (left <= 0) break; const n = Math.min(CAPS[o[1]], left); out[o] = n; left -= n; }
  if (EXCEPTIONS[z]) Object.assign(out, EXCEPTIONS[z]);
  return out;
}

// ---------- oxidation states (fixed-rule elements, then solve for the target) ----------
function oxState(target, f, charge = 0) {
  const POLY = { SO4: -2, NO3: -1 };
  for (const [ion, q] of Object.entries(POLY)) { const m = f.match(new RegExp('^([A-Z][a-z]?)(\\d*)\\(?' + ion + '\\)?(\\d*)$')); if (m && m[1] === target) return -(q * (+m[3] || 1)) / (+m[2] || 1); }
  const a = atoms(f); const fixed = { Li: 1, Na: 1, K: 1, Mg: 2, Ca: 2, Ba: 2, Al: 3, H: 1, O: -2, F: -1 };
  if (Object.keys(a).length === 1) return 0;
  let s = 0;
  for (const [e, n] of Object.entries(a)) {
    if (e === target) continue;
    let v = fixed[e];
    if (v == null && ['Cl', 'Br', 'I'].includes(e)) v = -1;
    if (v == null) return null;
    s += v * n;
  }
  return (charge - s) / a[target];
}

// ---------- VSEPR from valence electrons (central atom listed in MOLS) ----------
const VALENCE = e => GROUP[e] > 12 ? GROUP[e] - 10 : GROUP[e];
function vsepr(f, central) {
  const a = atoms(f); let V = 0; for (const [e, n] of Object.entries(a)) V += VALENCE(e) * n;
  const outer = []; for (const [e, n] of Object.entries(a)) for (let i = 0; i < n - (e === central ? 1 : 0); i++) outer.push(e);
  const need = outer.reduce((s, e) => s + (e === 'H' ? 2 : 8), 0);
  let left = V - need; // electrons left for the central atom's lone pairs (multiple bonds already absorbed)
  let lp = Math.max(0, left / 2);
  // B and Be are electron-deficient: no lone pairs, fewer than an octet
  if (['B', 'Be'].includes(central)) lp = 0;
  const groups = outer.length + lp;
  const shape = { '2,0': 'linear', '3,0': 'trigonal planar', '3,1': 'bent', '4,0': 'tetrahedral', '4,1': 'trigonal pyramidal', '4,2': 'bent' }[groups + ',' + lp];
  const angle = { '2,0': 180, '3,0': 120, '3,1': 120, '4,0': 109.5, '4,1': 107, '4,2': 104.5 }[groups + ',' + lp];
  // lone pairs on the central atom make the molecule asymmetric (H2S, PH3 are polar even with weakly polar bonds)
  const symmetric = lp === 0 && new Set(outer).size === 1;
  const polarBonds = outer.some(e => Math.abs((PAULING[e] || 0) - (PAULING[central] || 0)) >= 0.4);
  return { V, lp, groups, shape, angle, polarity: symmetric || (lp === 0 && !polarBonds) ? 'nonpolar' : 'polar' };
}

// ---------- names ----------
const EL_NAME = { H: 'hydrogen', B: 'boron', C: 'carbon', N: 'nitrogen', O: 'oxygen', F: 'fluorine', Si: 'silicon', P: 'phosphorus', S: 'sulfur', Cl: 'chlorine', Se: 'selenium', Br: 'bromine', I: 'iodine', Xe: 'xenon' };
const IDE = { O: 'oxide', F: 'fluoride', Cl: 'chloride', Br: 'bromide', I: 'iodide', S: 'sulfide', N: 'nitride', P: 'phosphide', Se: 'selenide' };
const PRE = ['', 'mono', 'di', 'tri', 'tetra', 'penta', 'hexa', 'hepta', 'octa', 'nona', 'deca'];
function molecularName(f) {
  const parts = [...f.matchAll(/([A-Z][a-z]?)(\d*)/g)].map(m => [m[1], m[2] ? +m[2] : 1]);
  if (parts.length !== 2) return null;
  const [[a, na], [b, nb]] = parts;
  let second = PRE[nb] + IDE[b];
  second = second.replace(/([ao])oxide$/, 'oxide');
  return (na > 1 ? PRE[na] : '') + EL_NAME[a] + ' ' + second;
}
const OXYACID = { NO3: 'nitric', NO2: 'nitrous', SO4: 'sulfuric', SO3: 'sulfurous', PO4: 'phosphoric', ClO4: 'perchloric', ClO3: 'chloric', ClO2: 'chlorous', ClO: 'hypochlorous', CO3: 'carbonic', C2H3O2: 'acetic', CrO4: 'chromic' };
const BINARY = { Cl: 'hydrochloric', Br: 'hydrobromic', I: 'hydroiodic', F: 'hydrofluoric', S: 'hydrosulfuric', CN: 'hydrocyanic' };
function acidName(f) {
  const m = f.match(/^H(\d*)(.+)$/); if (!m) return null; const an = m[2];
  if (BINARY[an]) return BINARY[an] + ' acid';
  if (OXYACID[an]) return OXYACID[an] + ' acid';
  return null;
}

// ---------- numbers as written ----------
// significant figures of a number exactly as printed (trailing zeros count only with a decimal point)
function sigFigsOf(str) {
  let s = String(str).replace(/,/g, '').replace(/\s/g, '');
  s = s.replace(/[×x]10.*$/, '');
  const m = s.match(/^[+\-−]?(\d*)(\.?)(\d*)$/); if (!m) return null;
  const hasDot = m[2] === '.';
  let digits = (m[1] + m[3]).replace(/^0+/, '');
  if (!digits) return hasDot ? m[3].length || 1 : 1;
  if (!hasDot) digits = digits.replace(/0+$/, '');
  return digits.length;
}
function decimalsOf(str) { const s = String(str).replace(/,/g, '').trim(); return s.includes('.') ? s.split('.')[1].length : 0; }
// exact decimal arithmetic on printed strings (BigInt), round half up
function dec(str) { const s = String(str).replace(/,/g, '').trim(); const neg = s.startsWith('-'); const t = s.replace(/^[+-]/, ''); const [i, f = ''] = t.split('.'); return { n: BigInt((neg ? '-' : '') + (i + f || '0')), scale: f.length }; }
function decAdd(...xs) { const sc = Math.max(...xs.map(x => x.scale)); return { n: xs.reduce((s, x) => s + x.n * 10n ** BigInt(sc - x.scale), 0n), scale: sc }; }
function decRound(x, d) { // round to d decimal places (d may be negative)
  if (x.scale <= d) return x; const div = 10n ** BigInt(x.scale - d); const neg = x.n < 0n; const a = neg ? -x.n : x.n;
  let q = a / div; if ((a % div) * 2n >= div) q++; return { n: neg ? -q : q, scale: d };
}
function decRoundSig(x, sf) { const a = (x.n < 0n ? -x.n : x.n).toString(); const msd = a.length - 1 - x.scale; return decRound(x, sf - 1 - msd); }
const decNum = x => x.scale >= 0 ? Number(x.n) / 10 ** x.scale : Number(x.n) * 10 ** -x.scale;

module.exports = { MASS, Z, GROUP, PAULING, RADIUS, IE1, BP, VISC, SURF, atoms, molar, sameAtoms, gcd, CATION_CHARGE, ANION, splitIonic, soluble, configOf, CAPS, AUFBAU, oxState, vsepr, VALENCE, molecularName, acidName, sigFigsOf, decimalsOf, dec, decAdd, decRound, decRoundSig, decNum };
