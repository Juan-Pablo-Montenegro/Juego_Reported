/* REPORTED — The Northglass Files. Historia y testimonios.
   Acto I = Clase 32 (afirmaciones), Acto II = Clase 33 (preguntas y órdenes),
   Acto III = Clase 34 (modales, tiempo/lugar, verbos de reporte, verdades y mensajes en directo).
   Patrones: @S/@So/@Sp = quien habla (he/him/his o nombre), @L/@Lo/@Lp = quien escucha.
   [x] = opcional · {a|b} = alternativas. Pistas "regla:palabras>destino". */
(function (root) {
  'use strict';
  function it(id, s, l, kind, q, v, b, c, o) {
    const x = Object.assign({ id, s, l, kind, q, forms: [{ v, b }], c }, o || {});
    if (x.more) { x.forms.push(...x.more); delete x.more; }
    return x;
  }
  const N = (n, t, es) => ({ n, t, es });
  const softTold = (b, note) => [{ v: 'told|said', b, note }];

  const ACTS = [
    // ======================================================================
    {
      id: 1, roman: 'I', title: 'The Empty Case', cls: 'Clase 32', topic: 'Reported statements',
      topicEs: 'Afirmaciones reportadas: personas y tiempos verbales',
      scenes: [
        {
          bg: 'title', place: 'Northglass Observatory', time: 'Sunday · 11:32 p.m.', steps: [
            N(null, 'Northglass Observatory. A mountain, a storm of stars, and one very strange phone call.', 'Observatorio Northglass. Una montaña, una tormenta de estrellas y una llamada muy extraña.'),
            N(null, 'You are Quinn, night reporter for The Northglass Courier. The Aurora lens — the most valuable prototype in the building — has disappeared.', 'Eres Quinn, reportero nocturno de The Northglass Courier. La lente Aurora —el prototipo más valioso del edificio— ha desaparecido.'),
            N('Quinn', 'Nobody wants to talk to the police before morning. But people always talk to a reporter.', 'Nadie quiere hablar con la policía antes del amanecer. Pero la gente siempre habla con un periodista.'),
            N('Quinn', 'My rule is simple: I never invent. I write down exactly what people said — in reported speech.', 'Mi regla es simple: nunca invento. Escribo exactamente lo que dijo la gente, en estilo indirecto.')
          ]
        },
        {
          bg: 'atrium', place: 'Observatory atrium', time: 'Sunday · 11:40 p.m.', steps: [
            N(null, 'A spotlight shines on an empty glass case. A woman in a dark blazer walks towards you.', 'Un foco ilumina una vitrina vacía. Una mujer con chaqueta oscura se acerca.'),
            N('Iris', 'You must be the reporter. Ask your questions. Then write the truth.', 'Tú debes de ser el periodista. Haz tus preguntas. Luego escribe la verdad.'),
            it('a1-01', 'Iris', 'Quinn', 'st', 'I am the director.', 'told', '@S was the director', ['who:I>@S', 'ps:am>was']),
            it('a1-02', 'Iris', 'Quinn', 'st', 'The case is empty.', 'told', 'the case was empty', ['ps:is>was'], { line: { w: 'Iris', t: 'Empty since nine o’clock. Maybe earlier.' } }),
            N(null, 'A young engineer with round glasses runs in, out of breath.', 'Entra corriendo un joven ingeniero con gafas redondas, sin aliento.'),
            it('a1-03', 'Theo', 'Quinn', 'st', 'I work in the optics lab.', 'told', '@S worked in the optics lab', ['who:I>@S', 'ps:work>worked']),
            it('a1-04', 'Theo', 'Quinn', 'st', "I don't know the alarm code.", 'told', '@S did not know the alarm code', ['who:I>@S', "ps:don't+know>did not know"]),
            it('a1-05', 'Iris', 'Quinn', 'st', 'My team is very worried.', 'told', '@Sp team was very worried', ['who:My>@Sp', 'ps:is>was']),
            it('a1-06', 'Theo', 'Iris', 'st', 'Your alarm is silent.', 'told', '@Lp alarm was silent', ['who:Your>@Lp', 'ps:is>was'], { ctx: 'Theo to Iris · you overhear them' }),
            it('a1-07', 'Iris', 'Quinn', 'st', 'We are checking every room.', 'told', 'they were checking every room', ['who:We>they', 'pc:are+checking>were checking']),
            it('a1-08', 'Theo', 'Quinn', 'st', "I'm looking for my notes.", 'told', '@S was looking for @Sp notes', ["who:I'm>@S", 'pc:looking>was looking', 'who:my>@Sp']),
            it('a1-09', 'Iris', 'Theo', 'st', "You aren't helping.", 'told', '@L was not helping', ['who:You>@L', "pc:aren't+helping>was not helping"], { ctx: 'Iris to Theo · a little too loud' }),
            it('a1-10', 'Theo', 'Quinn', 'st', 'I have been working on Aurora for two years.', 'told', '@S had been working on Aurora for two years', ['who:I>@S', 'ppc:have+been+working>had been working'], { line: { w: 'Theo', t: 'Two years… and now it’s just gone.' } }),
            N('Iris', 'The control room has the security audio from tonight. Vera will play it for you.', 'La sala de control tiene el audio de seguridad de esta noche. Vera te lo pondrá.')
          ]
        },
        {
          bg: 'control', place: 'Control room', time: 'Monday · 12:15 a.m.', ctx: 'Security audio · earlier tonight', steps: [
            N(null, 'Screens, star charts, cold coffee. A calm technician with a headset presses PLAY.', 'Pantallas, cartas estelares, café frío. Una técnica tranquila con auriculares pulsa PLAY.'),
            N('Quinn', 'Everything on these tapes happened hours ago. In my report, it all moves one step into the past.', 'Todo lo de estas grabaciones pasó hace horas. En mi informe, todo da un paso hacia el pasado.'),
            it('a1-11', 'Vera', 'Quinn', 'st', 'I checked the display at nine.', 'told', '@S had checked the display at nine', ['who:I>@S', 'pst:checked>had checked'], { ctx: 'Vera · speaking to you' }),
            it('a1-12', 'Finn', 'Vera', 'st', 'I locked the archive.', 'told', '@S had locked the archive', ['who:I>@S', 'pst:locked>had locked'], { ctx: 'Security audio · 9:05 p.m.' }),
            it('a1-13', 'Vera', 'Finn', 'st', "I didn't remove the lens.", 'told', '@S had not removed the lens', ["pst:didn't+remove>had not removed"], { ctx: 'Security audio · 9:07 p.m.' }),
            it('a1-14', 'Finn', 'Vera', 'st', 'I saw Theo near the lift.', 'told', '@S had seen Theo near the lift', ['pst:saw>had seen'], { ctx: 'Security audio · 9:08 p.m.', line: { w: 'Vera', t: 'Theo near the lift… interesting.' } }),
            it('a1-15', 'Vera', 'Quinn', 'st', 'Someone was using a staff key.', 'told', 'someone had been using a staff key', ['pastc:was+using>had been using'], { ctx: 'Vera · speaking to you' }),
            it('a1-16', 'Finn', 'Quinn', 'st', 'I was reading in the archive.', 'told', '@S had been reading in the archive', ['who:I>@S', 'pastc:was+reading>had been reading'], { ctx: 'Finn arrives · speaking to you' }),
            it('a1-17', 'Vera', 'Quinn', 'st', 'The alarm has been off since Tuesday.', 'told', 'the alarm had been off since Tuesday', ['pp:has+been>had been'], { ctx: 'Vera · speaking to you' }),
            it('a1-18', 'Finn', 'Quinn', 'st', 'I have kept my copy of the keys.', 'told', '@S had kept @Sp copy of the keys', ['pp:have+kept>had kept', 'who:my>@Sp'], { ctx: 'Finn · speaking to you' }),
            it('a1-19', 'Vera', 'Quinn', 'st', 'I had never seen the case open before.', 'told', '@S had never seen the case open before', ['ppf:had+never+seen>had never seen'], { ctx: 'Vera · speaking to you' }),
            it('a1-20', 'Finn', 'Quinn', 'st', "I'll give you a copy of the log.", 'told', '@S would give me a copy of the log', ["who:I'll>@S", "will:I'll>would", 'who:you>me'], { ctx: 'Finn · speaking to you' }),
            it('a1-21', 'Vera', 'Finn', 'st', "I won't tell Iris yet.", 'told', '@S would not tell Iris yet', ["will:won't>would not"], { ctx: 'Security audio · 9:15 p.m.', line: { w: 'Quinn', t: 'Not yet? Why not?' } }),
            N('Quinn', 'From now on I choose my own reporting verb. Say… or tell?', 'A partir de ahora elijo yo el verbo de reporte. ¿Say… o tell?'),
            it('a1-22', 'Vera', 'Finn', 'st', 'The lens is very fragile.', 'told|said', 'the lens was very fragile', ['ps:is>was'], { r: ['say'], pick: true, ctx: 'Security audio · 9:16 p.m.' }),
            it('a1-23', 'Finn', 'Quinn', 'st', 'The archive key is missing.', 'told|said', 'the archive key was missing', ['ps:is>was'], { pick: true, ctx: 'Finn · speaking to you' }),
            it('a1-24', 'Vera', 'Quinn', 'truth', 'Glass expands when it gets hot.', 'told|said', 'glass expands when it gets hot', ['truth:expands>expands', 'truth:gets>gets'], {
              pick: true, ctx: 'Vera · a scientific fact',
              soft: softTold('glass expanded when it got hot', 'Correcto, pero es una verdad general: lo natural es NO cambiar el tiempo (expands, gets).'),
              line: { w: 'Vera', t: 'Remember that. Heat matters in this story.' }
            }),
            it('a1-25', 'Iris', 'Quinn', 'st', 'We have checked the building, and we will call the police in the morning.', 'told|said', 'they had checked the building and {they would|would} call the police in the morning', ['who:We>they', 'pp:have+checked>had checked', 'will:will>would'], { pick: true, ctx: 'Iris · speaking to you' }),
            {
              deduce: {
                q: 'Read your reports. What do they suggest?', es: 'Lee tus informes. ¿Qué sugieren?',
                options: [
                  { t: 'A stranger broke into the observatory.', ok: false, why: 'Vera told you someone had been using a staff key. A stranger wouldn’t have one.' },
                  { t: 'Someone with a staff key opened the case.', ok: true, why: 'Exactly: someone had been using a staff key, and the alarm had been off since Tuesday.' },
                  { t: 'Nobody touched the case. The lens was never there.', ok: false, why: 'Vera said she had checked the display at nine. The lens was there.' }
                ]
              }
            }
          ]
        }
      ]
    },
    // ======================================================================
    {
      id: 2, roman: 'II', title: 'Questions in the Dark', cls: 'Clase 33', topic: 'Reported questions & commands',
      topicEs: 'Preguntas y órdenes reportadas',
      scenes: [
        {
          bg: 'archive', place: 'The archive', time: 'Monday · 12:50 a.m.', steps: [
            N(null, 'Old shelves, labelled boxes, a green lamp. Finn keeps every key, every log, every receipt.', 'Estanterías viejas, cajas etiquetadas, una lámpara verde. Finn guarda cada llave, cada registro, cada recibo.'),
            N('Quinn', 'Now I ask the questions. And in my notebook, my questions become reported questions.', 'Ahora pregunto yo. Y en mi libreta, mis preguntas se convierten en preguntas reportadas.'),
            it('a2-01', 'Quinn', 'Finn', 'q', 'Are you the archive keeper?', 'asked', '{if|whether} @L was the archive keeper', ['yn:Are>{if|whether}', 'who:you>@L', 'ps:Are>was'], { ctx: 'Your question to Finn' }),
            it('a2-02', 'Quinn', 'Finn', 'q', 'Is the archive always locked?', 'asked', '{if|whether} the archive was always locked', ['yn:Is>{if|whether}', 'ps:Is>was'], { ctx: 'Your question to Finn' }),
            it('a2-03', 'Quinn', 'Finn', 'q', 'Do you have a key?', 'asked', '{if|whether} @L had a key', ['yn:Do>{if|whether}', 'do:Do>∅', 'ps:have>had'], { ctx: 'Your question to Finn', line: { w: 'Finn', t: 'Three keys. Mine, Iris’s… and one that went missing.' } }),
            it('a2-04', 'Iris', 'Finn', 'q', 'Did you lock the archive?', 'asked', '{if|whether} @L had locked the archive', ['yn:Did>{if|whether}', 'pst:lock>had locked'], { ctx: 'Finn remembers a call · 10:00 p.m.' }),
            it('a2-05', 'Theo', 'Finn', 'q', 'Have you seen my notebook?', 'asked', '{if|whether} @L had seen @Sp notebook', ['yn:Have>{if|whether}', 'pp:seen>had seen', 'who:my>@Sp'], { ctx: 'Finn remembers · 10:20 p.m.' }),
            it('a2-06', 'Quinn', 'Finn', 'q', 'Where is the log?', 'asked', 'where the log was', ['wh:Where+is>where the log was'], { ctx: 'Your question to Finn' }),
            it('a2-07', 'Quinn', 'Finn', 'q', 'What are you reading?', 'asked', 'what @L was reading', ['wh:What+are+you+reading>what @L was reading'], { ctx: 'Your question to Finn' }),
            it('a2-08', 'Finn', 'Quinn', 'q', 'Why are you asking about Theo?', 'asked', 'why I was asking about Theo', ['wh:Why+are+you>why I was', 'who:you>I'], { ctx: 'Finn’s question to you' }),
            it('a2-09', 'Quinn', 'Finn', 'q', 'When did you last see the lens?', 'asked', 'when @L had last seen the lens', ['do:did>∅', 'pst:see>had last seen'], { ctx: 'Your question to Finn' }),
            it('a2-10', 'Quinn', 'Finn', 'q', 'Why does Theo need the archive key?', 'asked', 'why Theo needed the archive key', ['do:does>∅', 'ps:need>needed'], { ctx: 'Your question to Finn' }),
            it('a2-11', 'Quinn', 'Finn', 'q', 'Who opened the case?', 'asked', 'who had opened the case', ['whs:opened>had opened'], { ctx: 'Your question to Finn', line: { w: 'Finn', t: 'That is the question, isn’t it?' } }),
            it('a2-12', 'Finn', 'Quinn', 'q', 'Who told you about the lens?', 'asked', 'who had told me about the lens', ['whs:told>had told', 'who:you>me'], { ctx: 'Finn’s question to you' }),
            N('Finn', 'Theo’s workshop is next door. Go. And read the radio log on his wall.', 'El taller de Theo está al lado. Ve. Y lee el registro de radio de su pared.')
          ]
        },
        {
          bg: 'workshop', place: 'Optics workshop', time: 'Monday · 1:20 a.m.', steps: [
            N(null, 'Lenses everywhere. A cooling machine blinks red. The radio log is full of orders.', 'Lentes por todas partes. Una máquina de refrigeración parpadea en rojo. El registro de radio está lleno de órdenes.'),
            it('a2-13', 'Iris', 'Theo', 'cmd', 'Check the cooling unit.', 'toldTo', 'to check the cooling unit', ['imp:Check>to check'], { ctx: 'Radio log · 8:30 p.m.' }),
            it('a2-14', 'Theo', 'Vera', 'cmd', 'Bring me the blue case.', 'toldTo', 'to bring @So the blue case', ['imp:Bring>to bring', 'who:me>@So'], { ctx: 'Radio log · 8:45 p.m.' }),
            it('a2-15', 'Iris', 'Vera', 'cmd', "Don't open the case.", 'toldTo', 'not to open the case', ["neg:Don't+open>not to open"], { ctx: 'Radio log · 8:50 p.m.' }),
            it('a2-16', 'Vera', 'Quinn', 'cmd', "Don't touch the lenses.", 'toldTo', 'not to touch the lenses', ["neg:Don't+touch>not to touch"], { ctx: 'Vera · to you, very seriously' }),
            it('a2-17', 'Theo', 'Quinn', 'cmd', 'Please close the door.', 'askedTo|toldTo', 'to close the door', ['please:Please>∅', 'imp:close>to close'], { ctx: 'Theo · to you, quietly' }),
            it('a2-18', 'Theo', 'Vera', 'cmd', 'Please call me before you move anything.', 'askedTo|toldTo', 'to call @So before @L moved anything', ['please:Please>∅', 'imp:call>to call', 'who:me>@So', 'who:you>@L', 'ps:move>moved'], { ctx: 'Radio log · 8:55 p.m.' }),
            N('Quinn', 'Now I choose the verb myself. A question needs asked. An order needs told… to.', 'Ahora elijo yo el verbo. Una pregunta necesita asked. Una orden necesita told… to.'),
            it('a2-19', 'Quinn', 'Theo', 'q', 'Did you write the transfer form?', 'asked', '{if|whether} @L had written the transfer form', ['yn:Did>{if|whether}', 'pst:write>had written'], { pick: true, ctx: 'Your question to Theo' }),
            it('a2-20', 'Quinn', 'Theo', 'q', 'Which room did you write on the form?', 'asked', 'which room @L had written on the form', ['do:did>∅', 'pst:write>had written'], { pick: true, ctx: 'Your question to Theo', line: { w: 'Theo', t: 'Room B-12… the loading bay. I think.' } }),
            it('a2-21', 'Theo', 'Quinn', 'cmd', "Don't print my name yet.", 'toldTo|askedTo', 'not to print @Sp name yet', ["neg:Don't+print>not to print", 'who:my>@Sp'], { pick: true, ctx: 'Theo · to you' }),
            it('a2-22', 'Iris', 'Theo', 'q', 'Where did you send the lens?', 'asked', 'where @L had sent the lens', ['do:did>∅', 'pst:send>had sent'], { pick: true, ctx: 'Iris arrives · to Theo' }),
            it('a2-23', 'Iris', 'Theo', 'cmd', 'Tell me the truth.', 'toldTo|askedTo', 'to tell @So the truth', ['imp:Tell>to tell', 'who:me>@So'], { pick: true, ctx: 'Iris · to Theo' }),
            {
              deduce: {
                q: 'Theo wrote a room on the transfer form. Iris told Vera not to open the case. What probably happened?', es: 'Theo escribió una sala en el formulario. Iris le dijo a Vera que no abriera la caja. ¿Qué pasó probablemente?',
                options: [
                  { t: 'Theo stole the lens and hid it.', ok: false, why: 'Theo asked Vera to call him before she moved anything. A thief wouldn’t ask that.' },
                  { t: 'The lens was moved on purpose, but something went wrong with the destination.', ok: true, why: 'Yes. Someone moved it on purpose — the radio orders prove it. But which room?' },
                  { t: 'Vera broke the lens and lied about it.', ok: false, why: 'Vera told Finn she hadn’t removed the lens, and Iris told her not to open the case.' }
                ]
              }
            }
          ]
        }
      ]
    },
    // ======================================================================
    {
      id: 3, roman: 'III', title: 'Every Word Matters', cls: 'Clase 34', topic: 'Modals, time words & reporting verbs',
      topicEs: 'Modales, tiempo y lugar, verbos de reporte y mensajes recientes',
      scenes: [
        {
          bg: 'workshop', place: 'Optics workshop', time: 'Monday · 2:00 a.m.', ctx: 'Friday’s recording', steps: [
            N(null, 'Finn hands you a memory card: “Friday. The day the cooling unit started to fail.”', 'Finn te da una tarjeta de memoria: «Viernes. El día que la refrigeración empezó a fallar.»'),
            N('Quinn', 'Can, may, must… these little words change too. I have to listen carefully.', 'Can, may, must… estas palabras pequeñas también cambian. Tengo que escuchar con atención.'),
            it('a3-01', 'Theo', 'Iris', 'st', 'I can repair the cooling unit.', 'told', '@S could repair the cooling unit', ['who:I>@S', 'can:can>could']),
            it('a3-02', 'Theo', 'Iris', 'st', "I can't fix it alone.", 'told', '@S could not fix it alone', ["can:can't>could not"]),
            it('a3-03', 'Vera', 'Iris', 'st', 'The lens may be overheating.', 'told', 'the lens might be overheating', ['may:may>might']),
            it('a3-04', 'Iris', 'Vera', 'st', 'We must protect the prototype.', 'told', 'they had to protect the prototype', ['who:We>they', 'must:must>had to'], { line: { w: 'Quinn', t: 'Protect it… so somebody moved it to keep it safe?' } }),
            it('a3-05', 'Finn', 'Vera', 'st', 'I have to record every transfer.', 'told', '@S had to record every transfer', ['haveto:have+to>had to']),
            it('a3-06', 'Iris', 'Theo', 'st', "You don't have to replace the lens.", 'told', '@L did not have to replace the lens', ['who:You>@L', "dont:don't+have+to>did not have to"]),
            it('a3-07', 'Vera', 'Finn', 'st', 'The case might be heavy.', 'told', 'the case might be heavy', ['might:might>might']),
            it('a3-08', 'Theo', 'Iris', 'st', 'We should check the temperature log.', 'told', 'they should check the temperature log', ['who:We>they', 'should:should>should'])
          ]
        },
        {
          bg: 'control', place: 'Control room', time: 'Monday · 2:40 a.m.', ctx: 'Friday · workshop recording', steps: [
            N('Quinn', 'These recordings are from Friday, in the workshop. I’m writing on Monday, in the control room.', 'Estas grabaciones son del viernes, en el taller. Yo escribo el lunes, en la sala de control.'),
            N('Quinn', 'So “tomorrow” isn’t tomorrow anymore. And “here” isn’t here.', 'Así que «mañana» ya no es mañana. Y «aquí» ya no es aquí.'),
            it('a3-09', 'Theo', 'Vera', 'st', 'I will test the lens tomorrow.', 'told', '@S would test the lens {the next day|the following day|on Saturday}', ['will:will>would', 'tw:tomorrow>{the next day|the following day|on Saturday}']),
            it('a3-10', 'Vera', 'Finn', 'st', 'I am working here.', 'told', '@S was working {there|in the workshop}', ['pc:am+working>was working', 'tw:here>{there|in the workshop}']),
            it('a3-11', 'Finn', 'Iris', 'st', 'I received the note yesterday.', 'told', '@S had received the note {the day before|the previous day|on Thursday}', ['pst:received>had received', 'tw:yesterday>{the day before|the previous day|on Thursday}']),
            it('a3-12', 'Iris', 'Theo', 'st', 'I need the report today.', 'told', '@S needed the report {that day|on Friday}', ['ps:need>needed', 'tw:today>{that day|on Friday}']),
            it('a3-13', 'Theo', 'Finn', 'st', 'I am checking the seal now.', 'told', '@S was checking the seal {then|at that moment|at that time}', ['pc:am+checking>was checking', 'tw:now>{then|at that moment|at that time}']),
            it('a3-14', 'Vera', 'Iris', 'st', 'This case is too warm.', 'told', '{that|the} case was too warm', ['tw:This>{that case|the case}', 'ps:is>was']),
            it('a3-15', 'Iris', 'Theo', 'cmd', 'Move these boxes tonight.', 'toldTo', 'to move {those|the} boxes {that night|on Friday night}', ['imp:Move>to move', 'tw:these>{those boxes|the boxes}', 'tw:tonight>{that night|on Friday night}'])
          ]
        },
        {
          bg: 'dome', place: 'Telescope dome', time: 'Monday · 3:30 a.m.', steps: [
            N(null, 'Under the giant telescope, the whole team is waiting. Everyone wants to tell their side.', 'Bajo el telescopio gigante, todo el equipo espera. Todos quieren contar su versión.'),
            N('Quinn', 'Said and told are fine… but a good reporter picks the verb that shows the intention.', 'Said y told están bien… pero un buen periodista elige el verbo que muestra la intención.'),
            it('a3-16', 'Theo', 'Quinn', 'st', "I didn't open the sealed case!", 'claimed', '@S had not opened the sealed case', ["pst:didn't+open>had not opened"], {
              r: ['vclause'], pick: ['claimed', 'told', 'asked', 'warnedTo'], ctx: 'Theo · defending himself',
              soft: softTold('@S had not opened the sealed case', 'Correcto. Pero Theo se está defendiendo: «claimed» cuenta mejor esa intención.')
            }),
            it('a3-17', 'Vera', 'Quinn', 'st', 'The cooler failed, so I moved the lens.', 'explained', 'the cooler had failed so @S had moved the lens', ['pst:failed>had failed', 'pst:moved>had moved'], {
              pick: ['explained', 'claimed', 'told', 'encouragedTo'], ctx: 'Vera · giving the reason',
              soft: [{ v: 'told|said', b: 'the cooler had failed so @S had moved the lens', note: 'Correcto. Pero Vera da una razón: «explained» lo cuenta mejor.' },
                     { v: 'claimed', b: 'the cooler had failed so @S had moved the lens', note: 'Gramaticalmente bien, pero «claimed» sugiere que dudas de ella. Vera está explicando: «explained».' }],
              line: { w: 'Vera', t: 'Cold storage. I took it to cold storage!' }
            }),
            it('a3-18', 'Finn', 'Quinn', 'st', "I'll send you the original form.", 'promisedThat', '@S would send me the original form', ["will:I'll>{would|to send}", 'who:you>me'], {
              more: [{ v: 'promisedTo', b: 'to send me the original form' }],
              pick: ['promisedTo', 'wondered', 'warnedTo', 'told'], ctx: 'Finn · a promise',
              soft: softTold('@S would send me the original form', 'Correcto. Pero es una promesa: «Finn promised to send me…» es más preciso.')
            }),
            it('a3-19', 'Vera', 'Theo', 'cmd', "Don't use the old room labels.", 'warnedTo', 'not to use the old room labels', ["neg:Don't+use>not to use"], {
              r: ['vinf'], pick: ['warnedTo', 'advisedTo', 'claimed', 'wondered'], ctx: 'Vera · to Theo, a warning',
              soft: [{ v: 'toldTo|askedTo', b: 'not to use the old room labels', note: 'Correcto. Pero es una advertencia de peligro: «warned» lo cuenta mejor.' }]
            }),
            it('a3-20', 'Iris', 'Theo', 'cmd', 'You should talk to Vera.', 'advisedTo', 'to talk to Vera', ['vinf:should+talk>to talk'], {
              pick: ['advisedTo', 'warnedTo', 'explained', 'wondered'], ctx: 'Iris · advice for Theo',
              soft: softTold('@L should talk to Vera', 'Correcto (should no cambia). Pero es un consejo: «Iris advised Theo to talk to Vera» es más preciso.')
            }),
            it('a3-21', 'Iris', 'Vera', 'cmd', 'Go on, tell everyone what happened!', 'encouragedTo', 'to tell everyone what {had happened|happened}', ['imp:tell>to tell'], {
              pick: ['encouragedTo', 'warnedTo', 'claimed', 'promisedTo'], ctx: 'Iris · supporting Vera',
              soft: [{ v: 'toldTo|askedTo', b: 'to tell everyone what {had happened|happened}', note: 'Correcto. Pero Iris la está animando: «encouraged» cuenta mejor la intención.' }]
            }),
            it('a3-22', 'Finn', 'Theo', 'q', 'Where did you find that floor plan?', 'wantedToKnow|asked', 'where @L had found {that|the} floor plan', ['do:did>∅', 'pst:find>had found'], {
              r: ['vq'], pick: ['wantedToKnow', 'asked', 'claimed', 'advisedTo'], ctx: 'Finn · to Theo'
            }),
            it('a3-23', 'Theo', 'Quinn', 'q', 'Is the lens still safe?', 'wondered|wantedToKnow|asked', '{if|whether} the lens was still safe', ['yn:Is>{if|whether}', 'ps:Is>was'], {
              pick: ['wondered', 'wantedToKnow', 'explained', 'encouragedTo'], ctx: 'Theo · thinking aloud'
            }),
            N(null, 'Vera’s radio crackles. She is in the service corridor — right now.', 'La radio de Vera chisporrotea. Está en el pasillo de servicio, ahora mismo.'),
            it('a3-24', 'Vera', 'Quinn', 'recent', 'I can see the cold storage door.', 'said|told', '@S {can|could} see the cold storage door', ['recent:can>{can|could}'], { r: ['recent'], pick: true, ctx: 'LIVE · Vera on the radio, seconds ago' }),
            it('a3-25', 'Vera', 'Quinn', 'recent', 'The seal is intact.', 'said|told', 'the seal {is|was} intact', ['recent:is>{is|was}'], { pick: true, ctx: 'LIVE · Vera on the radio, seconds ago' }),
            it('a3-26', 'Theo', 'Quinn', 'truth', 'Warm air rises.', 'said|told', 'warm air rises', ['truth:rises>rises'], {
              pick: true, ctx: 'Theo · a scientific fact',
              soft: softTold('warm air rose', 'Correcto, pero es una verdad general: lo natural es no cambiar el tiempo (rises).')
            })
          ]
        },
        {
          bg: 'coldstorage', place: 'Cold storage', time: 'Monday · 4:10 a.m.', steps: [
            N(null, 'Frost on the walls. A padded case on a cart. Vera opens it slowly. The Aurora lens shines, perfect and cold.', 'Escarcha en las paredes. Una caja acolchada sobre un carro. Vera la abre despacio. La lente Aurora brilla, perfecta y fría.'),
            N('Quinn', 'No thief. Just a broken cooler, a careful technician… and one old label.', 'Ningún ladrón. Solo una refrigeración averiada, una técnica cuidadosa… y una etiqueta vieja.'),
            it('a3-27', 'Iris', 'Quinn', 'st', 'Aurora is safe, and we will add a new transfer rule.', 'told|said', 'Aurora was safe and {they would|would} add a new transfer rule', ['ps:is>was', 'who:we>they', 'will:will>would'], { pick: true, ctx: 'Iris · to you' }),
            it('a3-28', 'Theo', 'Iris', 'st', 'I read an old floor plan.', 'explained', '@S had read an old floor plan', ['pst:read>had read'], {
              pick: ['explained', 'warnedTo', 'wondered', 'told'], ctx: 'Theo · to Iris',
              soft: softTold('@S had read an old floor plan', 'Correcto. Theo está dando la razón del error: «explained» es más preciso.')
            }),
            it('a3-29', 'Iris', 'Theo', 'cmd', 'Check every label before the next transfer.', 'advisedTo|toldTo|askedTo', 'to check every label before the next transfer', ['imp:Check>to check'], { pick: ['advisedTo', 'told', 'claimed', 'wondered'], ctx: 'Iris · to Theo' }),
            it('a3-30', 'Quinn', 'Iris', 'q', 'Can I publish the whole story?', 'asked', '{if|whether} I could publish the whole story', ['yn:Can>{if|whether}', 'can:Can>could'], { pick: true, ctx: 'Your question to Iris' }),
            it('a3-31', 'Iris', 'Quinn', 'st', 'You can publish everything.', 'told|said', 'I could publish everything', ['who:You>I', 'can:can>could'], { pick: true, ctx: 'Iris · to you', line: { w: 'Iris', t: 'Every word. Exactly as we said it.' } })
          ]
        }
      ]
    }
  ];

  // Frases del jugador que aparecen en la portada final
  const PRESS = ['a1-15', 'a1-17', 'a2-15', 'a3-04', 'a3-17', 'a3-16', 'a3-28', 'a3-27'];

  // Índice de ítems
  const ITEMS = {};
  ACTS.forEach((a, ai) => a.scenes.forEach((sc, si) => sc.steps.forEach((st, ti) => {
    if (st.id) { st.act = ai; st.scene = si; st.step = ti; if (!st.ctx && sc.ctx) st.ctx = sc.ctx; ITEMS[st.id] = st; }
  })));

  const api = { ACTS, ITEMS, PRESS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Content = api;
})(typeof window !== 'undefined' ? window : globalThis);
