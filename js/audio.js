/* REPORTED — banda sonora atmosférica + efectos de sonido refinados */
(function (root) {
  'use strict';

  const TRACKS = {
    venus: 'assets/audio/venus.mp3',
    covert: 'assets/audio/covert.mp3'
  };
  const TARGET_VOL = 0.24;

  let ctx = null;
  let master = null;
  let enabled = true;
  let musicEnabled = true;
  let currentTheme = 'venus';
  let activeAudio = null;
  let fadingOut = [];
  let fadeRaf = null;
  let duckFactor = 1;
  let duckTimer = null;

  function initCtx() {
    if (ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.85;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; }
  }

  function noiseBuf(sec) {
    const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * sec), ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  function softTone(freq, t0, dur, type, vol, endFreq, lpFreq) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.014, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    if (lpFreq) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = lpFreq;
      o.connect(f);
      f.connect(g);
    } else {
      o.connect(g);
    }
    g.connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.04);
  }

  function filteredNoise(t0, dur, freq, q, vol, type) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf(dur + 0.04);
    const f = ctx.createBiquadFilter();
    f.type = type || 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q || 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.008, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f);
    f.connect(g);
    g.connect(master);
    s.start(t0);
    s.stop(t0 + dur + 0.04);
  }

  // ---------- Efectos de sonido orgánicos ----------
  const SFX = {
    key() {
      const t = ctx.currentTime;
      const pitch = 175 + Math.random() * 45;
      softTone(pitch, t, 0.028, 'triangle', 0.032, pitch * 0.72, 650);
      filteredNoise(t, 0.018, 1350 + Math.random() * 500, 1.8, 0.022, 'bandpass');
    },
    click() {
      const t = ctx.currentTime;
      softTone(760, t, 0.045, 'sine', 0.04, 540, 2000);
    },
    lock() {
      const t = ctx.currentTime;
      softTone(587.33, t, 0.22, 'sine', 0.065);
      softTone(880.00, t + 0.045, 0.30, 'triangle', 0.045, null, 2200);
    },
    ok() {
      const t = ctx.currentTime;
      duckMusic(1400, 0.45);
      [349.23, 440.00, 523.25, 659.25, 783.99].forEach((f, i) => {
        softTone(f, t + i * 0.065, 0.65, i < 2 ? 'triangle' : 'sine', 0.055, null, 2400);
      });
    },
    err() {
      const t = ctx.currentTime;
      softTone(220, t, 0.11, 'triangle', 0.06, 185, 520);
      softTone(174.61, t + 0.09, 0.16, 'triangle', 0.055, 145, 480);
    },
    stamp() {
      const t = ctx.currentTime;
      filteredNoise(t, 0.09, 320, 0.8, 0.24, 'lowpass');
      softTone(96, t, 0.14, 'sine', 0.22, 42);
    },
    whoosh() {
      const t = ctx.currentTime;
      const s = ctx.createBufferSource();
      s.buffer = noiseBuf(0.85);
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.Q.value = 1.2;
      f.frequency.setValueAtTime(160, t);
      f.frequency.exponentialRampToValueAtTime(850, t + 0.28);
      f.frequency.exponentialRampToValueAtTime(180, t + 0.8);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.26);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.82);
      s.connect(f); f.connect(g); g.connect(master);
      s.start(t); s.stop(t + 0.85);
      softTone(220, t + 0.05, 0.7, 'sine', 0.04, 164.81);
    },
    discover() {
      const t = ctx.currentTime;
      duckMusic(1800, 0.42);
      [587.33, 880.00, 1174.66, 1479.98].forEach((f, i) => {
        softTone(f, t + i * 0.09, 0.95, 'sine', 0.05);
      });
    },
    page() {
      const t = ctx.currentTime;
      filteredNoise(t, 0.14, 1450, 0.7, 0.045, 'bandpass');
    }
  };

  function play(name) {
    if (!enabled) return;
    initCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    try { SFX[name] && SFX[name](); } catch (e) { }
  }

  // ---------- Música de fondo con crossfade ----------
  function duckMusic(ms, factor) {
    duckFactor = factor;
    clearTimeout(duckTimer);
    scheduleFadeLoop();
    duckTimer = setTimeout(() => {
      duckFactor = 1;
      scheduleFadeLoop();
    }, ms);
  }

  function createTrackAudio(theme) {
    const src = TRACKS[theme] || TRACKS.venus;
    const el = new Audio(src);
    el.loop = true;
    el.preload = 'auto';
    el.volume = 0;
    el._theme = theme;
    return el;
  }

  function scheduleFadeLoop() {
    if (fadeRaf || typeof requestAnimationFrame === 'undefined') return;
    let last = performance.now();
    function step(now) {
      const dt = Math.min(0.1, Math.max(0.008, (now - last) / 1000));
      last = now;
      let moving = false;

      if (activeAudio) {
        const goal = (enabled && musicEnabled) ? TARGET_VOL * duckFactor : 0;
        const speed = goal > activeAudio.volume ? 0.18 : 0.35;
        const diff = goal - activeAudio.volume;
        if (Math.abs(diff) > 0.003) {
          activeAudio.volume = Math.max(0, Math.min(1, activeAudio.volume + Math.sign(diff) * Math.min(Math.abs(diff), dt * speed)));
          moving = true;
        } else {
          activeAudio.volume = goal;
        }
      }

      const keep = [];
      for (const old of fadingOut) {
        const nextVol = old.volume - dt * 0.28;
        if (nextVol > 0.003) {
          old.volume = nextVol;
          keep.push(old);
          moving = true;
        } else {
          old.volume = 0;
          try { old.pause(); } catch (e) { }
        }
      }
      fadingOut = keep;

      if (moving) {
        fadeRaf = requestAnimationFrame(step);
      } else {
        fadeRaf = null;
      }
    }
    fadeRaf = requestAnimationFrame(step);
  }

  function startAmbient(theme) {
    if (theme && TRACKS[theme]) currentTheme = theme;
    if (!enabled || !musicEnabled) return;
    if (typeof Audio === 'undefined') return;

    if (activeAudio && activeAudio._theme === currentTheme) {
      if (activeAudio.paused) {
        activeAudio.play().catch(() => {});
      }
      scheduleFadeLoop();
      return;
    }

    if (activeAudio) {
      fadingOut.push(activeAudio);
      activeAudio = null;
    }

    const next = createTrackAudio(currentTheme);
    activeAudio = next;
    const p = next.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        if (activeAudio === next) activeAudio = null;
      });
    }
    scheduleFadeLoop();
  }

  function setTheme(theme) {
    if (!TRACKS[theme]) return;
    const changed = currentTheme !== theme;
    currentTheme = theme;
    if (!enabled || !musicEnabled) return;
    if (!activeAudio || changed) {
      startAmbient(theme);
    }
  }

  function stopAmbient() {
    if (activeAudio) {
      fadingOut.push(activeAudio);
      activeAudio = null;
      scheduleFadeLoop();
    }
  }

  root.Sound = {
    play,
    startAmbient,
    stopAmbient,
    setTheme,
    set enabled(v) {
      enabled = !!v;
      if (!enabled) stopAmbient();
      else if (musicEnabled) startAmbient();
    },
    get enabled() { return enabled; },
    set musicEnabled(v) {
      musicEnabled = !!v;
      if (!musicEnabled) stopAmbient();
      else if (enabled) startAmbient();
    },
    get musicEnabled() { return musicEnabled; }
  };
})(window);
