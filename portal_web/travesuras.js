(function (root) {
  'use strict';
  const doc = root.document;
  const $ = selector => doc.querySelector(selector);
  let ctx, noseObserver, timer, tickTimer, ticks = 0, lastVisit = -Infinity, prank = 0;
  const free = () => ctx && doc.body.dataset.access === 'open' && !['control', 'chat', 'clinic', 'consultation'].includes(ctx.view());
  const motion = () => ctx.motion() && !root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const today = () => Number(new Intl.DateTimeFormat('es-ES', { day: 'numeric', timeZone: 'Europe/Madrid' }).format(ctx.date()));
  const paw = '<svg aria-hidden="true" viewBox="0 0 28 28"><ellipse cx="4.3" cy="12" rx="3" ry="4.5" transform="rotate(-24 4 12)"/><ellipse cx="10.6" cy="6.8" rx="3.1" ry="4.5"/><ellipse cx="18" cy="6.8" rx="3" ry="4.5"/><ellipse cx="24" cy="12" rx="3" ry="4.5" transform="rotate(24 24 12)"/><path d="M5 22q0-3 5-7 4-4 8 0t5 7q0 5-6 3a9 9 0 0 0-6 0q-6 2-6-3Z"/></svg>';
  const hoof = '<svg aria-hidden="true" viewBox="0 0 30 30"><path d="M13 3Q4 6 3 19q0 8 10 5Zm4 0q9 3 10 16 0 8-10 5Z"/></svg>';
  const cow = '<span class="ct-cow-face"><img alt="" src="assets/vaca-v2.png"></span>';
  const gift = '<span class="ct-gift"><i></i></span>';
  const prints = '<span class="ct-prints">' + (hoof + '<i>✦</i>').repeat(4) + '</span>';
  const button = (action, text) => `<button type="button" class="button" data-ct="${action}">${text}</button>`;

  function show(kicker, title, html) {
    ctx.showModal(`<article class="ct-page${motion() ? '' : ' ct-still'}"><div class="eyebrow">${ctx.icon('star')}${kicker}</div>
      <h2 tabindex="-1" id="modal-title">${title}</h2>${html}</article>`);
    $('#modal').scrollTop = 0;
    $('#modal-title')?.focus({ preventScroll: true });
  }

  function book() {
    show('Un cuento de Mimosuga', 'El bolsillo de los domingos', `
      <div class="ct-bookmark" aria-hidden="true">❦</div>
      <div class="story-text">A Brumilda se le escapó un domingo por un agujerito del delantal.

Lo sé porque cayó en mi jardín. Estaba yo recogiendo las pinzas de la ropa y, de pronto, entre dos macetas, oí a alguien untar mantequilla en una tostada.

Me agaché. Olía a pan. Y a sábanas al sol. Y se oía una radio muy bajita, de esas que se encienden en la cocina para que parezca que hay visita.

—¿Se te ha perdido esto? —le pregunté por encima de la tapia.

Brumilda asomó la cabeza y se palpó el delantal.

—¡El de las once y cuarto! Ay, menos mal. Era mi preferido.

Nos sentamos en el suelo, una a cada lado de la maceta, a esperar a que acabara de sonar la canción. Luego a que se enfriara la tostada. Luego, ya que estábamos, a que la sombra del limonero nos llegase a las patas.

Cuando por fin fuimos a levantarlo, aquel domingo se había hecho tan grande que ya no cabía en el bolsillo.

Brumilda deshizo con los dientes la última puntada de su delantal. Yo traje las tijeras. Cortamos un trocito para cada una y dejamos el resto en el jardín.

Por eso, Patita, si alguna vez pasas por mi casa un martes y me encuentras en el patio, en camisón, con el periódico del revés, mira debajo de la maceta azul.

Hay un rinconcito donde siguen siendo las once y cuarto.</div>
      <div class="story-signature">Te he guardado el lado del sol.</div>`);
    ctx.remember('book');
  }

  function clock() {
    show('Relojería de la Oficina', 'El cajón de las horas sueltas', `
      <div class="ct-drawer"><div class="ct-ticket"><small>OFICINA CASTORI ✦ BONO HORARIO</small>
        <strong>Cinco minutos más</strong>Para quedarte un poquito donde estés a gusto.
        <span>Sin fecha de caducidad.</span></div></div>
      <p>En el fondo, a lápiz, alguien ha escrito <em>«Si se acaban, vuelve a dar tres golpecitos».</em></p>`);
    ctx.remember('clock');
  }

  function tapClock() {
    clearTimeout(tickTimer);
    if (++ticks === 3) { ticks = 0; clock(); return; }
    ctx.toast(ticks === 1 ? 'Tic… el reloj pide dos golpecitos más.' : 'Tic, tic… ¡uno más!');
    tickTimer = setTimeout(() => { ticks = 0; }, 15000);
  }

  function forest() {
    show('En la pista de Donetito', 'La flor entre las páginas', `
      <div class="ct-flower" aria-hidden="true"><i></i><b>✿</b>${paw}</div>
      <p>Donetito olfatea el lomo de un libro. Lo empuja con el hocico y cae una flor prensada, envuelta en un papelito.</p>
      <blockquote class="ct-slip">Patita, esta mañana me ha traído tres flores. He puesto dos en un vaso. La tercera me la ha quitado de la mano y ha venido corriendo hasta aquí. Me parece que era para ti.<small>Mimosuga</small></blockquote>`);
    ctx.remember('forest');
  }

  function door() {
    show('Detrás de la estantería', 'El taller de Brumilda', `
      <p>Al otro lado de la puerta, una ovejita de lana gris azulada enhebra una aguja a la luz de una luciérnaga.</p>
      <p>—Me ha sobrado un trocito de domingo, Patita. Voy a coserte un bolsillo para guardarlo. ¿Qué hilo te gusta?</p>
      <div class="ct-choice">
        <button type="button" class="ct-rain" data-ct="rain"><i></i>Azul lluvia</button>
        <button type="button" class="ct-honey" data-ct="honey"><i></i>Oro miel</button>
        <button type="button" class="ct-briar" data-ct="briar"><i></i>Rosa zarza</button>
      </div>`);
    ctx.remember('door');
  }

  function stitch(thread) {
    const piece = {
      rain: 'Oyes llover sobre un tejado de lata. Y a alguien en zapatillas acercándose de puntillas para cerrar la ventana.',
      honey: 'Te llega una ráfaga de aire calentito. Huele a pan recién hecho y a la primera cucharadita de miel.',
      briar: 'Hay una mora madura y una servilleta con dos manchitas. Mimosuga ya ha probado las otras dos.'
    }[thread];
    show('El taller de Brumilda', 'Un domingo de bolsillo', `
      <div class="ct-pocket ct-${thread}" aria-hidden="true">❦</div>
      <p>Brumilda corta el hilo con los dientes. Metes la mano en el bolsillo.</p>
      <p>${piece}</p>
      ${button('book', 'Leer «El bolsillo de los domingos»')}`);
  }

  function star(sent = false) {
    show('Una estrella fugaz', sent ? 'Ya va de camino' : 'Pide un deseo', `
      <div aria-hidden="true" class="ct-sky${sent ? ' ct-released' : ''}"><i>✦</i></div>
      ${sent ? '<p>La estrella le ha hecho sitio entre dos de sus puntas. Un destello, otro más y… ya solo se ve su estela.</p>' + button('notebook', 'Ir al Cuaderno de ilusiones')
        : '<p>Piensa en algo que te haga ilusión. Puedes quedártelo para ti. Cuando lo tengas, deja que la estrella siga su camino.</p>' + button('release', 'Soltar la estrella')}`);
    if (sent) ctx.remember('star');
  }

  const antics = [
    ['El papel de regalo', `<div class="ct-report"><small>COMUNICADO DE LA OFICINA</small><p>Esta mañana ha desaparecido un rollo entero de papel de regalo. La Vaca fue vista en los alrededores.</p><strong>MENTIRA. ESTABA DURMIENDO. MUUU.</strong>${cow}</div>`],
    ['Una lectora de incógnito', `<div class="ct-stage ct-peek" aria-hidden="true">${cow}<span class="ct-cover">❦</span></div><p>—¿Cómo que por dónde ibas? Por la página en la que me he quedado yo. Anda, vuelve un poquito atrás.</p>`],
    ['El rastro de purpurina', `<div class="ct-stage ct-glitter" aria-hidden="true">${prints}</div><p>—Dos pezuñas a la izquierda, dos a la derecha… Esto tiene toda la pinta de haber sido una gallina.</p>`],
    ['Envío urgentísimo', `<div class="ct-stage ct-run" aria-hidden="true">${prints}<span class="ct-parcel">${cow}${gift}</span></div><p>—¡Paso, paso! ¿Quién ha hecho esta puerta tan estrechita mientras yo envolvía esto?</p>`],
    ['Un escondite impecable', `<div class="ct-stage ct-hide" aria-hidden="true">${cow}<span class="ct-menu">☰</span></div><p>—¿Una oreja? Eso es una pestaña del menú. Si la tocas hace muuu. Es completamente normal.</p>`]
  ];

  function prankShow() {
    const [title, body] = antics[prank];
    prank = (prank + 1) % antics.length;
    lastVisit = Date.now();
    show('Travesuras de la Vaca', title, body + button('cow', 'Otra travesura'));
    ctx.remember('cow');
  }

  // The portrait uses object-fit: cover and object-position: center 35%.
  // Keep the small independent button on the nose as the card changes shape.
  function mountNose() {
    const card = $('.character-card[data-chat="salchicher"]');
    const portrait = card?.querySelector('.portrait-wrap');
    if (!portrait) return;
    if (!card.closest('.ct-doctor')) {
      const wrapper = doc.createElement('div');
      wrapper.className = 'ct-doctor';
      card.before(wrapper);
      wrapper.appendChild(card);
      wrapper.insertAdjacentHTML('beforeend', '<button type="button" class="ct-nose" data-ct="nose" aria-label="Hacer cosquillas en la nariz de Salchicher" title="¿Cosquillas?">✧</button>');
    }
    const nose = $('.ct-nose');
    function position() {
      const w = portrait.clientWidth, h = portrait.clientHeight, edge = Math.max(w, h);
      nose.style.left = (portrait.offsetLeft + w / 2 + edge * .204) + 'px';
      nose.style.top = (portrait.offsetTop + Math.max(19, h * .35 - edge * .103)) + 'px';
    }
    position();
    noseObserver = new ResizeObserver(position);
    noseObserver.observe(portrait);
  }

  function sneeze() {
    const card = $('.ct-doctor');
    if (!card || $('#modal')?.open) {
      show('El doctor Salchicher', '¡A… achís!', '<div class="ct-doctor-mini"><img alt="Salchicher" src="assets/salchicher.png"></div><p>—Disculpa, Patita. Voy a tener que poner un cartelito que diga «Nariz en descanso».</p>');
    } else {
      card.classList.toggle('ct-sneeze', motion());
      setTimeout(() => card.classList.remove('ct-sneeze'), 900);
      ctx.toast('¡A… achís! Patita, ¡que tengo cosquillas!');
    }
    ctx.remember('nose');
  }

  function follow() {
    ctx.navigate('library');
    const trail = $('[data-ct="forest"]');
    trail?.focus({ preventScroll: true });
    trail?.scrollIntoView({ block: 'center', behavior: motion() ? 'smooth' : 'instant' });
  }

  const actions = { cow: prankShow, clock, nose: sneeze, forest, star, book, door };
  function open(id) { if (free() && Object.hasOwn(actions, id)) actions[id](); }
  function click(event) {
    if (!free()) return;
    const node = event.target.closest('button[data-ct]');
    if (!node || node.disabled) return;
    const id = node.dataset.ct;
    if (id === 'clock') tapClock();
    else if (id === 'follow') follow();
    else if (id === 'release') star(true);
    else if (['rain', 'honey', 'briar'].includes(id)) stitch(id);
    else if (id === 'notebook') { ctx.close(); ctx.navigate('wishes'); }
    else open(id);
  }

  function putTrail(library) {
    const anchor = library ? $('#main .page-title') : $('#our-friends');
    if (!anchor || $('.ct-trail')) return;
    const hasDoor = today() % 3 === 0;
    const books = `<div class="ct-shelf"><i></i><i></i>${hasDoor ? '<button type="button" data-ct="door" class="ct-door" aria-label="Llamar a la puerta diminuta" title="¿Hay alguien?"><span>✦</span></button>' : ''}
      <i></i><button type="button" data-ct="book" class="ct-book" aria-label="Abrir el librito de la repisa" title="El librito de la repisa">❦</button><i></i></div>`;
    anchor.insertAdjacentHTML('afterend', `<div class="ct-trail">${library ? books : ''}
      <button type="button" data-ct="${library ? 'forest' : 'follow'}" class="ct-paws"
        aria-label="${library ? 'Descubrir lo que ha encontrado Donetito' : 'Seguir las huellas de Donetito hasta la biblioteca'}"
        title="${library ? '¿Qué has encontrado, Donetito?' : '¿De quién son estas huellitas?'}">${paw.repeat(4)}</button></div>`);
  }

  // Visitors use only the margins of the current view, never interrupting the reader.
  function visit(place) {
    if (!free() || !motion() || doc.hidden || Date.now() - lastVisit < 240000) return;
    const readingStory = place === 'story';
    if (!readingStory && !['home', 'library'].includes(ctx.view())) return;
    if (readingStory ? !$('#modal[open] .story-text') : $('dialog[open], input:focus, textarea:focus')) return;
    let target, content = cow;
    if (readingStory) target = $('#modal');
    else if (place === 'menu') target = $('.sidebar-line');
    else {
      target = $('.ct-trail');
      content = place === 'dash' ? `<span class="ct-parcel">${cow}${gift}</span>` : prints;
    }
    if (!target) return;
    const rect = target.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > root.innerHeight || !rect.width) return;
    const visitor = doc.createElement('div');
    visitor.className = 'ct-visitor ct-visit-' + place;
    visitor.setAttribute('aria-hidden', 'true');
    visitor.innerHTML = content;
    target.appendChild(visitor);
    if (!visitor.clientWidth) { visitor.remove(); return; }
    lastVisit = Date.now();
    setTimeout(() => visitor.remove(), 4800);
  }

  function reading() {
    $('.ct-visit-story')?.remove();
    if ($('#modal[open] .story-text')) visit('story');
  }

  function spontaneous() {
    if (!free() || !['home', 'library'].includes(ctx.view())) return;
    const menu = root.matchMedia('(min-width:701px)').matches || $('.sidebar.open');
    const place = menu && Math.random() < .4 ? 'menu' : Math.random() < .5 ? 'dash' : 'footprints';
    visit(place);
    timer = setTimeout(spontaneous, 35000 + Math.random() * 40000);
  }

  function stop() {
    clearTimeout(timer);
    clearTimeout(tickTimer);
    ticks = 0;
    noseObserver?.disconnect();
    doc.querySelectorAll('.ct-visitor').forEach(el => el.remove());
  }

  function syncMotion() {
    clearTimeout(timer);
    const paused = !motion();
    $('.ct-trail')?.classList.toggle('ct-still', paused);
    $('.ct-page')?.classList.toggle('ct-still', paused);
    if (paused) doc.querySelectorAll('.ct-visitor').forEach(el => el.remove());
    else if (free() && ['home', 'library'].includes(ctx.view())) {
      timer = setTimeout(spontaneous, 12000 + Math.random() * 18000);
    }
  }

  function mount() {
    stop();
    if (!free() || !['home', 'library'].includes(ctx.view())) return;
    if (ctx.view() === 'home') mountNose();
    putTrail(ctx.view() === 'library');
    syncMotion();
  }

  function init(context) {
    if (ctx) return;
    ctx = context;
    doc.addEventListener('click', click);
    $('#mobile-menu')?.addEventListener('click', () => root.requestAnimationFrame(() => {
      if ($('.sidebar.open')) visit('menu');
    }));
    $('#modal')?.addEventListener('close', () => $('.ct-visit-story')?.remove());
  }
  root.CastoriTricks = { init, mount, open, reading, stop, syncMotion };
})(window);
