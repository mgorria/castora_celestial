(function (root) {
  'use strict';
  const doc = root.document;
  const art = {
    dawn: 'casa-manana.webp', night: 'casa-madrugada.webp', map: 'mapa.webp',
    tree: 'casa-celestial-navidad.png', office: 'casa-celestial-v2.png',
    sky: 'vaca-arrival-highway.webp', snow: 'vaca-arrival-arrival.webp', shed: 'vaca-arrival-departure.webp'
  };
  // Only templates ship with the page. Premieres and their dedications stay on the server.
  const films = {
    cumple: ['Cumpleaños', 'Una vela más', [
      ['night', 'Anoche, Castori pidió una estrella prestada. Tenía que devolverla antes del amanecer.'],
      ['dawn', 'Mimosuga la plantó en el centro de la tarta. Donetito se quedó vigilando las migas.'],
      ['sky', '¡Feliz cumpleaños, Patita! Pide un deseo. Nosotros nos encargamos de devolver la estrella.']
    ]],
    nochebuena: ['Nochebuena', 'La silla junto al fuego', [
      ['map', 'En el pueblo se habían apagado todas las ventanas. Todas, salvo una.'],
      ['night', 'Mimosuga acercó tu silla al fuego y Castori puso un plato más. Alguien daba golpecitos en la puerta.'],
      ['tree', '«¡Muuu! ¿Se puede pasar con una montaña de polvorones?». Feliz Nochebuena, Patita.']
    ]],
    reyes: ['Reyes Magos', 'El cuarto camello', [
      ['sky', 'Por la autopista astral pasaron tres camellos. Y luego un cuarto, con capa y cascabel.'],
      ['tree', 'Castori encontró una nota al pie del árbol. «Se nos ha unido una voluntaria. Come por cinco».'],
      ['snow', '¡Felices Reyes, Patita! La voluntaria dice que mires en tus zapatos. Y que ella no se ha comido el roscón.']
    ]],
    nieve: ['Primera nevada', 'El primer copo', [
      ['map', 'La mañana se quedó tan callada que se oyó caer el primer copo.'],
      ['dawn', 'Donetito salió a conocerlo. Cuando volvió, llevaba el invierno entero en el hocico.'],
      ['snow', 'Patita, te hemos guardado un trocito de nieve sin pisar. ¿Hacemos un ángel?']
    ]],
    apertura: ['Inauguración', 'Una llave diminuta', [
      ['office', 'Esta mañana llegó una llave tan pequeña que Castori tuvo que abrir el sobre con pinzas.'],
      ['map', 'En el mapa había aparecido un caminito nuevo. Al final, una puerta con tu inicial.'],
      ['dawn', '¡Queda inaugurado este rincón, Patita! Te toca a ti pasar la primera.']
    ]],
    visita: ['Visita inesperada', 'Tres golpes y un cascabel', [
      ['night', 'Toc, toc, toc. «¿Quién es?», preguntó Castori. Hubo un silencio larguísimo.'],
      ['shed', '«Un ruiseñor». Al otro lado de la puerta, dos cuernos hacían sombra en la nieve.'],
      ['snow', '«¡Sorpresaaaa, Patita! ¿A que canto MUUUUY bien?».']
    ]],
    fiesta: ['Fiesta sorpresa', 'Una reunión urgentísima', [
      ['office', 'En la oficina había una reunión urgentísima. Hasta Donetito llevaba pajarita.'],
      ['map', 'Un pueblo entero aguantaba la risa detrás de las cortinas. Castori levantó una patita y contó hasta tres.'],
      ['sky', '¡Sorpresa, Patita! Hoy brindamos por ti. La Vaca ya ha descorchado la horchata.']
    ]]
  };
  const date = new Intl.DateTimeFormat('es-ES', { dateStyle:'medium', timeStyle:'short', timeZone:'Europe/Madrid' });
  // Seven music-box phrases. Create the instrument only after the sound button is pressed.
  const motifs = {
    cumple:[0,4,7,12,9,7], nochebuena:[4,7,12,11,7,4], reyes:[0,2,3,7,10,7],
    nieve:[12,11,7,4,2,0], apertura:[0,7,9,12,14,16], visita:[0,0,0,7,9,12], fiesta:[0,4,7,9,7,12]
  };
  function musicBox(dialog, kind) {
    const Audio = root.AudioContext || root.webkitAudioContext;
    const button = dialog.querySelector('[data-music]');
    let synth, group, last = -1;
    function silence() {
      if (!group) return;
      const output = group;
      group = null;
      output.gain.setTargetAtTime(0, synth.currentTime, .02);
      setTimeout(() => output.disconnect(), 150);
    }
    function stop() {
      silence();
      synth?.close().catch(() => {});
      synth = null;
      button.textContent = 'Música';
      button.setAttribute('aria-pressed', 'false');
    }
    function play(n) {
      if (!synth || !dialog.open || doc.hidden) return;
      silence();
      group = synth.createGain();
      group.gain.value = .055;
      group.connect(synth.destination);
      const start = synth.currentTime + .025;
      const pitch = n === 1 ? 5 : 0;
      const line = n === 2 ? [...motifs[kind], 12, 19, 24] : motifs[kind];
      line.forEach((offset, i) => {
        const time = start + i * .38;
        const note = 392 * Math.pow(2, (offset + pitch) / 12);
        for (const [multiple, level, attack] of [[1, .9, .022], [2, .14, .006]]) {
          const osc = synth.createOscillator(), envelope = synth.createGain();
          osc.frequency.value = note * multiple;
          envelope.gain.setValueAtTime(0, time);
          envelope.gain.linearRampToValueAtTime(level, time + attack);
          envelope.gain.exponentialRampToValueAtTime(.0001, time + 1.8);
          osc.connect(envelope);
          envelope.connect(group);
          osc.start(time);
          osc.stop(time + 1.9);
        }
      });
    }
    button.hidden = !Audio;
    button.onclick = async () => {
      if (synth) { stop(); return; }
      let candidate;
      try {
        candidate = synth = new Audio();
        await candidate.resume();
        if (synth !== candidate || !dialog.open) return;
        button.textContent = 'Silenciar';
        button.setAttribute('aria-pressed', 'true');
        play(last);
      } catch (_) {
        if (candidate && synth !== candidate) return;
        stop();
        button.textContent = 'Reintentar música';
      }
    };
    return { stop, sync(n, paused) {
      if (doc.hidden || (paused && n === last)) silence();
      else if (last !== n) play(n);
      last = n;
    } };
  }
  const demoKey = 'castori.cinema.demo.v1';
  const validId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{12,80}$/.test(id);
  const known = row => row && validId(row.id) && Object.hasOwn(films, row.kind) && Number.isFinite(Date.parse(row.release));
  let ctx, scope, projector, replayRequest, homeTimer, demo;
  const esc = value => ctx.esc(String(value));
  const active = s => scope === s && s.node.isConnected && ctx.mode() === s.mode && (!s.admin || ctx.canUseControl());
  function demoTime(at) {
    if (!at) return Date.now();
    const parts = new Intl.DateTimeFormat('sv-SE', { timeZone:'Europe/Madrid', year:'numeric',
      month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23' });
    const possible = ['+01:00','+02:00'].map(zone => Date.parse(at + zone)).filter(t =>
      Number.isFinite(t) && parts.format(t).replace(' ', 'T') === at);
    if (possible.length !== 1 || possible[0] <= Date.now()) {
      throw new Error('Elige una hora futura de Madrid que no coincida con un cambio de hora.');
    }
    return possible[0];
  }
  function demoListing(admin, action) {
    if (!demo) {
      try { demo = JSON.parse(localStorage.getItem(demoKey)); } catch (_) {}
      if (!Array.isArray(demo)) demo = [{ id:'castori-demo-fiesta', kind:'fiesta', note:'Para Patita, con todo nuestro cariño.',
        release:new Date().toISOString() }];
      demo = demo.filter(known);
    }
    if (action) {
      if (action.action === 'remove') demo = demo.filter(row => row.id !== action.id);
      else if (!demo.some(row => row.id === action.id)) demo.push({ ...action, release:new Date(demoTime(action.at)).toISOString() });
      try { localStorage.setItem(demoKey, JSON.stringify(demo)); } catch (_) { ctx.toast('El boceto se guardará solo mientras la pestaña siga abierta.'); }
    }
    const scenes = demo.map(row => ({ ...row, ready:Date.parse(row.release) <= Date.now() }))
      .filter(row => admin || row.ready).sort((a,b) => Date.parse(b.release) - Date.parse(a.release));
    return { scenes, server_now:new Date().toISOString() };
  }
  function screen(row, preview = false) {
    projector?.close();
    const [label, title, acts] = films[row.kind];
    const dialog = doc.createElement('dialog');
    projector = dialog;
    dialog.className = 'cine-screen';
    dialog.dataset.film = row.kind;
    dialog.setAttribute('aria-labelledby', 'cine-title');
    dialog.innerHTML = `<header><span>${preview ? 'Ensayo privado' : 'Cine de la casa'} · ${label}</span>
      <div><button type="button" data-music aria-pressed="false">Música</button>
      <button type="button" class="cine-exit" autofocus>Cerrar</button></div></header>
      <div class="cine-stage" aria-hidden="true"></div>
      <div class="cine-line"><h2 id="cine-title">${title}</h2><p aria-live="polite" aria-atomic="true"></p><blockquote hidden></blockquote></div>
      <div class="cine-play"><button type="button" data-prev>Anterior</button><button type="button" data-auto>Pausar</button>
      <button type="button" data-next>Siguiente</button></div>`;
    doc.body.appendChild(dialog);
    const select = q => dialog.querySelector(q);
    const stage = select('.cine-stage'), prev = select('[data-prev]'), auto = select('[data-auto]'), next = select('[data-next]');
    const motion = root.matchMedia?.('(prefers-reduced-motion: reduce)');
    const box = musicBox(dialog, row.kind);
    let index = 0, timer, paused = motion?.matches || ctx.motion?.() === false || doc.body.classList.contains('christmas-paused');
    const sync = () => {
      clearTimeout(timer);
      const end = index === acts.length - 1;
      const still = paused || doc.hidden;
      box.sync(index, paused);
      dialog.classList.toggle('cine-still', Boolean(still));
      auto.textContent = paused ? 'Continuar' : 'Pausar';
      auto.hidden = end;
      prev.disabled = index === 0;
      next.textContent = end ? 'Volver a ver' : 'Siguiente';
      if (!still && !end) timer = setTimeout(() => frame(index + 1), 8000);
    };
    function frame(n) {
      index = n;
      const [image, line] = acts[n];
      stage.innerHTML = `<img src="assets/${art[image]}" alt=""><div class="cine-dust">${Array.from({ length:28 }, (_,i) =>
        `<i style="--x:${(i*37)%99}%;--y:${(i*17)%90}%;--delay:-${i*0.43}s"></i>`).join('')}</div>
        ${['reyes','visita','nochebuena'].includes(row.kind) ? '<div class="cine-comet">✦</div>' : ''}
        <span>${acts.map((_,i) => `<b class="${i===n?'lit':''}"></b>`).join('')}</span>`;
      select('p').textContent = line;
      const letter = select('blockquote');
      letter.hidden = n !== acts.length - 1 || !row.note;
      letter.textContent = letter.hidden ? '' : row.note;
      sync();
    }
    const reduce = () => { if (motion.matches) { paused = true; sync(); } };
    const close = () => dialog.close();
    select('.cine-exit').onclick = close;
    auto.onclick = () => { paused = !paused; sync(); };
    prev.onclick = () => frame(Math.max(index - 1, 0));
    next.onclick = () => frame((index + 1) % acts.length);
    doc.addEventListener('visibilitychange', sync);
    motion?.addEventListener?.('change', reduce);
    dialog.onclose = () => {
      clearTimeout(timer);
      box.stop();
      doc.removeEventListener('visibilitychange', sync);
      motion?.removeEventListener?.('change', reduce);
      if (projector === dialog) projector = null;
      dialog.remove();
    };
    frame(0);
    dialog.showModal();
  }
  async function replay(id) {
    if (!validId(id) || !['demo','live'].includes(ctx.mode())) return;
    replayRequest?.abort();
    const reader = replayRequest = new AbortController();
    try {
      const result = ctx.mode() === 'demo' ? demoListing(false) : await ctx.bridge.cinema(id, reader.signal);
      if (reader.signal.aborted) return;
      const row = result.scenes.find(item => item.id === id);
      if (!known(row)) throw new Error('Esta escena ya no está en la cartelera.');
      screen(row);
      if (ctx.mode() === 'demo' || ctx.role() === 'sandra') ctx.remember?.(id);
    } catch (error) {
      if (!reader.signal.aborted) ctx.toast(error.message);
    }
  }
  function ticket(row) {
    const [label,title,acts] = films[row.kind];
    return `<button type="button" class="cine-ticket" data-premiere="${row.id}">
      <img src="assets/${art[acts[0][0]]}" alt="" loading="lazy">
      <span><small>${label} · ${date.format(new Date(row.release))}</small><strong>${title}</strong></span>
      <em>Ver escena</em></button>`;
  }
  async function home(s) {
    clearTimeout(homeTimer);
    if (!active(s) || doc.hidden || s.loading) return;
    s.loading = true;
    try {
      const data = s.mode === 'demo' ? demoListing(false) : await ctx.bridge.cinema(null, s.controller.signal);
      if (!active(s)) return;
      const rows = data.scenes.filter(known), key = JSON.stringify(rows);
      if (s.key === key) return;
      const [first, ...others] = rows;
      const opened = s.node.querySelector('details')?.open;
      s.node.innerHTML = !first ? '' : `${ticket(first)}${others.length ?
        `<details class="cine-archive" ${opened?'open':''}><summary>Más escenas de la casa</summary>${others.map(ticket).join('')}</details>` : ''}`;
      s.key = key;
    } catch (error) {
      if (!active(s) || error.cancelled) return;
      if (!s.key) s.node.innerHTML = '<button type="button" class="text-button" data-box-retry>Volver a consultar la cartelera</button>';
    } finally {
      s.loading = false;
      if (active(s) && !doc.hidden) homeTimer = setTimeout(() => home(s), 30000);
    }
  }

  function desk(s) {
    const node = s.node;
    node.innerHTML = `<details class="cine-desk admin-card">
      <summary>El cine de la casa <span>Preparar una sorpresa</span></summary>
      <p>Prepara una escena de tres actos para Patita. ${s.mode === 'demo' ? 'El ensayo solo se guarda en este navegador.' :
        'Aparecerá en Mi rincón a la hora indicada y quedará disponible para volver a verla. No se envía por Telegram.'}</p>
      <form class="admin-form" autocomplete="off">
        <label>Escena<select name="kind">${Object.entries(films).map(([id,[label]]) => `<option value="${id}">${label}</option>`).join('')}</select></label>
        <label>Estreno en horario de Madrid<input type="datetime-local" name="at" required></label>
        <label class="cine-now"><input type="checkbox" name="now"> Estrenar al confirmar</label>
        <label class="admin-field-wide">Dedicatoria final (opcional)<textarea name="note" rows="2" maxlength="300" placeholder="Para Patita…"></textarea></label>
        <div class="admin-field-wide cine-actions"><button type="button" class="button secondary" data-rehearse>Ver ensayo</button>
          <button type="submit" class="button">Preparar estreno</button></div>
      </form>
      <div class="cine-confirm" hidden></div>
      <p role="status"></p><div class="cine-actions"><h3>Cartelera y próximos estrenos</h3>
      <button type="button" class="text-button" data-refresh>Actualizar</button></div><div class="cine-list"></div>
      </details>`;
    const select = q => node.querySelector(q);
    const form = select('form'), fields = form.elements, confirm = select('.cine-confirm');
    const status = select('[role="status"]'), list = select('.cine-list');
    let busy = false, uncertain = false, rows = [];
    function reset() {
      fields.at.disabled = fields.now.checked;
      confirm.hidden = true;
      confirm.replaceChildren();
    }
    function ask(question, action) {
      confirm.innerHTML = `<p>${esc(question)}</p><div class="cine-actions"><button type="button" class="button">Confirmar</button>
        <button type="button" class="text-button">Cancelar</button></div>`;
      confirm.hidden = false;
      confirm.querySelector('.button').onclick = () => update(action);
      confirm.querySelector('.text-button').onclick = reset;
      confirm.querySelector('.text-button').focus();
    }
    function renderList() {
      list.innerHTML = rows.length ? rows.map(row => `<div class="cine-list-row">
        <span><strong>${films[row.kind][1]}</strong> · ${row.ready ? 'En cartel' : 'En espera'}<br>${date.format(new Date(row.release))}</span>
        <button type="button" class="text-button" data-play="${row.id}">Ver</button>
        <button type="button" class="text-button" data-remove="${row.id}">${row.ready ? 'Retirar' : 'Anular'}</button>
        </div>`).join('') : '<p>Aún no hay estrenos.</p>';
    }
    function controls() {
      for (const b of node.querySelectorAll('button')) {
        b.disabled = busy || (uncertain && !b.hasAttribute('data-refresh'));
      }
      for (const input of node.querySelectorAll('input,select,textarea')) {
        input.disabled = busy || (input === fields.at && fields.now.checked);
      }
    }
    async function update(action) {
      if (busy || (uncertain && action) || !active(s)) return;
      busy = true;
      reset();
      controls();
      status.textContent = action ? 'Guardando…' : 'Consultando el programa…';
      try {
        const result = s.mode === 'demo' ? demoListing(true, action) :
          action ? await ctx.bridge.adminCinemaAction(action) : await ctx.bridge.adminCinema(s.controller.signal);
        if (!active(s)) return;
        rows = result.scenes.filter(known);
        renderList();
        if (action?.action === 'schedule') form.reset();
        status.textContent = !action ? (uncertain ? 'Comprueba la cartelera antes de volver a guardar.' : '') :
          action.action === 'remove' ? 'Escena retirada.' : action.at ? 'Estreno programado.' : 'La escena ya está en cartel.';
        uncertain = false;
      } catch (error) {
        if (!active(s) || error.cancelled || ctx.adminAccessError?.(error)) return;
        uncertain ||= Boolean(action && error.uncertain);
        status.textContent = uncertain ? 'No se pudo confirmar el cambio. Actualiza la cartelera para comprobarlo.' : error.message;
      } finally {
        busy = false;
        controls();
      }
    }
    form.oninput = reset;
    const draft = () => ({ kind:fields.kind.value, note:fields.note.value.trim(), at:fields.now.checked ? '' : fields.at.value });
    select('[data-rehearse]').onclick = () => { if (active(s)) screen(draft(), true); };
    select('[data-refresh]').onclick = () => update();
    form.onsubmit = event => {
      event.preventDefault();
      if (!active(s) || busy || uncertain) return;
      const d = draft();
      const when = d.at ? 'el ' + d.at.split('T')[0].split('-').reverse().join('/') + ' a las ' + d.at.slice(11) + ' (Madrid)' : 'ahora';
      ask(`¿Estrenar «${films[d.kind][1]}» ${when}?`, { action:'schedule', id:ctx.bridge.requestId(), ...d });
    };
    list.onclick = event => {
      if (!active(s) || busy) return;
      const b = event.target.closest('button');
      if (!b) return;
      const row = rows.find(item => item.id === (b.dataset.play || b.dataset.remove));
      if (!row) return;
      if (b.dataset.play) screen(row, true);
      else ask(`¿Retirar «${films[row.kind][1]}» del ${date.format(new Date(row.release))}? Dejará de estar disponible también en los recuerdos.`,
        { action:'remove', id:row.id });
    };
    select('details').ontoggle = event => { if (event.target.open && !busy) update(); };
  }
  function destroy() {
    clearTimeout(homeTimer);
    replayRequest?.abort();
    projector?.close();
    scope?.controller.abort();
    if (scope) scope.node.replaceChildren();
    scope = null;
  }
  function mount() {
    if (!ctx) return;
    const admin = ctx.view() === 'control' && ctx.canUseControl();
    const node = admin ? doc.querySelector('[data-cinema-admin]') : ctx.view() === 'home' && doc.querySelector('[data-cinema-home]');
    if (node && scope?.node === node && scope.mode === ctx.mode()) return;
    destroy();
    if (!node || !['live','demo'].includes(ctx.mode())) return;
    const s = scope = { node, admin, mode:ctx.mode(), controller:new AbortController() };
    if (admin) desk(s);
    else {
      node.onclick = event => {
        if (!active(s)) return;
        const b = event.target.closest('button');
        if (b?.dataset.premiere) replay(b.dataset.premiere);
        if (b?.hasAttribute('data-box-retry')) home(s);
      };
      home(s);
    }
  }
  function resume() {
    if (scope && !scope.admin) home(scope);
  }
  function init(context) {
    ctx = context;
    doc.addEventListener('visibilitychange', resume);
    root.addEventListener('pageshow', resume);
    root.addEventListener('pagehide', () => { clearTimeout(homeTimer); projector?.close(); });
  }
  root.CastoriCinema = Object.freeze({ init, mount, destroy, replay });
})(window);
