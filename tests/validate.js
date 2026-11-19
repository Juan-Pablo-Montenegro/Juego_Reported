// Valida el contenido: cada ítem tiene una solución aceptada, las pistas se localizan en la cita y se cumplen.
const E = require('../js/engine.js');
const R = require('../js/rules.js');
const C = require('../js/content.js');
let fail = 0, n = 0;
const bad = (id, m) => { fail++; console.log('✗', id, m); };
for (const id in C.ITEMS) {
  const it = C.ITEMS[id]; n++;
  let c;
  try { c = E.compileItem(it); } catch (e) { bad(id, e.message); continue; }
  const r = E.evaluate(it, c.canonical);
  if (!r.ok) bad(id, 'canónica no aceptada: ' + c.canonical);
  const m = E.mapCluesToQuote(it);
  if (m.map._missing) bad(id, 'pista no localizada en la cita: ' + m.map._missing.join(','));
  const head = E.fixedHead(c.verbs[0], it.s, it.l);
  const bodyOnlyThat = E.stripHead(it, E.tokenize(head + ' that'));
  const canonBody = E.stripHead(it, E.tokenize(c.canonical));
  for (const cl of c.clues) {
    if (!R.RULES[cl.rule]) bad(id, 'regla desconocida ' + cl.rule);
    if (!E.clueMet(cl, canonBody)) bad(id, 'pista no cumplida por el cuerpo de la canónica: ' + cl.rule + ' ' + cl.from + ' (' + c.canonical + ')');
    if (!cl.absent && E.clueMet(cl, bodyOnlyThat)) bad(id, 'falso positivo al escribir solo "that": ' + cl.rule + ' ' + cl.from);
  }
  for (const v of c.verbs) if (!R.VERB_CARDS[v]) bad(id, 'verbo sin tarjeta ' + v);
  for (const rr of (it.r || [])) if (!R.RULES[rr]) bad(id, 'regla extra desconocida ' + rr);
  if (it.pick && Array.isArray(it.pick)) for (const v of it.pick) if (!E.HEADS[v]) bad(id, 'pick desconocido ' + v);
}
// casos sueltos
const T = (id, ans, exp) => { const r = E.evaluate(C.ITEMS[id], ans); if (r.ok !== exp) bad(id, `«${ans}» esperado ${exp} obtenido ${r.ok}`); };
T('a1-01', 'Iris told me that she was the director.', true);
T('a1-01', "Iris told me she's the director", false);
T('a1-01', 'She told me Iris was the director', true);
T('a1-01', 'Iris told me that she is the director.', false);
T('a1-13', "Vera told Finn she hadn't removed the lens", true);
T('a1-20', "Finn told me he'd give me a copy of the log.", true);
T('a1-22', 'Vera said the lens was very fragile', true);
T('a1-22', 'Vera said Finn the lens was very fragile', false);
T('a2-01', 'I asked Finn if he was the archive keeper.', true);
T('a2-01', 'I asked Finn if he was the archive keeper?', false);
T('a2-06', 'I asked Finn where was the log', false);
T('a2-06', 'I asked Finn where the log was', true);
T('a2-15', "Iris told Vera not to open the case", true);
T('a2-15', "Iris told Vera don't open the case", false);
T('a3-09', 'Theo told Vera he would test the lens the next day', true);
T('a3-09', 'Theo told Vera he would test the lens tomorrow', false);
T('a3-18', 'Finn promised to send me the original form', true);
T('a3-18', 'Finn promised that he would send me the original form', true);
T('a3-24', 'Vera said she can see the cold storage door', true);
T('a3-24', 'Vera told me she could see the cold storage door', true);
const s = E.evaluate(C.ITEMS['a1-24'], 'Vera told me glass expanded when it got hot');
if (!s.ok || !s.soft) bad('a1-24', 'variante suave no detectada');
console.log(`\n${n} ítems revisados · ${fail ? fail + ' errores' : 'todo correcto'}`);
process.exit(fail ? 1 : 0);
