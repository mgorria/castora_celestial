/* One short, unannounced interruption. No dates, clues or private visit data in the client. */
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
  function later(run, delay) {
    if (run === job) run.timer = setTimeout(() => tick(run), delay);
  }
  async function tick(run) {
    if (run !== job) return;
    if (!eligible()) {
      if (doc.hidden) return;
      return later(run, 900);
    }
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
        || !/^\d{4}-\d{2}-\d{2}$/.test(current.day)) return clear();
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
    doc.addEventListener('visibilitychange', () => { if (doc.hidden) clear(); });
    root.addEventListener('pagehide', clear);
    // Any deliberate interaction dismisses the apparition. Never intercept the user's next click.
    doc.addEventListener('pointerdown', () => { if (job?.layer) clear(); }, true);
    doc.addEventListener('keydown', event => {
      if (!job?.layer) return;
      if (event.key === 'Escape') event.preventDefault();
      clear();
    }, true);
  }
  root.CastoriAnunciadores = {init, sync, clear};
})(typeof window === 'undefined' ? globalThis : window);
