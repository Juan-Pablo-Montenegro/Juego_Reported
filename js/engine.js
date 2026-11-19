/* REPORTED — motor de evaluación (sin dependencias, funciona en navegador y en Node) */
(function (root) {
  'use strict';

  // ---------- Personas ----------
  // Quinn es el jugador: cuando le hablan a Quinn, "you" pasa a "I/me/my".
  const PEOPLE = {
    Iris:  { s: 'she', o: 'her', p: 'her', name: 'Iris' },
    Theo:  { s: 'he',  o: 'him', p: 'his', name: 'Theo' },
    Vera:  { s: 'she', o: 'her', p: 'her', name: 'Vera' },
    Finn:  { s: 'he',  o: 'him', p: 'his', name: 'Finn' },
    Quinn: { s: 'I',   o: 'me',  p: 'my',  name: null, self: true }
  };

  function personAlt(who, form) {
    const p = PEOPLE[who];
    if (!p) return who;
    if (p.self) return p[form];
    if (form === 's' || form === 'o') return '{' + p[form] + '|' + p.name + '}';
    return '{' + p.p + '|' + p.name + "'s}";
  }

  function fillPeople(pattern, s, l) {
    return pattern
      .replace(/@Sp/g, personAlt(s, 'p')).replace(/@So/g, personAlt(s, 'o')).replace(/@S/g, personAlt(s, 's'))
      .replace(/@Lp/g, personAlt(l, 'p')).replace(/@Lo/g, personAlt(l, 'o')).replace(/@L/g, personAlt(l, 's'));
  }

  // ---------- Expansión de patrones: [opcional] {a|b} ----------
  function expand(pattern) {
    let i = 0;
    function parseSeq(stop) {
      let results = [''];
      while (i < pattern.length && !stop.includes(pattern[i])) {
        const ch = pattern[i];
        if (ch === '[') {
          i++; const inner = parseSeq([']']); i++;
          inner.push('');
          results = cross(results, inner);
        } else if (ch === '{') {
          i++; const opts = [];
          while (true) {
            opts.push(...parseSeq(['|', '}']));
            if (pattern[i] === '|') { i++; continue; }
            i++; break;
          }
          results = cross(results, opts);
        } else {
          let txt = '';
          while (i < pattern.length && !'[]{}|'.includes(pattern[i])) txt += pattern[i++];
          if (!txt) i++; // carácter suelto: se ignora para no bloquear
          results = results.map(r => r + txt);
        }
      }
      return results;
    }
    function cross(a, b) { const out = []; for (const x of a) for (const y of b) out.push(x + y); return out; }
    return parseSeq([]).map(s => s.replace(/\s+/g, ' ').trim());
  }

  // ---------- Normalización ----------
  const SPELL = {
    labelled: 'labeled', labelling: 'labeling', organise: 'organize', organised: 'organized', centre: 'center',
    neighbours: 'neighbors', neighbour: 'neighbor', colour: 'color', judgement: 'judgment', authorised: 'authorized',
    authorise: 'authorize', travelled: 'traveled', cancelled: 'canceled', gotten: 'got', realise: 'realize',
    realised: 'realized', apologise: 'apologize', apologised: 'apologized', theatre: 'theater', metre: 'meter',
    whilst: 'while', okay: 'ok', ok: 'ok'
  };
  const NT = { "can't": ['can', 'not'], cannot: ['can', 'not'], "won't": ['will', 'not'], "shan't": ['shall', 'not'], "ain't": ['is', 'not'] };

  function tokenize(text) {
    let t = String(text || '').toLowerCase()
      .replace(/[\u2018\u2019\u02bc`´]/g, "'")
      .replace(/[\u201c\u201d"«»]/g, ' ')
      .replace(/[.,;:!?()\u2026]/g, ' ')
      .replace(/\s+/g, ' ').trim();
    if (!t) return [];
    const out = [];
    for (let w of t.split(' ')) {
      w = w.replace(/^'+|'+$/g, function (m, off) { return off === 0 ? '' : m; });
      if (!w) continue;
      if (NT[w]) { out.push(...NT[w]); continue; }
      if (/n't$/.test(w)) { out.push(w.slice(0, -3), 'not'); continue; }
      let m;
      if ((m = w.match(/^(.+)'d$/))) { out.push(m[1], '_d'); continue; }
      if ((m = w.match(/^(.+)'s$/))) { out.push(m[1], '_s'); continue; }
      if ((m = w.match(/^(.+)s'$/))) { out.push(m[1] + 's', '_s'); continue; }
      if ((m = w.match(/^(.+)'m$/))) { out.push(m[1], 'am'); continue; }
      if ((m = w.match(/^(.+)'re$/))) { out.push(m[1], 'are'); continue; }
      if ((m = w.match(/^(.+)'ll$/))) { out.push(m[1], 'will'); continue; }
      if ((m = w.match(/^(.+)'ve$/))) { out.push(m[1], 'have'); continue; }
      w = w.replace(/'/g, '');
      out.push(SPELL[w] || w);
    }
    return out;
  }

  function eq(a, b) {
    if (a === b) return true;
    if (a === '_d') return b === 'had' || b === 'would';
    if (b === '_d') return a === 'had' || a === 'would';
    if (a === '_s') return b === 'is' || b === 'has';
    if (b === '_s') return a === 'is' || a === 'has';
    return false;
  }

  function sameTokens(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!eq(a[i], b[i])) return false;
    return true;
  }

  function containsSeq(tokens, seq) {
    if (!seq.length) return true;
    outer: for (let i = 0; i + seq.length <= tokens.length; i++) {
      for (let j = 0; j < seq.length; j++) if (!eq(tokens[i + j], seq[j])) continue outer;
      return true;
    }
    return false;
  }

  // ---------- Alineación (distancia de edición a nivel de palabra) ----------
  function align(ans, exp) {
    const n = ans.length, m = exp.length;
    const d = [];
    for (let i = 0; i <= n; i++) { d[i] = new Array(m + 1).fill(0); d[i][0] = i; }
    for (let j = 0; j <= m; j++) d[0][j] = j;
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (eq(ans[i - 1], exp[j - 1]) ? 0 : 1));
    }
    const ops = [];
    let i = n, j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + (eq(ans[i - 1], exp[j - 1]) ? 0 : 1)) {
        ops.unshift(eq(ans[i - 1], exp[j - 1]) ? { op: 'ok', a: ans[i - 1], e: exp[j - 1] } : { op: 'sub', a: ans[i - 1], e: exp[j - 1] });
        i--; j--;
      } else if (i > 0 && d[i][j] === d[i - 1][j] + 1) { ops.unshift({ op: 'extra', a: ans[i - 1] }); i--; }
      else { ops.unshift({ op: 'miss', e: exp[j - 1] }); j--; }
    }
    return { dist: d[n][m], ops };
  }

  // ---------- Cabeceras (verbos de reporte) ----------
  const HEADS = {
    // afirmaciones
    told:        { pats: ['{S} told {L} [that]'], label: 'told + person (that)', kind: 'clause' },
    said:        { pats: ['{S} said [that]', '{S} said to {L} [that]'], label: 'said (that)', kind: 'clause' },
    claimed:     { pats: ['{S} claimed [that]'], label: 'claimed (that)', kind: 'clause' },
    explained:   { pats: ['{S} explained [that]', '{S} explained to {L} [that]'], label: 'explained (that)', kind: 'clause' },
    promisedThat:{ pats: ['{S} promised [that]', '{S} promised {L} [that]'], label: 'promised (that)', kind: 'clause' },
    warnedThat:  { pats: ['{S} warned {L} [that]'], label: 'warned + person (that)', kind: 'clause' },
    // preguntas
    asked:       { pats: ['{S} asked {L}', '{S} asked'], label: 'asked + person', kind: 'question' },
    wantedToKnow:{ pats: ['{S} wanted to know'], label: 'wanted to know', kind: 'question' },
    wondered:    { pats: ['{S} wondered'], label: 'wondered', kind: 'question' },
    // órdenes / peticiones / consejos
    toldTo:      { pats: ['{S} told {L}'], label: 'told + person + to', kind: 'infinitive' },
    askedTo:     { pats: ['{S} asked {L}'], label: 'asked + person + to', kind: 'infinitive' },
    saidTo:      { pats: ['{S} said'], label: 'said + (not) to', kind: 'infinitive' },
    warnedTo:    { pats: ['{S} warned {L}'], label: 'warned + person + not to', kind: 'infinitive' },
    advisedTo:   { pats: ['{S} advised {L}'], label: 'advised + person + to', kind: 'infinitive' },
    encouragedTo:{ pats: ['{S} encouraged {L}'], label: 'encouraged + person + to', kind: 'infinitive' },
    promisedTo:  { pats: ['{S} promised'], label: 'promised + to', kind: 'infinitive' }
  };

  function headPatterns(verb, s, l) {
    const h = HEADS[verb];
    if (!h) throw new Error('Verbo desconocido: ' + verb);
    const sp = PEOPLE[s], lp = PEOPLE[l];
    const S = sp.self ? 'I' : '{' + s + '|' + sp.s + '}';
    const L = lp.self ? 'me' : '{' + l + '|' + lp.o + '}';
    return h.pats.map(p => p.replace('{S}', S).replace('{L}', L));
  }

  // Cabecera que se muestra ya escrita (sin "that")
  function fixedHead(verb, s, l) {
    const h = HEADS[verb];
    const lp = PEOPLE[l];
    return h.pats[0].replace(' [that]', '').replace('{S}', PEOPLE[s].self ? 'I' : s).replace('{L}', lp.self ? 'me' : l);
  }

  // ---------- Compilación de un ítem ----------
  // item: {s, l, q, kind, forms:[{v:'told|said', b:'...'}], soft:[{v,b,note}], c:['rule:from>to|to'] }
  function compileItem(item) {
    if (item._c) return item._c;
    const accepted = []; // {tokens, verb, text, soft?}
    const addForms = (forms, softNote) => {
      for (const f of forms) {
        const verbs = f.v.split('|');
        for (const v of verbs) {
          for (const hp of headPatterns(v, item.s, item.l)) {
            for (const full of expand(fillPeople(hp + ' ' + f.b, item.s, item.l))) {
              accepted.push({ tokens: tokenize(full), verb: v, text: full, soft: softNote || null });
            }
          }
        }
      }
    };
    addForms(item.forms);
    if (item.soft) for (const sf of item.soft) addForms([sf], sf.note);
    const f0 = item.forms[0];
    const v0 = f0.v.split('|')[0];
    const canonical = expand(fillPeople(fixedHead(v0, item.s, item.l) + ' ' + f0.b, item.s, item.l))
      .sort((a, b) => scoreCanon(a) - scoreCanon(b))[0];
    const clues = (item.c || []).map(parseClue(item));
    item._c = { accepted, canonical: tidy(canonical), clues, verbs: allVerbs(item) };
    return item._c;
  }
  function scoreCanon(s) { return (/\bthat\b/.test(s) ? 0 : 1) + (/'s\b/.test(s) ? 2 : 0) + (/\b(Iris|Theo|Vera|Finn)\b.*\b(Iris|Theo|Vera|Finn)\b.*\b(Iris|Theo|Vera|Finn)\b/.test(s) ? 3 : 0) + (/whether/.test(s) ? 1 : 0); }
  function tidy(s) { s = s.replace(/\s+/g, ' ').trim(); return s.charAt(0).toUpperCase() + s.slice(1) + '.'; }
  function allVerbs(item) { const set = []; for (const f of item.forms) for (const v of f.v.split('|')) if (!set.includes(v)) set.push(v); return set; }

  function splitTop(s) {
    const out = []; let depth = 0, cur = '';
    for (const ch of s) {
      if (ch === '{' || ch === '[') depth++;
      if (ch === '}' || ch === ']') depth--;
      if (ch === '|' && depth === 0) { out.push(cur); cur = ''; } else cur += ch;
    }
    out.push(cur); return out;
  }

  function parseClue(item) {
    return function (str) {
      const m = str.match(/^(\w+):([^>]*)>(.*)$/);
      if (!m) throw new Error('Pista mal escrita: ' + str);
      const rule = m[1], from = m[2].trim(), toRaw = m[3].trim();
      const absent = toRaw === '∅' || toRaw === '0';
      const toList = absent ? [] : splitTop(toRaw).map(t => t.trim());
      const targets = [];
      for (const t of toList) for (const x of expand(fillPeople(t, item.s, item.l))) targets.push(tokenize(x));
      const display = absent ? '—' : expand(fillPeople(toList[0], item.s, item.l))[0];
      const fromWords = from.split('+').map(w => w.trim()).filter(Boolean);
      return { rule, from, fromWords, absent, targets, display, absentTokens: absent ? tokenize(fromWords.join(' ')) : [] };
    };
  }

  // Quita la cabecera de reporte (ej. "Iris told me", "Theo asked Vera") antes de comprobar pistas en el cuerpo.
  // Conserva "that" en el cuerpo para no romper pistas como "This -> that case" y evitar falsos positivos con el nombre/pronombre de la cabecera.
  function stripHead(item, tokens) {
    if (!tokens || !tokens.length) return [];
    if (!item._heads) {
      const seen = new Set();
      const seqs = [];
      for (const v in HEADS) {
        for (const hp of headPatterns(v, item.s, item.l)) {
          const cleanPat = hp.replace(/\s*\[that\]/g, '').trim();
          for (const text of expand(cleanPat)) {
            const seq = tokenize(text);
            const key = seq.join(' ');
            if (seq.length && !seen.has(key)) { seen.add(key); seqs.push(seq); }
          }
        }
      }
      seqs.sort((a, b) => b.length - a.length);
      item._heads = seqs;
    }
    for (const seq of item._heads) {
      if (tokens.length >= seq.length) {
        let match = true;
        for (let i = 0; i < seq.length; i++) {
          if (!eq(tokens[i], seq[i])) { match = false; break; }
        }
        if (match) return tokens.slice(seq.length);
      }
    }
    return tokens;
  }

  // ¿La pista se cumple en la respuesta?
  function clueMet(clue, tokens) {
    if (!tokens.length) return false;
    if (clue.absent) {
      for (const t of clue.absentTokens) if (tokens.some(x => eq(x, t))) return false;
      return true;
    }
    return clue.targets.some(seq => containsSeq(tokens, seq));
  }

  // ---------- Comprobaciones de estructura ----------
  function structureNotes(item, raw, tokens) {
    const notes = [];
    const low = ' ' + tokens.join(' ') + ' ';
    const L = PEOPLE[item.l];
    const lw = L.self ? ['me'] : [item.l.toLowerCase(), L.o];
    if (/["\u201c\u201d]/.test(raw)) notes.push({ id: 'quotes', es: 'En el discurso reportado no hay comillas: las palabras ya no son textuales.' });
    if (item.kind === 'q' && /\?/.test(raw)) notes.push({ id: 'qmark', es: 'Una pregunta reportada termina en punto, no en «?». Ya no es una pregunta: es una frase que cuenta una pregunta.' });
    for (const w of lw) {
      if (low.includes(' said ' + w + ' ')) notes.push({ id: 'saidobj', es: '«Say» no lleva persona detrás: «said (to ' + (L.self ? 'me' : item.l) + ')» o «told ' + (L.self ? 'me' : item.l) + '».' });
    }
    if (/ told (that )/.test(low) || / told (he|she|it|they|i|the) /.test(low) && !lw.some(w => low.includes(' told ' + w + ' '))) {
      notes.push({ id: 'toldnoobj', es: '«Tell» siempre necesita a la persona: told + alguien (told me, told Theo…).' });
    }
    if (item.kind === 'cmd' && / (told|asked|warned|advised|encouraged) \S+ that /.test(low)) notes.push({ id: 'cmdthat', es: 'Una orden se reporta con «to + verbo» (o «not to + verbo»), no con «that».' });
    const qm = low.match(/ (asked|know|wondered)( (\S+))? that /);
    if (item.kind === 'q' && qm && !/^(if|whether|what|where|why|when|who|which|how)$/.test(qm[3] || '')) notes.push({ id: 'qthat', es: 'Las preguntas reportadas no llevan «that»: usa if/whether o la palabra interrogativa.' });
    return notes;
  }

  // ---------- Evaluación principal ----------
  function evaluate(item, raw) {
    const c = compileItem(item);
    const tokens = tokenize(raw);
    let best = null;
    for (const a of c.accepted) {
      if (sameTokens(tokens, a.tokens)) { best = { a, dist: 0 }; if (!a.soft) break; }
    }
    const notes = structureNotes(item, raw, tokens);
    const hardNotes = notes.filter(n => n.id === 'qmark' || n.id === 'quotes');
    const bodyTokens = stripHead(item, tokens);
    const clueResults = c.clues.map(cl => ({ clue: cl, met: clueMet(cl, bodyTokens) }));
    if (best && !hardNotes.length) {
      return { ok: true, soft: best.a.soft, tokens, clues: clueResults, notes: [], match: best.a };
    }
    // buscar la variante más cercana para el diagnóstico
    let near = null;
    for (const a of c.accepted) {
      if (a.soft) continue;
      const al = align(tokens, a.tokens);
      if (!near || al.dist < near.dist) near = { a, dist: al.dist, ops: al.ops };
    }
    return { ok: false, tokens, clues: clueResults, notes, near, closeCall: near && near.dist <= 1 };
  }

  // Tokens de la cita para mostrar (palabras con su puntuación)
  function quoteTokens(q) {
    const parts = q.match(/[A-Za-z0-9'’\-]+|[^A-Za-z0-9'’\-\s]+|\s+/g) || [];
    return parts.map(p => ({ text: p, word: /[A-Za-z0-9]/.test(p), key: p.toLowerCase().replace(/’/g, "'") }));
  }

  // Asigna pistas a las palabras de la cita (devuelve lista de índices de pista por token)
  function mapCluesToQuote(item) {
    const c = compileItem(item);
    const toks = quoteTokens(item.q);
    const map = toks.map(() => []);
    c.clues.forEach((cl, ci) => {
      for (const fw of cl.fromWords) {
        const seq = fw.toLowerCase().replace(/’/g, "'").split(/\s+/);
        const words = [];
        toks.forEach((t, i) => { if (t.word) words.push(i); });
        let found = false;
        for (let k = 0; k + seq.length <= words.length; k++) {
          let okk = true;
          for (let j = 0; j < seq.length; j++) if (toks[words[k + j]].key !== seq[j]) { okk = false; break; }
          if (okk) { for (let j = 0; j < seq.length; j++) map[words[k + j]].push(ci); found = true; }
        }
        if (!found) map._missing = (map._missing || []).concat(cl.from);
      }
    });
    return { toks, map };
  }

  const api = { PEOPLE, HEADS, expand, tokenize, eq, align, evaluate, compileItem, quoteTokens, mapCluesToQuote, fixedHead, stripHead, containsSeq, clueMet, fillPeople };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
