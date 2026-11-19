// Pruebas de humo de DOM, flujo de juego y compatibilidad de entradas
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const gameSrc = fs.readFileSync(path.join(root, 'js', 'game.js'), 'utf8');

const E = require('../js/engine.js');
const R = require('../js/rules.js');
const C = require('../js/content.js');

let fail = 0;
const bad = (msg) => { fail++; console.log('✗', msg); };

// 1. Verificar que todos los IDs estáticos usados en game.js existen en index.html
const htmlIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]));
const dynamicIds = new Set([
  'tContinue', 'tNew', 'tChapters', 'tPractice', 'tNotebook', 'tMusic', 'tFront',
  'btnDiscOk', 'btnDiscHome', 'btnShowSol', 'dedWhy', 'dedNext', 'dedHome',
  'sumNext', 'sumTitle', 'sumAgain', 'fpFiles', 'fpTitle', 'nbClose', 'nbHome',
  'nbDetail', 'actHome', 'mResume', 'mNotebook', 'mChapters', 'mPractice',
  'mMusic', 'mTitle'
]);
for (const m of gameSrc.matchAll(/\$\('([^']+)'\)/g)) {
  const id = m[1];
  if (!htmlIds.has(id) && !dynamicIds.has(id)) bad('ID inexistente en index.html: #' + id);
}

// 2. Verificar que todos los assets referenciados existen en disco
const bgFiles = ['title', 'atrium', 'control', 'archive', 'workshop', 'dome', 'coldstorage'];
for (const b of bgFiles) {
  if (!fs.existsSync(path.join(root, 'assets', 'bg', b + '.jpg'))) bad('Falta fondo: ' + b + '.jpg');
}
for (const ch of ['iris', 'theo', 'vera', 'finn', 'quinn']) {
  if (!fs.existsSync(path.join(root, 'assets', 'chars', ch + '.jpg'))) bad('Falta retrato: ' + ch + '.jpg');
}
const pairKeys = new Set();
for (const id in C.ITEMS) {
  const it = C.ITEMS[id];
  if (it.l && it.l !== 'Quinn') pairKeys.add(it.s.toLowerCase() + '_to_' + it.l.toLowerCase());
}
for (const pk of pairKeys) {
  if (!fs.existsSync(path.join(root, 'assets', 'chars', pk + '.jpg'))) bad('Falta ilustración conjunta: ' + pk + '.jpg');
}
for (const tr of ['venus', 'covert']) {
  if (!fs.existsSync(path.join(root, 'assets', 'audio', tr + '.mp3'))) bad('Falta pista de audio: ' + tr + '.mp3');
}

// 3. Verificar detección de frase completa vs continuación en los 79 ítems
function looksLikeFullSentence(raw, item) {
  const s = String(raw || '').trim().toLowerCase().replace(/^["'\u201c\u2018]+/, '');
  const sp = E.PEOPLE[item.s];
  const speakers = sp && sp.self ? ['i'] : [item.s.toLowerCase(), sp ? sp.s : ''];
  const verbs = ['told', 'said', 'claimed', 'explained', 'promised', 'warned', 'asked', 'advised', 'encouraged', 'wanted\\s+to\\s+know', 'wondered'];
  const re = new RegExp('^(' + speakers.filter(Boolean).join('|') + ')\\s+(' + verbs.join('|') + ')\\b');
  return re.test(s);
}

let checkedItems = 0;
for (const id in C.ITEMS) {
  checkedItems++;
  const it = C.ITEMS[id];
  const c = E.compileItem(it);
  const canon = c.canonical.replace(/\.$/, '');
  const head = E.fixedHead(c.verbs[0], it.s, it.l);

  if (!looksLikeFullSentence(canon, it)) {
    bad(id + ': looksLikeFullSentence dio false para la canónica "' + canon + '"');
  }
  if (!canon.toLowerCase().startsWith(head.toLowerCase() + ' ')) {
    bad(id + ': la canónica "' + canon + '" no empieza con fixedHead "' + head + '"');
  } else {
    const cont = canon.slice(head.length + 1);
    if (looksLikeFullSentence(cont, it)) {
      bad(id + ': looksLikeFullSentence dio true erróneamente para continuación "' + cont + '"');
    }
    const rCont = E.evaluate(it, head + ' ' + cont);
    if (!rCont.ok) bad(id + ': falló evaluación con continuación "' + cont + '"');
  }
}

// 4. Smoke test de arranque y navegación básica de game.js en sandbox DOM
function makeEl(id) {
  const classes = new Set();
  const children = [];
  const el = {
    id: id || '',
    value: '',
    textContent: '',
    _innerHTML: '',
    disabled: false,
    dataset: {},
    style: { setProperty() {}, removeProperty() {} },
    classList: {
      add: (...cs) => cs.forEach(c => classes.add(c)),
      remove: (...cs) => cs.forEach(c => classes.delete(c)),
      toggle: (c, force) => {
        if (force === undefined) { if (classes.has(c)) classes.delete(c); else classes.add(c); }
        else if (force) classes.add(c); else classes.delete(c);
      },
      contains: c => classes.has(c)
    },
    querySelector: () => makeEl(),
    querySelectorAll: () => [],
    addEventListener: () => {},
    focus: () => {},
    blur: () => {},
    closest: () => null,
    getContext: () => ({ clearRect() {}, beginPath() {}, arc() {}, fill() {} }),
    offsetWidth: 0,
    children
  };
  Object.defineProperty(el, 'innerHTML', {
    get: () => el._innerHTML,
    set: (v) => {
      el._innerHTML = String(v);
      // registrar IDs dinámicos en el árbol simulado
      for (const m of el._innerHTML.matchAll(/id="([^"]+)"/g)) {
        if (!domMap.has(m[1])) domMap.set(m[1], makeEl(m[1]));
      }
    }
  });
  return el;
}

const domMap = new Map();
for (const id of htmlIds) domMap.set(id, makeEl(id));
const bodyEl = makeEl('body');
const keyListeners = [];
const docStub = {
  body: bodyEl,
  activeElement: null,
  getElementById: (id) => {
    if (!domMap.has(id)) domMap.set(id, makeEl(id));
    return domMap.get(id);
  },
  querySelector: () => makeEl(),
  querySelectorAll: () => [],
  addEventListener: (ev, fn) => { if (ev === 'keydown') keyListeners.push(fn); }
};
const store = new Map();
const soundStub = {
  enabled: true,
  musicEnabled: true,
  theme: 'venus',
  play() {},
  startAmbient() {},
  stopAmbient() {},
  setTheme(t) { soundStub.theme = t; }
};
const winStub = {
  Engine: E,
  Rules: R,
  Content: C,
  Sound: soundStub,
  innerWidth: 1280,
  innerHeight: 720,
  addEventListener: () => {},
  location: { protocol: 'file:' },
  localStorage: {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  },
  fetch: () => Promise.resolve({ ok: false }),
  requestAnimationFrame: () => 0,
  confirm: () => true,
  document: docStub,
  setTimeout, clearTimeout, setInterval, clearInterval
};
winStub.window = winStub;
winStub.globalThis = winStub;

const fireKey = key => keyListeners.forEach(fn => fn({ key, preventDefault() {} }));

try {
  vm.runInNewContext(gameSrc, winStub, { filename: 'js/game.js' });
  const tm = domMap.get('titleMenu');
  if (!tm.innerHTML.includes('tNew')) bad('titleMenu no renderizó el botón de inicio');
  if (!tm.innerHTML.includes('tMusic')) bad('titleMenu no renderizó el botón de silenciar música');

  // Probar silenciar / reactivar música desde menú de inicio
  domMap.get('tMusic').onclick();
  if (soundStub.musicEnabled !== false) bad('tMusic no silenció la música');
  domMap.get('tMusic').onclick();
  if (soundStub.musicEnabled !== true) bad('tMusic no reactivó la música');

  // Probar botones principales
  domMap.get('tChapters').onclick();
  if (!domMap.get('chapterList').innerHTML.includes('The Empty Case')) bad('chapterList no renderizó los 3 actos');
  domMap.get('tNotebook').onclick();
  if (!domMap.get('nbPanel').innerHTML.includes('Reporter')) bad('nbPanel no renderizó el cuaderno');
  domMap.get('nbHome').onclick();
  if (!domMap.get('title').classList.contains('on')) bad('nbHome no volvió al menú principal');

  // Probar avanzar y retroceder diálogos con ArrowRight / ArrowLeft
  domMap.get('tNew').onclick();
  if (!domMap.get('actcard').classList.contains('on')) bad('tNew no mostró la tarjeta del acto');
  fireKey('ArrowRight'); // cierra tarjeta de acto y abre paso 0
  if (!domMap.get('stage').classList.contains('narrating')) bad('No inició la narración del paso 0');
  const text0 = C.ACTS[0].scenes[0].steps[0].t;
  const text1 = C.ACTS[0].scenes[0].steps[1].t;
  fireKey('ArrowRight'); // completa texto del paso 0
  fireKey('ArrowRight'); // avanza al paso 1
  fireKey('ArrowRight'); // completa texto del paso 1
  if (domMap.get('nText').textContent !== text1) bad('ArrowRight no avanzó al diálogo 1');
  fireKey('ArrowLeft');  // retrocede al paso 0
  if (domMap.get('nText').textContent !== text0) bad('ArrowLeft no retrocedió al diálogo 0');

  // Volver al menú principal en cualquier momento desde HUD
  domMap.get('btnHome').onclick();
  if (!domMap.get('title').classList.contains('on')) bad('btnHome no volvió al menú principal');

  // Práctica
  domMap.get('tPractice').onclick();
  if (!domMap.get('stage').classList.contains('on')) bad('startPractice no activó #stage');
  if (soundStub.theme !== 'covert') bad('startPractice no cambió el tema musical a covert');
} catch (err) {
  bad('Error de ejecución en game.js: ' + err.stack);
}

console.log(`Smoke check: ${checkedItems} ítems · ${fail ? fail + ' errores' : 'todo correcto'}`);
process.exit(fail ? 1 : 0);
