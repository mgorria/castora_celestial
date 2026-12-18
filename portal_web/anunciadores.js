/* One daily scene and occasional glimpses. Only the server knows the campaign dates. */
(function (root) {
  'use strict';
  const doc = root.document;
  const portraits = ['castori', 'mimosuga', 'salchicher', 'vaca', 'dulcimiel', 'corte'];
  const files = {
    1: ['gorro', 'lavadora'],
    2: ['duende', 'gorro', 'azulejos'],
    3: [...portraits, 'pasillo', 'ventana']
  };
  const path = name => 'assets/anunciador-' + name + '.webp';
  const descriptions = [
    '', 'Por un instante, una lavadora llena de patitos de goma mira a Patita.',
    'Un patito se pasea en el ventilador. Otros tres trepan por la pared del baño.',
    '¡Todos los amigos se han convertido en patitos! Una multitud ocupa el pasillo. A lo lejos se oye un muuu.'
  ];
  const seen = new Set();
  let ctx, job;
  function eligible() {
    if (doc.hidden || doc.body.dataset.access !== 'open' || ctx.mode() !== 'live'
        || !['home', 'map', 'conversations', 'library', 'memories'].includes(ctx.view())
        || doc.activeElement?.matches('input,textarea,select,[contenteditable]')
        || doc.querySelector('.sidebar.open,dialog[open]:not(#modal)')) return false;
    const modal = doc.querySelector('#modal[open]');
    return !modal || (!!modal.querySelector('.vl-paper,.vl-talk') && !!root.HTMLElement?.prototype.showPopover);
  }
  function reduced() {
    const seasonal = root.CastoriChristmas?.preferences?.();
    return seasonal?.motionPaused || seasonal?.reducedMotion || root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }
  function clear() {
    if (!job) return;
    const old = job;
    job = null;
    if (old.layer) quietUntil = Date.now() + 3500;
    clearTimeout(old.timer);
    old.controller?.abort();
    old.layer?.remove();
    doc.body.removeAttribute('data-cuac');
    doc.body.removeAttribute('data-cuac-ruido');
    doc.body.removeAttribute('data-cuac-amigos');
  }
  function readyImage(name) {
    const img = new root.Image();
    img.src = path(name);
    if (img.decode) return img.decode().then(() => img);
    return new Promise((ok, fail) => {
      img.onload = () => ok(img);
      img.onerror = fail;
      if (img.complete) img.naturalWidth ? ok(img) : fail();
    });
  }
  function toy(name, style = '') {
    return '<img class="pa-toy ' + style + '" src="' + path(name) + '" alt="" draggable="false">';
  }
  function fan() {
    return '<div class="pa-fan"><div class="pa-rotor">' +
      [0,1,2,3].map(i => '<div class="pa-blade pa-b' + i + '"><i></i>' +
        (i === 0 ? toy('gorro') : '') + '</div>').join('') +
      '</div><div class="pa-hub"></div></div>';
  }
  function makeLayer(run) {
    const layer = run.layer = doc.createElement('div');
    layer.className = 'pa-layer';
    layer.dataset.scene = run.scene;
    layer.dataset.still = String(run.still);
    layer.setAttribute('role','status');
    const extra = run.still ? '' : run.scene === 1 ? toy('gorro','pa-peek') :
      run.scene === 2 ? fan() + ['duende','gorro','duende'].map((name,i) => toy(name,'pa-above pa-above-' + i)).join('') :
      '<div class="pa-company">' + portraits.map(name => toy(name)).join('') + '</div>';
    layer.innerHTML = '<div class="pa-mask" aria-hidden="true">' +
      '<div class="pa-grain"></div><div class="pa-splice"></div>' +
      '<div class="pa-frame"><div class="pa-blur"></div><div class="pa-focus"></div></div>' +
      extra + '<div class="pa-ink"><span></span></div></div><span class="pa-a11y"></span>';
    doc.body.append(layer);
    // Keep an open clipping readable and its focus unchanged, including in the top layer.
    if (layer.showPopover) {
      layer.setAttribute('popover','manual');
      layer.showPopover();
    }
    doc.body.dataset.cuac = run.scene;
    layer.querySelector('.pa-a11y').textContent = descriptions[run.scene];
  }
  // [time in milliseconds, stage, still, caption, sound]. All effects have a single lifetime.
  const reels = {
    1: [
      [0,'peek'], [1250,'cut','','','glitch'],
      [1690,'room','lavadora','¿Has mirado en la lavadora?','quack'],
      [4430,'echo'], [4890,'near','','Cuac.','quack'], [6240,'fade'], [6820,'end']
    ],
    2: [
      [0,'above','','','quack'], [1390,'cut','','','glitch'],
      [1830,'fan','','Mira arriba.'], [4510,'room','azulejos','No estás sola, Patita.','quack'],
      [7230,'fade'], [7820,'end']
    ],
    3: [
      [0,'cast','','','quack'], [2420,'cut','','','glitch'],
      [2850,'room','ventana','¿Quién ha llamado?'], [4920,'room','pasillo','Ella se acerca.','quack'],
      [7860,'dark'], [8420,'moo','','Muuuuuuu…','moo'], [10200,'fade'], [10800,'end']
    ]
  };
  function show(run) {
    stopGlimpse();
    run.still = !!reduced();
    makeLayer(run);
    const layer = run.layer;
    const still = reels[run.scene].filter(step => step[1] === 'room').at(-1);
    const reel = run.still ? [[0,'room',still[2],still[3],'quack'],[4600,'end']] : reels[run.scene];
    let index = 0;
    const step = () => {
      if (run !== job) return;
      const [at, stage, picture, caption, sound] = reel[index++];
      if (stage === 'end' || !eligible() || (!run.still && reduced())) return clear();
      doc.body.toggleAttribute('data-cuac-ruido', stage === 'cut' || stage === 'echo');
      doc.body.toggleAttribute('data-cuac-amigos', stage === 'cast');
      layer.dataset.stage = stage;
      if (picture) layer.style.setProperty('--pa-photo', 'url("' + path(picture) + '")');
      if (stage !== 'fade') layer.querySelector('.pa-ink span').textContent = caption || '';
      if (sound) root.CastoriSound?.cue(sound);
      run.timer = setTimeout(step, reel[index][0] - at);
    };
    step();
  }
  function alreadySeen(key) {
    if (seen.has(key)) return true;
    try { return root.localStorage.getItem(key) === '1'; } catch { return false; }
  }
  function mark(key) {
    seen.add(key);
    try { root.localStorage.setItem(key, '1'); } catch { /* The server also remembers Sandra's claim. */ }
  }
  // Each destination has its own retry interval. Only actual sightings start
  // the long cooldown. Sandra's allowance is also enforced across devices.
  const gap = 90 * 60 * 1000;
  const history = new Map();
  let glimpse, quietUntil = 0;
  function readHistory(key) {
    try { return JSON.parse(root.localStorage.getItem(key)) || history.get(key) || {}; }
    catch { return history.get(key) || {}; }
  }
  function remember(key, value) {
    history.set(key, value);
    try { root.localStorage.setItem(key, JSON.stringify(value)); } catch { /* Tab-only fallback. */ }
  }
  function stopGlimpse() {
    if (!glimpse) return;
    clearTimeout(glimpse.timer);
    clearTimeout(glimpse.expire);
    glimpse.controller?.abort();
    glimpse.layer?.remove();
    doc.body.removeAttribute('data-cuac-breve');
    glimpse = null;
  }
  function matches(run) {
    if (!eligible() || reduced() || ctx.current()?.day !== run.day || ctx.role() !== run.actor
        || job?.layer || (job && job.wait <= 0)) return false;
    if (run.reading) return !!run.reading.isConnected && !!run.reading.closest('#modal[open]');
    return ctx.view() === run.view && !doc.querySelector('#modal[open]');
  }
  function present(run) {
    if (job) job.wait = Math.max(job.wait, 4500);
    const layer = run.layer = doc.createElement('div');
    layer.className = 'pa-layer pa-glimpse';
    layer.dataset.stage = 'cut';
    layer.dataset.edge = run.edge;
    layer.setAttribute('aria-hidden','true');
    layer.innerHTML = '<div class="pa-grain"></div><div class="pa-splice"></div>' + toy(run.duck);
    doc.body.append(layer);
    if (layer.showPopover) {
      layer.setAttribute('popover','manual');
      layer.showPopover();
    }
    doc.body.setAttribute('data-cuac-breve','');
    run.timer = setTimeout(stopGlimpse, 650);
    root.CastoriSound?.cue('quack');
  }
  async function attempt(run) {
    if (run !== glimpse) return;
    try {
      const state = readHistory(run.key);
      if (Date.now() - state.shown < gap || (state.day === run.day && state.count >= 3)) return stopGlimpse();
      remember(run.key, {...state, tried:Date.now()});
      run.image = await readyImage(run.duck);
      if (run !== glimpse) return;
      if (!matches(run)) return stopGlimpse();
      const last = readHistory(run.key);
      if (Date.now() - last.shown < gap || (last.day === run.day && last.count >= 3)) return stopGlimpse();
      if (run.actor === 'sandra') {
        run.controller = new AbortController();
        const result = await ctx.glimpse(run.day, run.controller.signal);
        if (run !== glimpse) return;
        if (result?.show !== true) return stopGlimpse();
      }
      if (!matches(run)) return stopGlimpse();
      clearTimeout(run.expire);
      present(run);
      remember(run.key, {shown:Date.now(), count:run.count+1, day:run.day, edge:run.edge});
    } catch { if (run === glimpse) stopGlimpse(); }
  }
  function roll(reading, target) {
    const actor = ctx.role(), day = ctx.current()?.day;
    if (glimpse || !day || !['sandra','owner'].includes(actor)) return;
    const key = 'castori.interferencia.' + actor;
    const run = {actor, key, day, reading, view:target};
    if (!matches(run)) return;
    const last = readHistory(key), now = Date.now();
    run.count = last.day === day ? last.count || 0 : 0;
    if (run.count >= 3 || now - last.shown < gap) return;
    const visits = last.day === day ? {...last.visits} : {};
    const repeated = now - visits[target] < 45000;
    visits[target] = now;
    // A streak of bad luck cannot hide the first duck behind the entire menu.
    const due = !run.count && (Object.keys(visits).length >= 3 || ('paper' in visits && 'talk' in visits));
    // If a quick tap cancelled the scheduled duck before it even started
    // loading, let it follow the visitor to the next eligible page.
    if (repeated && (!due || now - last.tried < 45000)) return;
    remember(key, {...last, day, count:run.count, visits});
    if (!due && Math.random() >= (reading ? .38 : .14)) return;
    const edges = ['left','right','top'].filter(edge => edge !== last.edge);
    run.edge = edges[Math.floor(Math.random()*edges.length)];
    run.duck = Math.random() < .5 ? 'duende' : 'gorro';
    glimpse = run;
    // Let the pressed control finish its normal action and sound first.
    const delay = Math.max(quietUntil - now, 280 + Math.floor(Math.random()*220));
    run.timer = setTimeout(() => attempt(run), delay);
    run.expire = setTimeout(stopGlimpse, delay + 4000);
  }
  function opened(kind) {
    if (kind !== 'paper' && kind !== 'talk') return;
    const reading = doc.querySelector('#modal[open] .vl-' + kind);
    if (reading) roll(reading, kind);
  }
  function navigation(event) {
    if (!event.isTrusted || !ctx.current() || ctx.mode() !== 'live') return;
    const button = event.target.closest?.('button');
    if (!button || button.disabled) return;
    const view = button.dataset.view || button.dataset.casa;
    if (!['home','map','conversations','library','memories'].includes(view)) return;
    // Navigation runs in the app's delegated click listeners.
    setTimeout(() => roll(null, view), 0);
  }
  function teardown() {
    stopGlimpse();
    clear();
  }
  function later(run, delay) {
    if (run === job) run.timer = setTimeout(() => tick(run), delay);
  }
  async function tick(run) {
    if (run !== job) return;
    if (!eligible()) {
      if (doc.hidden) return;
      return later(run, 900);
    }
    if (glimpse) return later(run, 500);
    if (run.wait > 0) {
      run.wait -= 500;
      return later(run, 500);
    }
    if (alreadySeen(run.key)) return clear();
    try {
      // Decode all frames first. A failed download should not spend Sandra's turn.
      run.images = await Promise.all(files[run.scene].map(readyImage));
      if (job !== run) return;
      if (!eligible()) return later(run, 1000);
      if (run.actor === 'sandra') {
        run.controller = new AbortController();
        const result = await ctx.claim(run.day, run.controller.signal);
        if (job !== run) return;
        if (result?.show !== true) { seen.add(run.key); return clear(); }
      } else if (alreadySeen(run.key)) return clear();
      mark(run.key);
      if (!eligible()) return clear();
      show(run);
    } catch {
      if (job === run) {
        if (run.layer) clear();
        else later(run, 20000);
      }
    }
  }
  function sync() {
    const current = ctx.current(), actor = ctx.role();
    if (ctx.mode() !== 'live' || !['sandra','owner'].includes(actor)
        || !current || !Number.isInteger(current.scene) || !files[current.scene]
        || !/^\d{4}-\d{2}-\d{2}$/.test(current.day)) return teardown();
    if (glimpse && !matches(glimpse)) stopGlimpse();
    const key = 'castori.anunciadores.' + actor + '.' + current.day;
    if (job?.key === key) {
      if (job.layer && !eligible()) clear();
      else if (!job.layer && !job.controller && !current.available) clear();
      return;
    }
    clear();
    if (current.available !== true || alreadySeen(key) || doc.hidden) return;
    job = {key, actor, scene:current.scene, day:current.day, wait:8000 + Math.floor(Math.random() * 11000)};
    later(job, 500);
  }
  function init(context) {
    ctx = context;
    doc.addEventListener('visibilitychange', () => { if (doc.hidden) teardown(); });
    root.addEventListener('pagehide', teardown);
    doc.addEventListener('click', navigation, true);
    // Any deliberate interaction dismisses the apparition. Never intercept the user's next click.
    doc.addEventListener('pointerdown', () => { stopGlimpse(); if (job?.layer) clear(); }, true);
    doc.addEventListener('keydown', event => {
      stopGlimpse();
      if (!job?.layer) return;
      if (event.key === 'Escape') event.preventDefault();
      clear();
    }, true);
  }
  root.CastoriAnunciadores = {init, sync, opened, clear:teardown};
})(typeof window === 'undefined' ? globalThis : window);
