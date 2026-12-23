(function (root) {
  'use strict';
  const doc = root.document;
  const preference = 'castori.sounds';
  const festivePreference = 'castori.christmas.effects.v1';
  const accessible = () => doc.body.dataset.access === 'open' && !doc.hidden && doc.visibilityState !== 'hidden';
  const Audio = root.AudioContext || root.webkitAudioContext;
  const notes = {
    welcome: [523, 659], test: [523, 659, 784], bells: [880, 988, 1319],
    castori: [330, 494], mimosuga: [392, 523, 659], vaca: [659, 988, 659],
    corte: [294, 370, 440], dulcimiel: [523, 784], map: [440, 659],
    paper: [392, 494], talk: [349, 523], night: [392, 330, 262]
  };
  let ctx, audio, bus, opening, deadline, enabled = true, greeted = false;
  let lastCue = -Infinity, stored = true;
  const panel = () => doc.querySelector('[data-sound-panel]');
  const uncertain = 'No se ha podido iniciar el audio. Toca «Probar sonido» para volver a intentarlo.';
  const speaker = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9z ${on ? 'M16 8q5 4 0 8 M19 5q7 7 0 14' : 'M16 9l6 6m0-6-6 6'}"/></svg>`;

  // Treat either of the two previous explicit mute settings as a request for quiet.
  function readEnabled() {
    try {
      if (root.localStorage.getItem(preference) === 'no') return false;
      return JSON.parse(root.localStorage.getItem(festivePreference))?.soundMuted !== true;
    } catch { return true; }
  }

  function sync() {
    const trigger = doc.querySelector('[data-cc-sound]');
    const state = enabled ? 'activado' : 'silenciado';
    trigger.innerHTML = speaker(enabled) + '<span>' + (enabled ? 'Sonido' : 'Silencio') + '</span>';
    trigger.setAttribute('aria-label', 'Sonido de la casa ' + state + '. Ajustes y prueba');
    trigger.title = 'Sonido ' + state + ' · Ajustes y prueba';
    trigger.dataset.muted = String(!enabled);
    const box = panel();
    if (!box) return;
    box.querySelector('[data-sound-mute]').hidden = !enabled;
    box.querySelector('[data-sound-test]').innerHTML = speaker(true) + (enabled ? 'Probar sonido' : 'Activar y probar');
    box.querySelector('[data-sound-status]').textContent = enabled
      ? 'Escucha las tres notas de Castori.'
      : 'Los efectos de la casa están en silencio.';
    box.querySelector('[data-sound-memory]').hidden = stored;
  }

  function report(message) {
    const status = panel()?.querySelector('[data-sound-status]');
    if (status) status.textContent = message;
  }

  function stop() {
    clearTimeout(deadline);
    opening = null;
    const previous = audio;
    audio = bus = null;
    lastCue = -Infinity;
    try {
      if (previous && previous.state !== 'closed') previous.close()?.catch(() => {});
    } catch { /* The browser may already have released its output. */ }
  }

  function setEnabled(value, persist = true) {
    enabled = value;
    if (!value) stop();
    if (persist) {
      try {
        root.localStorage.setItem(preference, value ? 'yes' : 'no');
        stored = true;
      } catch { stored = false; }
    }
    root.CastoriChristmas?.syncSound(value, persist);
    sync();
  }

  function settings() {
    ctx.showModal(`<section class="cs-settings" data-sound-panel>
      <div class="eyebrow">CASA TOSICO</div>
      <h2 id="modal-title">Sonido de la casa</h2>
      <p>Un mismo botón para las notas de los amigos, los cascabeles y las travesuras. Los cuentos narrados y las películas tienen sus propios controles.</p>
      <div class="cs-sample">
        <p data-sound-status role="status" aria-live="polite"></p>
        <div class="cs-actions">
          <button type="button" class="button" data-sound-test></button>
          <button type="button" class="button secondary" data-sound-mute>Silenciar efectos</button>
        </div>
      </div>
      <p class="cs-help" data-sound-memory hidden>En este navegador el ajuste solo durará hasta que cierres la página.</p>
      <details>
        <summary>¿No oyes las notas?</summary>
        <p>Comprueba el volumen multimedia y el modo silencio del móvil. Mira si el sonido sale por unos auriculares, otro altavoz o una pestaña silenciada. Después vuelve a probar.</p>
      </details>
    </section>`);
    sync();
  }

  // A short envelope per partial, with a quiet tail and no click at either end.
  function instrument(engine, output) {
    const base = engine.currentTime + 0.015;
    return function voice(offset, duration, level, wave, pitches, attack = .018) {
      const oscillator = engine.createOscillator(), envelope = engine.createGain();
      const t = base + offset;
      oscillator.type = wave;
      oscillator.frequency.setValueAtTime(pitches[0], t);
      for (let n = 1; n < pitches.length; n++) {
        oscillator.frequency.linearRampToValueAtTime(pitches[n], t + duration * n / (pitches.length - 1));
      }
      envelope.gain.setValueAtTime(0, t);
      envelope.gain.linearRampToValueAtTime(level, t + attack);
      envelope.gain.linearRampToValueAtTime(level * .4, t + duration * .54);
      envelope.gain.exponentialRampToValueAtTime(.0001, t + duration);
      oscillator.connect(envelope);
      envelope.connect(output);
      oscillator.start(t);
      oscillator.stop(t + duration + .01);
    };
  }

  function phrase(key, play) {
    if (key === 'quack') {
      // Two pinched, descending calls with a nasal second harmonic.
      for (const [at, pitch] of [[0, 1], [.24, .91]]) {
        play(at, .21, .128, 'triangle', [345, 576, 442, 332, 275].map(x => x * pitch));
        play(at, .16, .064, 'sine', [710, 1090, 795, 602].map(x => x * pitch));
      }
    } else if (key === 'moo') {
      // Emphasise the upper harmonics so the low call survives a phone speaker.
      [.115, .085, .065, .03].forEach((gain, i) => {
        play(0, .98, gain, i ? 'sine' : 'triangle', [123, 177, 182, 180, 161, 130, 113].map(x => x * (i + 1)), .125);
      });
    } else if (key === 'glitch') {
      [733, 489, 924, 489, 611].forEach((hz, i) => play(i * .072, .085, .097, 'triangle', [hz, hz, hz * .87], .009));
    } else {
      const bells = key === 'bells';
      const melody = notes[key];
      melody.forEach((hz, i) => {
        const at = i * (key === 'test' ? .24 : .13);
        play(at, bells ? .41 : .46, bells ? .095 : .14, 'sine', [hz]);
        play(at, .32, bells ? .032 : .025, 'sine', [hz * (bells ? 2.76 : 2)]);
        if (bells) play(at, .22, .012, 'sine', [hz * 4.07]);
      });
    }
  }

  // Never unlock or queue automatic appearances. Only a genuine gesture may do that.
  function cue(key) {
    if (!enabled || !audio || audio.state !== 'running' || !accessible()) return false;
    if (!Object.hasOwn(notes, key) && !['quack', 'moo', 'glitch'].includes(key)) return false;
    const now = audio.currentTime;
    if (key !== 'test' && now - lastCue < .18) return false;
    try {
      if (bus) {
        bus.gain.setTargetAtTime(0, now, .012);
        const old = bus;
        setTimeout(() => old.disconnect(), 90);
      }
      bus = audio.createGain();
      bus.connect(audio.destination);
      phrase(key, instrument(audio, bus));
      lastCue = now;
      greeted = true;
      if (key === 'test') report('La prueba tiene tres notas, de grave a aguda.');
      return true;
    } catch {
      stop();
      report(uncertain);
      return false;
    }
  }

  function fail(engine) {
    if (audio !== engine) return;
    stop();
    report(uncertain);
  }

  // Called in capture phase, before navigation, network awaits and dialog changes.
  function unlock(key) {
    if (!enabled || !accessible()) return;
    if (!Audio) {
      report('Este navegador no ofrece audio para los efectos. Prueba a abrir la casa en otro navegador.');
      return;
    }
    try {
      if (!audio || audio.state === 'closed') {
        stop();
        audio = new Audio();
      }
      const engine = audio;
      if (engine.state === 'running') {
        opening = null;
        clearTimeout(deadline);
        if (key) cue(key);
        return;
      }
      const request = opening = { key: key || opening?.key };
      clearTimeout(deadline);
      deadline = setTimeout(() => { if (opening === request) fail(engine); }, 1800);
      // Resume interrupted iOS sessions too. A one-frame silent source primes WebKit
      // while the gesture is still in progress, before the resume promise settles.
      const ready = engine.resume();
      if (engine.createBufferSource) {
        const prime = engine.createBufferSource();
        prime.buffer = engine.createBuffer(1, 1, engine.sampleRate);
        prime.connect(engine.destination);
        prime.start();
      }
      Promise.resolve(ready).then(() => {
        if (opening !== request || audio !== engine) return;
        if (engine.state !== 'running') return fail(engine);
        clearTimeout(deadline);
        opening = null;
        if (request.key) cue(request.key);
      }, () => { if (opening === request) fail(engine); });
    } catch { fail(audio); }
  }

  function action(event) {
    if (!event.isTrusted || !accessible()) return;
    const target = event.target;
    const b = target.closest?.('button, a');
    if (b?.disabled) return;
    if (b?.hasAttribute('data-cc-sound')) {
      settings();
      if (enabled) unlock('test');
      return;
    }
    if (b?.hasAttribute('data-sound-mute') || (b?.hasAttribute('data-christmas-sound') && enabled)) {
      setEnabled(false);
      return;
    }
    if (b?.hasAttribute('data-sound-test') || b?.hasAttribute('data-christmas-sound')) {
      if (!enabled) setEnabled(true);
      unlock('test');
      return;
    }
    if (!enabled) return;
    const data = b?.dataset || {};
    const view = ctx.view();
    // Never add a sound when composing, sending, visiting the clinic, entering
    // the private desk or controlling an independent story / film soundtrack.
    if (data.chat === 'salchicher' || data.view === 'control' || data.place === 'salchicher' ||
        ['control', 'clinic', 'consultation'].includes(view) ||
        target.closest?.('input,textarea,select,[contenteditable],form,.cs-settings,.vl-night,dialog:not(#modal),[data-vaca-arrival-play]')) return;
    const atChristmas = root.CastoriChristmas?.isActive();
    const nav = ['home', 'library', 'map', 'memories', 'conversations', 'vaca', 'wishes'].includes(data.view);
    let key;
    if (data.chat || data.casa || data.place) key = data.chat || data.casa || data.place;
    else if (data.story || data.liveStory || nav) key = atChristmas ? 'bells' : data.view || 'welcome';
    else if (data.ct) key = data.ct === 'cow' ? 'moo' : 'welcome';
    else if (view === 'home' && !greeted && !target.closest?.('dialog')) key = atChristmas ? 'bells' : 'welcome';
    if (key && !['moo', 'bells'].includes(key) && !Object.hasOwn(notes, key)) key = 'welcome';
    unlock(key);
  }

  function init(context) {
    if (ctx || !doc) return;
    ctx = context;
    enabled = readEnabled();
    doc.querySelector('#theme-toggle').insertAdjacentHTML('beforebegin',
      '<button type="button" class="cs-trigger" data-cc-sound aria-haspopup="dialog" aria-controls="modal"></button>');
    sync();
    doc.addEventListener('click', action, true);
    doc.addEventListener('touchend', e => {
      if (e.isTrusted && enabled && accessible() && audio?.state !== 'running') unlock();
    }, { capture: true, passive: true });
    doc.addEventListener('visibilitychange', () => { if (!accessible()) stop(); });
    root.addEventListener('pagehide', stop);
    root.addEventListener('storage', e => {
      if (e.key === preference && (e.newValue === 'yes' || e.newValue === 'no')) setEnabled(e.newValue === 'yes', false);
    });
  }

  root.CastoriSound = {
    init, stop, cue, enabled: () => enabled,
    primed: () => !!opening || audio?.state === 'running',
    startFilm: event => { if (event?.isTrusted && enabled) unlock('bells'); }
  };
})(typeof window === 'undefined' ? globalThis : window);
