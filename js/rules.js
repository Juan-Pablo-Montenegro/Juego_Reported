/* REPORTED — categorías y reglas (cada regla es una "pista" que el jugador aprende a ver) */
(function (root) {
  'use strict';
  const CATS = {
    who:      { name: 'WHO',        es: 'Personas',          color: '#5ad1ff', icon: '◉' },
    time:     { name: 'TIME SHIFT', es: 'Tiempo verbal',     color: '#ffb547', icon: '◷' },
    modal:    { name: 'MODAL',      es: 'Modales',           color: '#b98cff', icon: '◈' },
    place:    { name: 'WHEN/WHERE', es: 'Cuándo y dónde',    color: '#5be39a', icon: '⌖' },
    question: { name: 'QUESTION',   es: 'Preguntas',         color: '#ff7ab6', icon: '?' },
    command:  { name: 'COMMAND',    es: 'Órdenes',           color: '#ff6b5a', icon: '!' },
    stay:     { name: 'STAYS',      es: 'No cambia',         color: '#dfe7f2', icon: '⊘' },
    verb:     { name: 'VERB',       es: 'Verbo de reporte',  color: '#ffd76a', icon: '✎' }
  };

  // summary: idea principal corta (1 frase). pairs: cambios clave [de, a]. tip: aviso breve opcional.
  // shift / es se mantienen por compatibilidad y como respaldo compacto.
  const RULES = {
    who: {
      cat: 'who', title: "Who's who",
      summary: 'Cambia los pronombres según quién habla y quién escucha.',
      pairs: [['I', 'he / she'], ['my', 'his / her'], ['we / our', 'they / their'], ['you', 'I / me / him / her']],
      tip: '«You» es quien escuchó: si te hablaron a ti, cambia a I / me / my.',
      shift: 'I → he/she · my → his/her · we → they · you → me/him/her',
      es: 'Cambia los pronombres según quién habla y quién escucha. Si te hablaron a ti, you → I / me / my.',
      ex: ['"I\'ll meet you at the café."', 'Theo said he would meet me at the café.'],
      hl: ['I|you', 'he|me']
    },
    ps: {
      cat: 'time', title: 'Present → Past',
      summary: 'El presente simple da un paso atrás hacia el pasado simple.',
      pairs: [['am / is', 'was'], ['are', 'were'], ['work', 'worked'], ["don't", "didn't"]],
      tip: 'En negativo, don\'t / doesn\'t pasa a didn\'t + verbo base.',
      shift: 'am/is → was · are → were · work → worked',
      es: 'El presente simple da un paso atrás al pasado simple (am/is → was, work → worked).',
      ex: ['"It\'s a big secret."', 'He said it was a big secret.'],
      hl: ["It's", 'it was']
    },
    pc: {
      cat: 'time', title: 'Continuous steps back',
      summary: 'El presente continuo pasa a pasado continuo.',
      pairs: [['am / is + -ing', 'was + -ing'], ['are + -ing', 'were + -ing']],
      tip: 'Solo retrocede el auxiliar (am/is/are → was/were); el verbo en -ing sigue igual.',
      shift: 'is doing → was doing',
      es: 'El presente continuo pasa a pasado continuo: am/is/are + -ing → was/were + -ing.',
      ex: ['"I\'m getting a terrible grade."', 'He said he was getting a terrible grade.'],
      hl: ["I'm getting", 'was getting']
    },
    pst: {
      cat: 'time', title: 'Past → Past perfect',
      summary: 'El pasado simple retrocede al past perfect (had + participio).',
      pairs: [['did / saw', 'had done / had seen'], ["didn't open", "hadn't opened"]],
      tip: 'En negativo, didn\'t + verbo se convierte en hadn\'t + participio.',
      shift: 'did → had done · saw → had seen',
      es: 'El pasado simple retrocede al past perfect: had + participio.',
      ex: ['"They got engaged."', 'He said they had gotten engaged.'],
      hl: ['got', 'had gotten']
    },
    pastc: {
      cat: 'time', title: 'Was doing → had been doing',
      summary: 'El pasado continuo retrocede a past perfect continuo.',
      pairs: [['was / were + -ing', 'had been + -ing'], ["weren't + -ing", "hadn't been + -ing"]],
      shift: 'was doing → had been doing',
      es: 'El pasado continuo se convierte en had been + -ing.',
      ex: ['"We weren\'t talking about you."', 'They claimed they hadn\'t been talking about me.'],
      hl: ["weren't talking", "hadn't been talking"]
    },
    pp: {
      cat: 'time', title: 'Has done → had done',
      summary: 'El present perfect también retrocede a past perfect.',
      pairs: [['have / has + participio', 'had + participio']],
      tip: 'Recuerda que «\'s been» equivale a «has been».',
      shift: 'have / has done → had done',
      es: 'El present perfect termina en past perfect: have / has → had.',
      ex: ['"She\'s been absent since Tuesday."', 'He said she had been absent since Tuesday.'],
      hl: ["She's been", 'she had been']
    },
    ppc: {
      cat: 'time', title: 'Has been doing → had been doing',
      summary: 'El present perfect continuo pasa a past perfect continuo.',
      pairs: [['have / has been + -ing', 'had been + -ing']],
      shift: 'has been doing → had been doing',
      es: 'Present perfect continuo → past perfect continuo (had been + -ing).',
      ex: ['"I have been working nights."', 'She said she had been working nights.'],
      hl: ['have been working', 'had been working']
    },
    ppf: {
      cat: 'stay', title: 'Past perfect stays',
      summary: 'El past perfect ya está en el escalón más pasado: no cambia.',
      pairs: [['had + participio', 'had + participio']],
      sep: '=',
      shift: 'had done = had done',
      es: 'El past perfect ya no puede retroceder más: se queda igual.',
      ex: ['"We had never been there before."', 'She said they had never been there before.'],
      hl: ['had never been', 'had never been']
    },
    will: {
      cat: 'modal', title: 'will → would',
      summary: 'El futuro con will se convierte en would.',
      pairs: [["will / 'll", "would / 'd"], ["won't", "wouldn't"]],
      shift: "will → would · won't → wouldn't",
      es: 'Will se convierte en would; won\'t pasa a wouldn\'t.',
      ex: ['"I\'ll meet you at the café."', 'Theo said he would meet me at the café.'],
      hl: ["I'll", 'would']
    },
    yn: {
      cat: 'question', title: 'Yes / No → if / whether',
      summary: 'Las preguntas de sí o no se introducen con if o whether en orden afirmativo.',
      pairs: [['Are you…?', 'if / whether + sujeto + verbo'], ['Did you…?', 'if / whether + sujeto + verbo']],
      tip: 'Sin signo «?» y sin inversión: el sujeto siempre va antes del verbo.',
      shift: 'Are you…? → if / whether + sujeto + verbo',
      es: 'Las preguntas de sí/no usan if o whether y orden afirmativo (sujeto + verbo), sin «?».',
      ex: ['"Did you know about the layoffs?"', 'I asked him if he had known about the layoffs.'],
      hl: ['Did you know', 'if he had known']
    },
    wh: {
      cat: 'question', title: 'Wh- + subject + verb',
      summary: 'Conserva la palabra Wh-, pero cambia a orden de afirmación: sujeto + verbo.',
      pairs: [['Where are you?', 'where you were'], ['What are you saying?', 'what they were saying']],
      tip: 'Elimina el signo «?» y evita invertir el verbo antes del sujeto.',
      shift: 'Where are you? → where you were',
      es: 'Conserva what/where/why/when, pero en orden de afirmación (sujeto + verbo), sin «?».',
      ex: ['"What are you saying?"', 'I asked them what they were saying.'],
      hl: ['What are you saying', 'what they were saying']
    },
    do: {
      cat: 'question', title: 'do / does / did vanish',
      summary: 'En preguntas reportadas, el auxiliar do / does / did desaparece.',
      pairs: [['do / does + verbo', 'pasado simple'], ['did + verbo', 'had + participio']],
      tip: 'El tiempo del auxiliar pasa directamente al verbo principal.',
      shift: 'did you move → you had moved',
      es: 'El auxiliar do/does/did desaparece y su tiempo pasa al verbo principal.',
      ex: ['"Why did you leave?"', 'She asked me why I had left.'],
      hl: ['did you leave', 'I had left']
    },
    whs: {
      cat: 'question', title: 'Who did it? Order stays',
      summary: 'Cuando who / which es el sujeto, el orden ya es afirmativo: solo cambia el tiempo.',
      pairs: [['Who opened it?', 'who had opened it']],
      tip: 'Solo retrocede el verbo y quita el signo «?».',
      shift: 'Who opened it? → who had opened it',
      es: 'Si who/which es el sujeto, el orden se mantiene y solo retrocede el verbo.',
      ex: ['"Who opened the door?"', 'He asked who had opened the door.'],
      hl: ['opened', 'had opened']
    },
    imp: {
      cat: 'command', title: 'Command → to + verb',
      summary: 'Las órdenes se reportan con told / asked + persona + to + verbo.',
      pairs: [['Check it!', 'told me to check it']],
      tip: 'No uses «that» ni repitas el sujeto antes del verbo.',
      shift: 'Check it! → told me to check it',
      es: 'Una orden se reporta con told/asked + persona + to + verbo (sin «that»).',
      ex: ['"Give him a call!"', 'He told me to give him a call.'],
      hl: ['Give', 'to give']
    },
    neg: {
      cat: 'command', title: "Don't → not to + verb",
      summary: 'Las órdenes negativas reemplazan «Don\'t» por «not to + verbo».',
      pairs: [["Don't say…", 'not to say…']],
      tip: '«Not» va siempre ANTES de «to» (not to, nunca to not).',
      shift: "Don't say anything! → not to say anything",
      es: 'Una orden negativa se reporta con not to + verbo; «Don\'t» desaparece.',
      ex: ['"Don\'t say anything!"', 'He warned his friend not to say anything.'],
      hl: ["Don't say", 'not to say']
    },
    please: {
      cat: 'command', title: 'Please → asked … to',
      summary: 'Las peticiones amables usan asked + persona + to + verbo.',
      pairs: [['Please help me.', 'asked me to help her']],
      tip: '«Please» desaparece: el verbo «asked» ya expresa la cortesía.',
      shift: 'Please help me. → asked me to help her',
      es: 'Una petición amable usa asked + persona + to + verbo; «Please» desaparece.',
      ex: ['"Please help me."', 'She asked me to help her.'],
      hl: ['Please help', 'asked me to help']
    },
    truth: {
      cat: 'stay', title: 'General truth = no change',
      summary: 'Los hechos científicos o verdades permanentes no cambian de tiempo.',
      pairs: [['rises (verdad general)', 'rises']],
      sep: '=',
      shift: 'The sun rises… = the sun rises…',
      es: 'Una verdad general o hecho científico mantiene su tiempo verbal.',
      ex: ['"The sun rises in the east."', 'She said the sun rises in the east.'],
      hl: ['rises', 'rises']
    },
    can: {
      cat: 'modal', title: 'can → could',
      summary: 'El modal can retrocede a could.',
      pairs: [['can', 'could'], ["can't", "couldn't"]],
      shift: "can → could · can't → couldn't",
      es: 'Can se convierte en could (can\'t → couldn\'t).',
      ex: ['"You can go to the party with me."', 'She said I could go to the party with her.'],
      hl: ['can', 'could']
    },
    may: {
      cat: 'modal', title: 'may → might',
      summary: 'El modal may retrocede a might.',
      pairs: [['may', 'might']],
      shift: 'may → might',
      es: 'May se convierte en might.',
      ex: ['"I may go to a movie tonight."', 'He said he might go to a movie tonight.'],
      hl: ['may', 'might']
    },
    must: {
      cat: 'modal', title: 'must → had to',
      summary: 'Must (obligación) se transforma en had to.',
      pairs: [['must', 'had to']],
      shift: 'must → had to',
      es: 'Must (obligación) se convierte en had to.',
      ex: ['"We must tell him the truth."', 'They said they had to tell him the truth.'],
      hl: ['must', 'had to']
    },
    haveto: {
      cat: 'modal', title: 'have to → had to',
      summary: 'Have to y has to retroceden a had to.',
      pairs: [['have to / has to', 'had to']],
      shift: 'have / has to → had to',
      es: 'Have to / has to se convierte en had to.',
      ex: ['"He has to go to the bank."', 'He said he had to go to the bank.'],
      hl: ['has to', 'had to']
    },
    dont: {
      cat: 'modal', title: "don't have to → didn't have to",
      summary: 'Don\'t / doesn\'t have to (no es necesario) pasa a didn\'t have to.',
      pairs: [["don't / doesn't have to", "didn't have to"]],
      shift: "don't have to → didn't have to",
      es: 'Don\'t have to se convierte en didn\'t have to.',
      ex: ['"You don\'t have to pay me back."', 'She said I didn\'t have to pay her back.'],
      hl: ["don't have to", "didn't have to"]
    },
    might: {
      cat: 'stay', title: 'might stays',
      summary: 'Might no cambia en el discurso reportado.',
      pairs: [['might', 'might']],
      sep: '=',
      shift: 'might = might',
      es: 'Might se mantiene igual en el discurso reportado.',
      ex: ['"We might get married."', 'She said they might get married.'],
      hl: ['might', 'might']
    },
    should: {
      cat: 'stay', title: 'should stays',
      summary: 'Should no cambia en el discurso reportado.',
      pairs: [['should', 'should']],
      sep: '=',
      shift: 'should = should',
      es: 'Should se mantiene igual en el discurso reportado.',
      ex: ['"I should replace my old laptop."', 'He said he should replace his old laptop.'],
      hl: ['should', 'should']
    },
    say: {
      cat: 'verb', title: 'Say or tell?',
      summary: 'Tell exige mencionar a la persona; say va directo a lo dicho (o con «to»).',
      pairs: [['told', 'persona (told me / Theo)'], ['said', '(that)… / to + persona']],
      sep: '+',
      tip: 'Nunca digas «said me» ni «told that».',
      shift: 'told + person · said (to + person)',
      es: 'Tell siempre lleva persona detrás (told me); say no la lleva (said that / said to me).',
      ex: ['"Don\'t park the car there."', 'She told me not to park there. / She said not to park there.'],
      hl: ['', 'told me|said']
    },
    recent: {
      cat: 'stay', title: 'Just said? No shift needed',
      summary: 'Si reportas algo recién dicho que sigue siendo cierto, puedes mantener el tiempo.',
      pairs: [['wants (recién dicho)', 'wants']],
      sep: '=',
      tip: 'Cambiarlo al pasado (wanted) también es correcto.',
      shift: 'live: wants = wants',
      es: 'Si se acaba de decir y sigue siendo cierto, no hace falta cambiar el tiempo.',
      ex: ['A: "What did she say?"', 'B: She said she wants to go out for dinner.'],
      hl: ['', 'wants']
    },
    tw: {
      cat: 'place', title: 'When & where move too',
      summary: 'Si cuentas lo dicho otro día o en otro lugar, el tiempo y el espacio también cambian.',
      pairs: [
        ['today', 'that day'],
        ['tomorrow', 'the next day'],
        ['yesterday', 'the day before'],
        ['tonight', 'that night'],
        ['now', 'then'],
        ['here', 'there'],
        ['this / these', 'that / those']
      ],
      shift: 'today → that day · tomorrow → the next day · here → there',
      es: 'Si cambia el día o lugar, las referencias de tiempo y espacio también se ajustan.',
      ex: ['"I\'ll test it here tomorrow."', 'He said he would test it there the next day.'],
      hl: ['here tomorrow', 'there the next day']
    },
    vclause: {
      cat: 'verb', title: 'claimed / explained / promised',
      summary: 'Reportan afirmaciones con (that) + sujeto + verbo y añaden intención.',
      pairs: [
        ['claimed', 'afirma (quizá no es verdad)'],
        ['explained', 'da una razón'],
        ['promised', 'se compromete']
      ],
      sep: '·',
      tip: 'Usan exactamente la misma estructura que «said (that) + frase».',
      shift: 'claimed / explained / promised + (that) + clause',
      es: 'Van seguidos de (that) + sujeto + verbo, igual que said, añadiendo intención.',
      ex: ['"I wasn\'t there."', 'He claimed (that) he hadn\'t been there.'],
      hl: ['', 'claimed']
    },
    vinf: {
      cat: 'verb', title: 'warned / advised / encouraged + to',
      summary: 'Reportan avisos, consejos o promesas usando (not) to + verbo.',
      pairs: [
        ['warned + persona', 'advierte un peligro'],
        ['advised + persona', 'da un consejo'],
        ['encouraged + persona', 'anima a alguien'],
        ['promised (sin persona)', 'to + verbo']
      ],
      sep: '·',
      tip: 'Ojo: «promised to» NO lleva persona en medio.',
      shift: 'warned / advised / encouraged + persona + (not) to',
      es: 'Usan verbo + persona + (not) to + verbo. Promised va sin persona: promised to + verbo.',
      ex: ['"You should take a break."', 'She advised me to take a break.'],
      hl: ['should take', 'advised me to take']
    },
    vq: {
      cat: 'verb', title: 'asked / wanted to know / wondered',
      summary: 'Tres formas naturales de introducir una pregunta reportada.',
      pairs: [
        ['asked (+ persona)', 'if / wh- + frase'],
        ['wanted to know', 'if / wh- + frase'],
        ['wondered', 'if / wh- + frase']
      ],
      sep: '+',
      tip: 'Siempre con orden afirmativo (sujeto + verbo) y sin signo «?».',
      shift: 'asked / wanted to know / wondered + if / wh-',
      es: 'Introducen preguntas con if/whether o wh-, siempre en orden afirmativo.',
      ex: ['"Where are you going?"', 'He wanted to know where I was going.'],
      hl: ['', 'wanted to know']
    }
  };

  // Tarjetas de verbo para el Acto III
  const VERB_CARDS = {
    told:         { word: 'told',            pattern: ['told', 'PERSON', '(that)', 'CLAUSE'],     hint: 'cuenta información' },
    said:         { word: 'said',            pattern: ['said', '(that)', 'CLAUSE'],               hint: 'cuenta información' },
    claimed:      { word: 'claimed',         pattern: ['claimed', '(that)', 'CLAUSE'],            hint: 'afirma algo (que quizá no es verdad)' },
    explained:    { word: 'explained',       pattern: ['explained', '(that)', 'CLAUSE'],          hint: 'da una razón o aclara' },
    promisedThat: { word: 'promised',        pattern: ['promised', '(that)', 'CLAUSE'],           hint: 'se compromete' },
    promisedTo:   { word: 'promised',        pattern: ['promised', 'to', 'VERB'],                 hint: 'se compromete a hacer algo' },
    warnedTo:     { word: 'warned',          pattern: ['warned', 'PERSON', 'not to', 'VERB'],     hint: 'advierte de un peligro' },
    advisedTo:    { word: 'advised',         pattern: ['advised', 'PERSON', 'to', 'VERB'],        hint: 'da un consejo' },
    encouragedTo: { word: 'encouraged',      pattern: ['encouraged', 'PERSON', 'to', 'VERB'],     hint: 'anima a alguien' },
    toldTo:       { word: 'told',            pattern: ['told', 'PERSON', 'to', 'VERB'],           hint: 'da una orden' },
    askedTo:      { word: 'asked',           pattern: ['asked', 'PERSON', 'to', 'VERB'],          hint: 'pide un favor' },
    asked:        { word: 'asked',           pattern: ['asked', 'PERSON', 'if / wh-', 'CLAUSE'],  hint: 'hace una pregunta' },
    wantedToKnow: { word: 'wanted to know',  pattern: ['wanted to know', 'if / wh-', 'CLAUSE'],   hint: 'quiere saber algo' },
    wondered:     { word: 'wondered',        pattern: ['wondered', 'if / wh-', 'CLAUSE'],         hint: 'se pregunta algo' }
  };

  const KIND_LABEL = {
    st:     { en: 'STATEMENT',     es: 'Afirmación',        color: '#5ad1ff' },
    q:      { en: 'QUESTION',      es: 'Pregunta',          color: '#ff7ab6' },
    cmd:    { en: 'COMMAND',       es: 'Orden / petición',  color: '#ff6b5a' },
    truth:  { en: 'GENERAL TRUTH', es: 'Verdad general',    color: '#dfe7f2' },
    recent: { en: 'LIVE STATEMENT',es: 'Recién dicho',      color: '#5be39a' }
  };

  const api = { CATS, RULES, VERB_CARDS, KIND_LABEL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(typeof window !== 'undefined' ? window : globalThis);
