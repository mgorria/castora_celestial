(function (root) {
  'use strict';
  const doc = root.document;
  const madrid = new Intl.DateTimeFormat('sv-SE', { timeZone:'Europe/Madrid', month:'2-digit', day:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit', hourCycle:'h23' });
  const periods = {
    manana: ['Buenos días,', 'Mimosuga ha puesto una taza más. Donetito sigue contando las tostadas.', 'Desayuno en la casa del árbol', 'casa-manana.webp',76.2,21],
    tarde: ['Buenas tardes,', 'Castori ordena el correo. Bajo la mesa, Donetito vigila los sellos con los ojos cerrados.', 'La hora del correo', 'casa-tarde.webp',74.8,26],
    noche: ['Buenas noches,', 'Hay un sitio junto al fuego y un cuento que Mimosuga te ha reservado.', 'A la luz de la chimenea', 'casa-celestial-v2.png',75.4,31],
    madrugada: ['¿Sigues despierta,', 'Todos duermen. Bueno, casi todos. ¿De quién serán esas pezuñas?', 'Silencio en la oficina', 'casa-madrugada.webp',77,30]
  };
  function timeFor(date) {
    const [day,hm] = madrid.format(date).split(' ');
    const h = Number(hm.slice(0,2));
    const key = h < 6 ? 'madrugada' : h < 13 ? 'manana' : h < 20 ? 'tarde' : 'noche';
    const seed = Math.floor(Date.parse(day) / 86400000);
    const weather = ['claro','lluvia','claro','brisa','tormenta','claro','brisa','lluvia','claro'][seed%9];
    return { day, hm, key, weather: weather==='brisa' && [12,1,2].includes(+day.slice(5,7)) ? 'nieve' : weather };
  }
  const places = [
    ['mimosuga','Mimosuga','Casita de Mimosuga',20,25,'La puerta está entornada. Huele a canela y se oye pasar una página.','Sentarme con Mimosuga'],
    ['corte','La Corte','Corte Celestial',50,23,'Se ruega sacudir la purpurina antes de declarar. La sesión está a punto de empezar.','Entrar en la Corte'],
    ['vaca','El establo','Establo de las Ilusiones',86,25,'Un cascabel, una libreta y cero explicaciones. Aquí se apuntan los deseos.','Abrir el establo'],
    ['salchicher','Consultorio','Consultorio de Salchicher',15,53,'El doctor se ha puesto las gafas de escuchar. Pasa cuando quieras.','Ir al consultorio'],
    ['castori','La oficina','Oficina Castori',49,62,'El buzón rojo está recién pintado. Castori te hace señas desde su escritorio.','Visitar a Castori'],
    ['forest','El bosque','Bosque de los Secretos',85,52,'Dos huellitas se pierden entre las setas azules. Una se ha parado a oler algo.','Seguir el rastro'],
    ['kitchen','La cocina','Cocina de Dulcimiel',17,87,'Hay una receta doblada bajo el tarro de la miel. Alguien ha dejado una cuchara para ti.','Ver el recetario'],
    ['cafe','El café','Café de las Miguitas',84,86,'La Señora Migaja te guarda la mesa del río. En la de al lado ya hay tertulia.','Pedir la merienda']
  ];
  let ctx, timer, observer, choice, enlarged = false;
  const date = () => new Date(root.CastoriChristmas?.now?.() ?? Date.now());
  const pref = () => root.CastoriChristmas?.preferences?.() || {};
  function motion() {
    return !doc.hidden && !pref().motionPaused && !pref().reducedMotion && !root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }
  const glyph = {
    map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3z M9 2v17 M15 5v17',
    paper:'M5 6H2v13a2 2 0 0 0 4 0V3h16v16a2 2 0 0 1-2 2H4 M10 7h8 M10 11h3v5h-3z M16 11h2 M16 16h2',
    talk:'M3 4h14v11H9l-5 4v-4H2V4z M17 8h5v11h-2v3l-5-3h-4 M6 9h.4 M9.5 9h.4 M13 9h.4',
    night:'M18 15a9 9 0 0 1-10-12 9.5 9.5 0 1 0 12 12z M17 2v8 M13 6h8 M11 10v3 M9.5 11.5h3',
    pause:'M8 5v14 M16 5v14',
    play:'M6 4l13 8-13 8z'
  };
  const art = key => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${glyph[key]}"/></svg>`;
  function entrance() {
    return `<section class="cc-entrance" aria-label="Explorar la Castora Celestial">
      ${[['map','El mapa','Ocho lugares'],['paper','El Castori Ilustrado','El periódico'],['talk','La tertulia','¿Qué se cuentan?'],['night','Buenas noches','Un cuento al oído']].map(([id,title,copy])=>`<button data-casa="${id}"><span>${art(id)}</span><strong>${title}</strong><small>${copy}</small></button>`).join('')}
    </section>`;
  }
  function postcard(trip) {
    const delivered=trip.phase==='delivered';
    const scene=({forgot:'radar-infinito',outbound:'vaca-arrival-departure',search:'radar-boton',
      homebound:'vaca-arrival-highway',near:'vaca-arrival-arrival',delivered:'vaca-arrival-arrival'})[trip.phase] || 'radar-infinito';
    const stamp=new Date(trip.day+'T12:00:00Z').toLocaleDateString('es-ES',{day:'numeric', month:'short',timeZone:'Europe/Madrid'});
    return `<section class="ul-postcard" aria-labelledby="ul-title">
      <div class="ul-photo" aria-hidden="true">
        <img class="ul-scene" src="assets/${scene}.webp" fetchpriority="high" alt="">
        <span class="ul-stamp"><i>✦</i><b>${ctx.esc(stamp)}</b>Castora</span>
        <img class="ul-duck" src="assets/anunciador-gorro.webp" alt="">
        <span class="ul-tag">Para Patita</span>
      </div>
      <div class="ul-letter">
        <div class="ul-mark"><svg viewBox="0 0 32 23" aria-hidden="true"><rect x="1" y="2" width="30" height="19" rx="2"/><path d="M2 3l14 11L30 3M2 20l10-9m18 9-10-9"/></svg>El último lazo</div>
        <h1 id="ul-title">${ctx.esc(trip.title)}</h1>
        <p>${ctx.esc(trip.line)}</p>
        <div class="ul-sign">La Vaca Mágica <span aria-hidden="true">♡</span></div>
        <div class="ul-links">
          ${delivered?'<button type="button" class="ul-play" data-vaca-chat>Hablar con la Vaca</button>':
            `<button type="button" class="ul-play" data-ul-film>${art('play')} Ver el despiste</button>`}
          <button type="button" class="ul-radar" data-ul-radar>Abrir radar <span aria-hidden="true">↗</span></button>
        </div>
      </div>
    </section>`;
  }
  function hero() {
    const trip = ctx?.mode()==='live' && root.CastoriRegreso;
    if (root.CastoriAnomalia && ctx.mode()==='live' && root.CastoriTormenta)
      return root.CastoriTormenta.poster()+entrance();
    const house = `<section class="hero cc-home" aria-labelledby="welcome-title">
      <div class="cc-view"><div class="cc-scene">
        <img class="hero-art" alt="" fetchpriority="high">
        <div class="cc-weather" aria-hidden="true">${Array.from({length:26},(_,i)=>`<i style="--dx:${(i*41)%100}%;--lag:-${(i*73)%120/10}s"></i>`).join('')}</div>
        <span class="cc-fire" aria-hidden="true"></span><span class="cc-tea" aria-hidden="true"></span>
        <span class="cc-curtain" aria-hidden="true"></span>
        <button data-ct="follow" class="cc-pup" title="Sigue a Donetito" aria-label="Seguir a Donetito"><span aria-hidden="true">z</span></button>
        <button data-casa="paper" class="cc-mail" title="El correo de Castori" aria-label="Leer el periódico de Castori"></button>
        ${Array.from({length:10},(_,i)=>`<i class="cc-glow" aria-hidden="true" style="left:${41+(i*19)%58}%;top:${25+(i*43)%50}%;animation-delay:-${i*1.1}s"></i>`).join('')}
        <button data-ct="clock" class="cc-clock" title="El reloj de Castori" aria-label="Tocar el reloj de Castori"></button>
        <button data-ct="star" class="cc-star" title="Una estrella fugaz" aria-label="Atrapar una estrella fugaz">✦</button>
        <button data-ct="cow" class="cc-cow" title="¿Qué trama la Vaca?" aria-label="¿Qué trama la Vaca?"></button>
      </div></div>
      <div class="hero-content"><div class="eyebrow"></div>
        <h1 id="welcome-title"></h1><p></p>
        <div class="hero-buttons">${root.CastoriVisitaHoy ? '<button class="button" data-vaca-chat>Leer su carta</button>' : '<button class="button" data-chat="mimosuga">¿Charlamos un ratito?</button>'}<button class="text-button" id="discover-friends">Ver a mis amigos</button></div>
      </div>
      <button class="hero-caption" data-casa="window" aria-label="Ver la casa a otras horas"></button>
    </section>`;
    return trip ? postcard(trip)+entrance()+
      `<details class="ul-house"><summary>Asomarme a la casa del árbol</summary>${house}</details>` : house+entrance();
  }
  function paint() {
    clearTimeout(timer);
    const el = doc.querySelector('.cc-home');
    if (!el || doc.hidden) return;
    const time = timeFor(date()), season = root.CastoriChristmas?.isActive(), arrived = !choice && (root.CastoriVisitaHoy || doc.body.classList.contains('vaca-visit-day'));
    const key = choice || time.key;
    const [hello,copy,alt,source,x,y]=periods[key];
    const christmas = key==='noche' && season, img=el.querySelector('img');
    const src = 'assets/'+(arrived ? 'vaca-arrival-arrival.webp' : christmas ? 'casa-celestial-navidad.png' : source);
    if(img.getAttribute('src')!==src) img.src=src;
    img.alt=arrived?'La Vaca celebra su visita a Casa Tosico.':`${alt}. ${copy}`;
    el.dataset.hour=key; el.dataset.weather=time.weather;
    el.style.setProperty('--clock-x', (christmas?74:x)+'%');
    el.style.setProperty('--clock-y', (christmas?27:y)+'%');
    el.querySelector('.eyebrow').textContent=`✧  CASA TOSICO  ·  ${choice ? alt.toUpperCase() : time.hm}${season?'  ·  NAVIDAD':''}`;
    el.querySelector('h1').innerHTML=arrived?'¡La Vaca ha venido,<br><em>Patita!</em>':`${hello}<br><em>Patita${key==='madrugada'?'?':'.'}</em>`;
    el.querySelector('p').textContent=arrived ? (root.CastoriVisitaHoy
      ? 'Mientras paseabas al perro, cuatro pezuñas entraron de puntillas. Los patitos ya descansan.'
      : 'Hay purpurina hasta en el tejado. «¿Sigilo? Muuu… ese no era mi departamento.»') : copy;
    el.querySelector('.hero-caption').textContent=choice?'✧ Volver a la hora real':'✧ Ver otras horas';
    if (!choice) timer=setTimeout(paint,61000-date().getSeconds()*1000);
  }
  function chooseHour() {
    if (choice) { choice=null; paint(); return; }
    ctx.showModal(`<div class="eyebrow">EL RELOJ DE LA OFICINA</div><h2 id="modal-title">Un día en casa</h2><p>Asómate a otra hora. El reloj de los sobres y las visitas seguirá a su aire.</p><div class="cc-hours">${Object.keys(periods).map(key=>`<button data-hour="${key}"><img alt="" src="assets/${key==='noche' && root.CastoriChristmas.isActive()?'casa-celestial-navidad.png':periods[key][3]}">${periods[key][2]}</button>`).join('')}</div>`);
  }
  function map() {
    return `<section class="cc-atlas"><div class="cc-head"><div><div class="eyebrow">LOS CAMINOS DEL BOSQUE</div><h1>La Castora Celestial</h1></div><button class="button secondary" data-map-zoom aria-pressed="false">Ampliar mapa</button></div>
    <div class="cc-map-wrap" tabindex="0" role="region" aria-label="Mapa del bosque. Desplázate para explorar."><div class="cc-map">
    <img alt="Ocho casas entre árboles y puentes al atardecer" src="assets/mapa.webp" width="1536" height="1024">
    ${places.map(([id,label,name,x,y])=>`<button data-place="${id}" style="left:${x}%;top:${y}%" aria-label="${name}"><i></i>${label}</button>`).join('')}
    <span class="cc-walker" aria-hidden="true"></span><span class="cc-walker cc-walker2" aria-hidden="true"></span>
    </div></div><p class="cc-guide">Toca un lugar o elige su nombre para entrar.</p><div class="cc-index">${places.map(([id,,name])=>`<button data-place="${id}">${name}</button>`).join('')}</div></section>`;
  }
  function visit(id) {
    const place = places.find(p=>p[0]===id); if(!place)return;
    const [,label,name,x,y,text,cta]=place;
    const next = ['forest','kitchen','cafe'].includes(id)?`data-casa="${id}"`:id==='vaca'?'data-view="vaca"':`data-chat="${id}"`;
    const extra = {mimosuga:['library','Ir a la biblioteca'], castori:['memories','Ver la manta de Brumilda'],vaca:['carta','Hablar con la Vaca'],cafe:['talk','Escuchar la tertulia']}[id];
    ctx.showModal(`<div class="cc-place"><div class="cc-land" style="background-position:${x}% ${Math.max(0,y-9)}%"></div><div class="eyebrow">LA CASTORA CELESTIAL</div><h2 id="modal-title">${name}</h2><p>${text}</p>
      <button class="button" ${next}>${cta}</button>${extra?`<button class="text-button" ${extra[0]==='talk'?'data-casa="talk"':extra[0]==='carta'?'data-chat="vaca"':`data-view="${extra[0]}"`}>${extra[1]}</button>`:''}</div>`);
  }
  function kitchen(n=0) {
    const recipes = [
      ['Leche de nube','Mezcla un vaso de leche fría con medio plátano y una cucharadita de cacao. Bate hasta que suba una nube de espuma.','La canela se echa desde muy alto. El Oso ya se ocupa de barrer.'],
      ['Tostadas de domingo','Tuesta dos rebanadas de pan. Unta queso fresco y coloca encima rodajitas de pera, un hilo de miel y una pizca de canela.','Si es martes, se cierra la cortina y aquí no se ha enterado nadie.'],
      ['Copa de las cinco','En un vaso, alterna yogur natural, fresas troceadas y galletas desmigadas. Termina con un poquito de ralladura de naranja.','La cucharita pequeña es para que dure más. Yo uso dos.']
    ];
    const [title,body,note]=recipes[n];
    ctx.showModal(`<article class="cc-recipe"><img alt="" src="assets/dulcimiel.png"><div class="eyebrow">LA COCINA DE DULCIMIEL</div><h2 id="modal-title">${title}</h2><p>${body}</p><blockquote>«${note}»</blockquote><button class="button" data-recipe="${(n+1)%recipes.length}">Pasar página</button>${root.CastoriQuilt.button('kitchen')}</article>`);
  }
  function cafe(order) {
    const reply = {cake:'Pone un bizcocho en tu plato y otro en la servilleta. «Este es para el camino. Al camino le gustan mucho».',hug:'La Señora Migaja deja la bandeja y te da un abrazo largo, de los que hacen que se enfríe el té. «Ahora lo calentamos».',both:'Tacha «elegir» en la carta y escribe «las dos cosas». «Llevaba años esperando a que alguien corrigiera ese fallo».',night:'Te deja una taza caliente, apaga el cartel del café y te señala la luna con la cucharilla. «La última mesa siempre es para ella». '};
    const h=timeFor(date()).key;
    ctx.showModal(`<article class="cc-place"><div class="cc-land" style="background-position:96% 87%"></div><div class="eyebrow">UNA MESA JUNTO AL RÍO</div><h2 id="modal-title">Café de las Miguitas</h2><p>${reply[order]||'«Hoy tenemos bizcocho o abrazo», dice la Señora Migaja, con el lápiz listo para apuntarlo.'}</p>${order?`<button class="button" data-casa="talk">Unirme a la tertulia</button>${root.CastoriQuilt.button('cafe')}`:`<button class="button" data-order="cake">Bizcocho</button><button class="button secondary" data-order="hug">Abrazo</button><button class="text-button" data-order="both">¿Y si quiero los dos?</button>${['noche','madrugada'].includes(h)?'<button class="text-button" data-order="night">La última mesa</button>':''}`}</article>`);
  }
  function open(id) {
    if (id==='map') ctx.navigate('map');
    else if (['paper','talk','night'].includes(id)) root.CastoriVelada.open(id);
    else if (id==='kitchen') kitchen();
    else if (id==='cafe') cafe();
    else if (id==='window') chooseHour();
    else root.CastoriTricks?.open(id);
  }
  function syncMotion() {
    doc.body.classList.toggle('cc-still',!motion());
    root.CastoriTricks?.syncMotion?.();
  }
  function click(event) {
    const b=event.target.closest('button');
    if(!b || b.disabled || doc.body.dataset.access!=='open')return;
    if ((b.hasAttribute('data-ul-film') || b.hasAttribute('data-ul-radar')) && ctx.mode()==='live' && root.CastoriRegreso) {
      if(root.location.hash!=='#radar')root.history.pushState(null,'','#radar');
      root.CastoriTormenta.openRadar();
      if (b.hasAttribute('data-ul-film')) root.CastoriRadarChaos.play();
      return;
    }
    if (b.hasAttribute('data-christmas-motion')) setTimeout(syncMotion);
    const {casa,place,hour,recipe,order}=b.dataset;
    if(casa)open(casa);
    else if(hour&&Object.hasOwn(periods,hour)){choice=hour;paint();ctx.close();}
    else if(place)visit(place);
    else if(order)cafe(order);
    else if(recipe!=null)kitchen(+recipe);
    else if (b.hasAttribute('data-map-zoom')) {
      const area=doc.querySelector('.cc-map-wrap');
      enlarged = !enlarged;
      b.setAttribute('aria-pressed',String(enlarged));
      b.textContent=enlarged?'Ver mapa entero':'Ampliar mapa';
      area.classList.toggle('cc-zoom',enlarged);
      area.scrollLeft=(area.scrollWidth-area.clientWidth)/2;
      area.scrollTop=(area.scrollHeight-area.clientHeight)/2;
    }
  }
  function init(context) {
    ctx={...context,date,open,motion};
    root.CastoriSound?.init(ctx);
    root.CastoriQuilt.init(ctx);
    root.CastoriVelada?.init(ctx);root.CastoriTricks?.init(ctx);
    root.CastoriRadarChaos?.init(ctx);
    root.CastoriTormenta?.init(ctx);
    root.CastoriCinema?.init({...ctx,remember:id=>ctx.remember('cinema-'+id)});
    doc.addEventListener('click',click);
    root.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change',syncMotion);
    doc.addEventListener('visibilitychange',()=>{syncMotion();paint();});
    doc.addEventListener('castori:seasonchange',paint);
    root.addEventListener('pageshow',paint);
    root.addEventListener('pagehide',()=>clearTimeout(timer));
  }
  function mount() {
    observer?.disconnect(); choice=null;enlarged=false;
    syncMotion();paint();
    const scene=doc.querySelector('.cc-home,.cc-map');
    if(scene && root.IntersectionObserver) {
      observer=new root.IntersectionObserver(entries=>scene.classList.toggle('cc-away',!entries[0].isIntersecting));
      observer.observe(scene);
    }
    root.CastoriQuilt.mount();
    root.CastoriTricks?.mount();
    root.CastoriRadarChaos?.mount();
    root.CastoriTormenta?.mount();
    root.CastoriCinema?.mount();
  }
  function clear() {
    observer?.disconnect(); clearTimeout(timer);
    root.CastoriRadarChaos?.clear();
    root.CastoriTormenta?.clear();
    root.CastoriQuilt.clear();root.CastoriTricks?.stop?.();root.CastoriVelada?.stop();root.CastoriCinema?.destroy();
    root.CastoriSound?.stop();
  }
  root.CastoriCasa={init,hero,map,mount,clear,timeFor,places,open,notes:()=>root.CastoriSound?.enabled() ?? false};
})(typeof window === 'undefined' ? globalThis : window);
