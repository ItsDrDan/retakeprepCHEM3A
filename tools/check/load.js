// Load index.html into jsdom (no network) and expose its top-level globals as window.__X.
const fs = require('fs'), path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
const NAMES = ['G','EXAMS','gradeNum','gradePart','gradeQ','gradeText','gradeCfg','parseCfg','sigFigs','numVal','evalExpr','stripUnit','fmt','config','nobleCfg','nobleStr','cfgStr','countAtoms','sameFormula','molarMass','E','ELS','ION','POLY','ionic','CATIONS','ANIONS','RXN','RXN2','MOLS','OX','REDOX','NET','EMP','SOL','PPT','BP','LIQ','IMF','RES','SPECIES','VAL','EN','renderQ','wireInteractive','readPart','answered','BANKQ','BANK_SNAPSHOT','bankSec','bankPool','bankToQ','smartFormat','toPlain','secFor','poolFor','TYPE_NAMES','SLIPTXT','state','MOLEC','ACIDS','TM','CP','sciStr','numStr','formulaNotation','SKILLS','skillOf','CMPDS','EN_LINES','SOLIDS','DIATOMIC','PREFIX','molAlts','POLY_ALT','ANION_NAME','METRIC','REC','J','BADGES','buildMock','gradeFormula','HINTS','RTYPES','SHORT'];
function load(dir, opts = {}) {
  let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  html = html.replace(/<script src="https?:[^"]*"[^>]*><\/script>/g, '');
  html = html.replace(/<script src="(book-data|examtools)\.js"><\/script>/g, '');
  const exp = NAMES.map(n => `${n}:typeof ${n}!=='undefined'?${n}:undefined`).join(',');
  html = html.replace(/<\/script>(?![\s\S]*<\/script>)/, `;try{window.__X={${exp}}}catch(e){window.__XERR=String(e)}</script>`);
  const errors = [], vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(String(e.message || e)));
  if (opts.console) vc.sendTo(console, { omitJSDOMErrors: true });
  const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://itsdrdan.github.io/retakeprepCHEM3A/', virtualConsole: vc, pretendToBeVisual: true,
    beforeParse(w) { w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {}; w.fetch = () => Promise.reject('nofetch'); w.confirm = () => true; if (opts.storage) for (const [k, v] of Object.entries(opts.storage)) w.localStorage.setItem(k, v); } });
  const X = dom.window.__X; if (!X) throw new Error('export failed ' + dom.window.__XERR + ' ' + errors.slice(0, 3).join(' | '));
  X.window = dom.window; X.document = dom.window.document; X.errors = errors; return X;
}
module.exports = load;
