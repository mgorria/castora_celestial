(function (root) {
  'use strict';

  const stations = [
    { id: 'market', name: 'Mercadillo', short: 'Tiendas', angle: 36, action: 'browse', prop: 'bag', call: '¿BOLSAS?',
      title: 'Una parada muuu sospechosa', activity: 'Posibles bolsas escondidas bajo la capa.', heading: 'Dice que solo ha entrado a mirar.', quote: '«Eso no es una bolsa. Es una nube con asas.»', log: 'Mercadillo: la capa parece tener más bultos.' },
    { id: 'fuel', name: 'Gasolinera astral', short: 'Brillo', angle: 110, action: 'refuel', prop: 'glitter', call: '¡BRILLO!',
      title: 'Repostando purpurina', activity: 'El depósito brilla. Las pezuñas, todavía más.', heading: 'Pide gasolina de estrellas sin mirar el precio.', quote: '«¡Lleno, por favor! Y un chorrito en los cuernos.»', log: 'Gasolinera: fuga de purpurina junto al surtidor.' },
    { id: 'cookies', name: 'Merienda clandestina', short: 'Galletas', angle: 180, action: 'nibble', prop: 'cookie', call: 'ÑAM… MUU',
      title: 'La pausa de las migas', activity: 'Bajada inexplicable del nivel de galletas.', heading: 'La investigación requiere otra degustación.', quote: '«No estoy comiendo. Estoy haciendo inventario.»', log: 'Merienda: aparecen migas en el hocico.' },
    { id: 'post', name: 'Correo astral', short: 'Correo', angle: 250, action: 'post', prop: 'letter', call: 'SHHH…',
      title: 'Un sobre que no hemos visto', activity: 'Sello torcido. Destinatario ilegible. Muuu raro.', heading: 'Casa Tosico sigue entre sus planes secretos.', quote: '«¿Una carta? No. Un rectángulo con secretos.»', log: 'Correo: una pezuña tapa el nombre del sobre.' },
    { id: 'lookout', name: 'Mirador de balcones', short: 'Mirador', angle: 324, action: 'look', prop: 'binoculars', call: '¡AJÁ!',
      title: 'Vigilancia de vaca curiosa', activity: 'Prismáticos al revés. Disimulo mejorable.', heading: 'Busca Casa Tosico entre las nubes del mapa.', quote: '«Muuu… todo está lejísimos. Ah. Eran al revés.»', log: 'Mirador: gira los prismáticos y se hace la distraída.' }
  ];
  const phases = [{ duration: 44000, action: 'travel', stop: 'orbit', title: 'Una estela de pezuñas', activity: 'Demasiado MUUU para ir de incógnito.', heading: 'Casa Tosico… con cinco desvíos tentadores.', quote: '«Estoy dando una vuelta. Una muuuuy normal.»', call: '¡MUUU!', log: 'Señal localizada: la Vaca ha vuelto a escaparse.' }];
  for (const station of stations) {
    phases.push({ duration: 32000, action: 'travel', stop: station.id, call: '¡AQUÍ!' });
    phases.push({ duration: 48000, ...station, stop: station.id });
  }
  phases.push({ duration: 36000, action: 'travel', stop: 'orbit', call: '¡MUUU!' });
  let cycleDuration = 0;
  for (const phase of phases) { phase.start = cycleDuration; cycleDuration += phase.duration; }
  let mounted = null;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const safeChance = value => Math.max(0, Math.min(100, Number(value) || 0));
  // The trip is over. Keep the same reading for each Madrid date across
  // reloads, the seven-day outlook and the live panel, even during startup.
  const visitDay = '2026-12-19';
  const quietWeek = [1, 2, 1, 3, 2, 4, 2];
  // Only the current leg comes from the captain. A sweep can change the
  // position of the echo, never the leg, the signal or the delivery status.
  const legs = {
    forgot: { call:'¡AY!', position:'Sobre Casa Tosico', cargo:'Un lazo sin paquete', title:'El recuento de las pezuñas', quote:'«Una, dos, tres, cuatro… ¡Castori! Me he contado las patas en vez de los regalos.»' },
    outbound: { call:'¡VIRA!', position:'A babor de la ruta', cargo:'Una etiqueta con tu nombre', title:'Media vuelta en el aire', quote:'«He dejado una miga en cada nube para saber volver. Como venga Donetito, me pierdo.»' },
    search: { call:'¡MUU?', position:'Junto a la Castora', cargo:'Un ovillo de cinta roja', title:'Registro del camarote', quote:'«Debajo de la cama hay dos calcetines, un patito y… ¿qué haces tú aquí, patito?»' },
    homebound: { call:'¡LO TENGO!', position:'A estribor de la ruta', cargo:'Un paquete bien atado', title:'Un nudo por cada pezuña', quote:'«Me lo he atado a la cola. Si me olvido el paquete, me tengo que olvidar yo también.»' },
    near: { call:'¡SHHH!', position:'Sobre los tejados', cargo:'Un paquete y cuatro nudos', title:'Silencio en cubierta', quote:'«Los patitos se han quitado las botas para no hacer ruido. ¡Se oyen todas las patitas!»' },
    delivered: { call:'♥', position:'Casa Tosico', cargo:'El saco vacío', title:'Una última comprobación', quote:'«He sacudido el saco del revés, Patita. Solo ha caído una miga y esa era mía.»' }
  };
  function voyage() {
    const data = root.CastoriRegreso;
    if (root.document?.body?.dataset.mode === 'demo' || !data || !Object.hasOwn(legs, data.phase)) return null;
    return data;
  }
  // The server owns the Madrid date. A visitor's clock (or a demo) cannot
  // bring the anomaly back after the alert ends.
  function anomalyDay() {
    const day = root.CastoriAnomalia?.day;
    if (voyage() || root.document?.body?.dataset.mode === 'demo') return null;
    return day === '2026-12-23' || day === '2026-12-24' ? day : null;
  }
  function surge(day) {
    const today = anomalyDay();
    return !!today && (today === day || day === '2026-12-24');
  }
  function quietChance(day) {
    if (voyage() || surge(day)) return null;
    if (!day || (day < visitDay && root.CastoriVisitaReal !== true)) return null;
    const offset = (Date.parse(day + 'T00:00:00Z') - Date.parse(visitDay + 'T00:00:00Z')) / 86400000;
    return quietWeek[Math.max(0, offset) % quietWeek.length] ?? null;
  }
  const homeward = {
    orbit: { title: 'De vuelta en cubierta', activity: 'Los cascabeles duermen en un bolsillo.', heading: 'A descansar bajo las estrellas.', quote: '«Patita, me he traído una luz de tu casa en los ojos.»', log: 'Casa Tosico confirma la visita de la Vaca.' },
    post: { title: 'Una postal de recuerdo', activity: 'Dibuja un tejado y una estela de estrellas.', heading: 'Al álbum de la Castora Celestial.', quote: '«Aquí va una pezuña. Es mi firma.»', log: 'Una postal de Casa Tosico sale del puerto.' },
    lookout: { title: 'Una ventana conocida', activity: 'Guarda los prismáticos en su funda.', heading: 'Al banco del mirador.', quote: '«Esa lucecita me la sé de memoria, Patita.»', log: 'La Vaca manda un beso desde el mirador.' }
  };
  const dive = [
    { title: '¡La Vaca cae en picado!', activity: 'Los patitos han vuelto a sus puestos.', heading: 'Directa a la luz de Casa Tosico.', quote: '«Patita, ¿me ves? ¡Soy la estrella que lleva cuernos!»', log: 'Una pezuña acaba de romper la escala del radar.' },
    { title: '¡Patos a estribor!', activity: 'Ocho picos discuten cuál es el freno.', heading: 'De morros hacia el tejado.', quote: '«Les pedí que me echaran un ala. ¡Se han tirado todos!»', log: 'La formación de patitos adelanta al cencerro.' },
    { title: 'La capa hace de paracaídas', activity: 'Un patito de gorro rojo tira del cordón.', heading: 'La torre de Castori queda arriba.', quote: '«¿Quién ha cosido un bolsillo justo donde va el viento?»', log: 'Se abre la capa. Salen confeti y un pato de repuesto.' },
    { title: 'Una curva de oreja a oreja', activity: 'La Vaca gira y los patitos derrapan.', heading: 'Por debajo de una nube de canela.', quote: '«¡Agárrate al gorro, que viene mi curva favorita!»', log: 'La estela de la Vaca dibuja una sonrisa.' },
    { title: 'Aquí la torre de control', activity: 'Castori intenta contar las pezuñas.', heading: 'Cada vez se oye más cerca.', quote: '«Pezuñas, cuatro. Patos… Castori, trae otro ábaco.»', log: 'Un patito acaba de aterrizar en el micrófono.' },
    { title: '¡Se ha escapado el cascabel!', activity: 'Tres patos lo persiguen en picado.', heading: 'Justo detrás de un tolón.', quote: '«No hagáis ruido, que igual Patita no se ha enterado.»', log: 'El cascabel cruza el mapa tres veces.' },
    { title: 'El mapa se ha dado la vuelta', activity: 'Los patitos reman en el aire.', heading: 'Hacia la ventana que más brilla.', quote: '«Si pongo Casa Tosico arriba parece que estoy subiendo.»', log: 'El norte ha aparecido debajo del asiento de la Vaca.' },
    { title: 'Un cuac en cada frecuencia', activity: 'La megafonía habla en idioma pato.', heading: 'A toda pezuña entre las luces.', quote: '«¡CUAC! Perdón, Patita. Es que se pega muuuucho.»', log: 'Todos los canales reciben el mismo mugido.' }
  ];
  const flock = [
    [349,208,'gorro'], [11,208,'duende'], [71,184,'castori'], [143,190,'corte'],
    [217,190,'salchicher'], [289,184,'mimosuga'], [99,99,'vaca'], [261,99,'dulcimiel']
  ];
  function duckContacts() {
    return flock.map(([angle,radius,duck],index)=>{
      const {x,y}=polar(angle,radius);
      return `<span class="vr-duck" style="left:${(x/6).toFixed(2)}%;top:${(y/6).toFixed(2)}%;--bank:${index%2?17:-17}deg">
        <img alt="" src="assets/anunciador-${duck}.webp" width="80" height="80"></span>`;
    }).join('');
  }
  const orbitName = chance => chance < 30 ? 'Órbita exterior' : chance < 50 ? 'Desvío astral' : chance < 70 ? 'Rumbo a Tosico' : 'Órbita de aproximación';
  const routeIcon = chance => `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><ellipse cx="20" cy="21" rx="16" ry="10" stroke="currentColor" opacity=".35"/><ellipse cx="20" cy="21" rx="10" ry="6" stroke="currentColor" stroke-dasharray="2 3"/><path d="m16 21 4-4 4 4v6h-8Z" stroke="currentColor" stroke-linejoin="round"/><circle cx="${chance < 50 ? '5' : '29'}" cy="${chance < 50 ? '17' : '18'}" r="3" fill="currentColor"/></svg>`;

  function dial() {
    // All layers use the same 600-unit square and clockwise bearings from north.
    const ticks = Array.from({length:180},(_,i)=>{
      const major=i%15===0, longer=i%5===0;
      const length=major ? 16 : longer ? 10 : 4;
      const opacity=major ? 1 : longer ? .85 : .57;
      return `<path transform="rotate(${2*i} 300 300)" d="M300 54v${length}" stroke-width="${major?2.4:1.2}" opacity="${opacity}"/>`;
    }).join('');
    const compass=Array.from({length:12},(_,i)=>{
      const label=['N','E','S','O'][i/3];
      const p=polar(i*30,264);
      const tilt=label ? 0 : (i*30+90)%180-90;
      return `<text class="${label?'vr-cardinal':'vr-deg'}" transform="translate(${p.x} ${p.y}) rotate(${tilt})" dy=".35em">${label || (i*30)+'°'}</text>`;
    }).join('');
    const bolts=Array.from({length:8},(_,i)=>`<g transform="rotate(${i*45+22.5} 300 300)"><circle cx="300" cy="12" r="4.3" fill="#795034" stroke="#ffe8b2"/><path d="m297 13 6-2" stroke="#352525" stroke-width="2"/></g>`).join('');
    const shoals = [[-18,214,21],[70,194,12],[137,227,29],[204,182,14],[278,218,25]];
    const flecks=shoals.map(([a,r,n])=>Array.from({length:n},(_,i)=>{
      const p=polar(a+Math.sin(i*17.4)*n*.39,r-6+Math.cos(i*13.4)*7+Math.sin(i*17)*8);
      return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${1+i%3*.65}" opacity="${.28+i%5*.1}"/>`;
    }).join('')).join('');
    return `<svg class="vr-scale" viewBox="0 0 600 600" aria-hidden="true">
      <g fill="none" stroke="#83ffce">
        <g opacity=".34" stroke-width="1.2"><path d="M54 300H546M300 54V546"/>
          <path stroke-dasharray="3 6" d="M126 126 474 474M474 126 126 474"/>
          <circle cx="300" cy="300" r="61.5"/><circle cx="300" cy="300" r="123"/><circle cx="300" cy="300" r="184.5"/>
          <circle cx="300" cy="300" r="92.25" opacity=".56" stroke-dasharray="2 6"/><circle cx="300" cy="300" r="153.75" opacity=".56" stroke-dasharray="2 6"/>
          <circle cx="300" cy="300" r="215.25" opacity=".56" stroke-dasharray="2 6"/></g>
        <circle cx="300" cy="300" r="246" opacity=".66" stroke-width="2"/>
        ${ticks}
      </g>
      <g text-anchor="middle" fill="#a0e9ce">${compass}</g>
      <path d="m300 64 6 13-6-3-6 3z" fill="#ffb5a7"/>
      <g fill="#72efb3">${flecks}</g>
      <g class="vr-waves" stroke="#96f7cf" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".58">
        <path d="M0 0q5-6 10 0t10 0t10 0M5 8q5-6 10 0t10 0" transform="translate(145 239)"/>
        <path d="M0 0q5-6 10 0t10 0t10 0M5 8q5-6 10 0t10 0" transform="translate(361 422)"/>
      </g>
      <g class="vr-afterglow" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline stroke="#97ffb2" stroke-width="9" opacity=".17" data-radar-tail-glow points=""/><polyline stroke="#ffef97" stroke-width="3" stroke-dasharray="2 9" data-radar-tail points=""/></g>
      <circle cx="300" cy="300" r="281" stroke="#80523c" stroke-width="3" fill="none"/>
      <circle cx="300" cy="300" r="285" stroke="#ffd99d" stroke-width="2" fill="none"/>
      <circle cx="300" cy="300" r="292" stroke="#fff4b6" opacity=".6" stroke-width="1" fill="none"/>
      ${bolts}
    </svg>`;
  }

  const sprite = id => `<svg viewBox="0 0 120 100" aria-hidden="true"><use href="assets/vaca-radar-stations.svg#${id}" width="120" height="100"></use></svg>`;

  function landmarks() {
    return stations.map(({angle,id,short})=>{
      const p=polar(angle,id==='cookies' ? 183 : 197);
      return `<div class="vr-port" data-station="${id}" style="left:${(p.x/6).toFixed(2)}%;top:${(p.y/6).toFixed(2)}%">
        ${sprite(id)}<span>${short}</span></div>`;
    }).join('');
  }

  const parcel = `<svg viewBox="0 0 64 64" aria-hidden="true" stroke="#432036" stroke-width="2.5" stroke-linejoin="round">
    <path d="M32 22C14 4 9 10 11 17s14 6 21 5C42 5 54 6 53 15s-15 9-21 7Z" fill="#ff9283"/>
    <rect x="9" y="24" width="46" height="32" rx="4" fill="#ffc773"/>
    <rect x="5" y="20" width="54" height="12" rx="3" fill="#fff1ba"/>
    <path d="M26 20h12v36H26z" fill="#ea5961"/><path d="M29 22v31" stroke="#ffb098"/>
  </svg>`;
  const ship = `<svg class="vr-castora" viewBox="0 0 80 70" fill="none" stroke="#14353b" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M40 43V4" stroke="#ffde99" stroke-width="3"/><path d="m41 4 20 5-20 6Z" fill="#ff8b74"/>
    <path d="M34 10Q19 27 13 39q14-5 21 0ZM45 17q16 8 21 22-12-5-21 0Z" fill="#ffedc7"/>
    <path d="M6 41q32 8 68 0L61 59H20Z" fill="#fb965e"/><path d="M10 45q30 6 60 0" stroke="#ffe59e" stroke-width="3"/>
    <path d="M6 61q6 6 12 0t12 0 12 0 12 0 12 0 10 0" stroke="#94ffe0" stroke-width="3"/>
  </svg>`;
  function scope(chance,props,alert,trip) {
    const description=trip ? `La Castora al norte y Casa Tosico en el centro. ${trip.route}` : 'La Vaca se mueve sola entre las tiendas, la gasolinera de brillo, las galletas, el correo y el mirador.';
    return `<div class="vaca-radar-stage" data-radar-stage ${trip ? '' : `data-chance="${chance}"`} data-echo="hidden" role="img" aria-label="Radar de Casa Tosico. ${escape(description)} El haz la descubre al pasar.">
      <div class="vr-face" aria-hidden="true">
        ${dial()}
        <div class="vr-beam" data-radar-beam></div>
        ${alert ? duckContacts() + '<div class="vr-scramble"></div>' : ''}
        ${landmarks()}
        ${trip ? ship : ''}
        <div class="vr-boat"><svg viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <g stroke="#0c3831" stroke-width="2.2"><path fill="#fff1c5" d="M16 43V26h32v17"/><path fill="#e57264" d="m10 30 22-18 22 18-3 4-19-15-19 15Z"/>
          <path fill="#d69854" d="M23 41V30h8v11"/><path fill="#ffc14a" d="M36 30h6v6h-6Z"/>
          <path fill="#ffe6aa" d="M6 39q26 5 52 0l-10 13H16Z"/></g>
          <path d="M16 45h32" stroke="#dc7c57" stroke-width="3"/>
          <path d="M5 53q5 5 11 0 5 5 11 0 5 5 11 0 5 5 11 0 5 5 11 0" stroke="#91ffce" stroke-width="3"/>
          <path d="M33 10C18 1 32-3 33 3c3-6 14 0 0 7Z" fill="#ff9d9a"/>
        </svg></div>
        <div class="vaca-radar-cow" data-radar-cow>
          <i class="vaca-radar-cow-ping"></i><div class="vaca-radar-cow-portrait"><img src="assets/vaca-vigia.svg" alt="" width="128" height="120"></div>
          ${props}
        </div>
      </div>
      <div class="vr-meter vr-contact" aria-hidden="true"><span><i></i>SEÑAL</span><strong data-radar-contact>Buscando…</strong>
        <svg viewBox="0 0 120 26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M1 14h12l3-4 4 9 5-12 5 14 3-7h14l4-11 5 21 5-19 4 13 3-4h13l4-5 4 10 3-5h27"/></svg>
      </div>
      <div class="vr-meter vr-degrees" aria-hidden="true"><span>BARRIDO</span><strong data-radar-bearing>000°</strong></div>
      <div class="vr-meter vr-range" aria-hidden="true">${trip ? '<span>AL NORTE</span><strong>La Castora</strong>' : alert ? '<span>ANUNCIADORES</span><strong>8 ecos</strong>' : '<span>ALCANCE</span><strong>6 millas</strong>'}</div>
      <div class="vr-meter vr-last" aria-hidden="true"><span>ÚLTIMO ECO</span><strong data-radar-last>–––°</strong></div>
    </div>`;
  }

  const voyageCaption='La Castora al norte. Casa Tosico en el centro. El haz descubre a la Vaca.';
  function renderVoyage(trip) {
    const leg=legs[trip.phase], delivered=trip.phase==='delivered';
    const carrying=trip.phase==='homebound' || trip.phase==='near';
    const prop=carrying ? `<span class="vr-parcel">${parcel}</span>` : '';
    return `<div class="vaca-forecast-heading">
        <div><p class="vaca-forecast-kicker">EL ÚLTIMO LAZO</p>
        <h3 id="vaca-forecast-title">Radar de pezuñas</h3>
        <p class="vaca-forecast-intro">${delivered ? 'El último regalo ya está en casa. La Vaca por fin puede descansar.' : 'La Vaca creía haberlo traído todo. ¡Se había dejado un último regalo en la Castora!'}</p></div>
        <span class="vaca-radar-seal" aria-hidden="true">${parcel}</span></div>
      <section class="rmc-live" data-radar-live aria-label="Fuerza de la señal">
        <div class="rmc-digits"><span>FUERZA DE LA SEÑAL</span><strong data-digits="${String(trip.signal).length}">${escape(trip.signal)}<small>%</small></strong></div>
        <div class="rmc-message"><span data-live-kind>${escape(trip.title)}</span><blockquote>«${escape(trip.line)}»</blockquote></div>
        ${delivered ? '' : '<button type="button" class="rmc-replay" data-radar-replay><i class="rmc-button" aria-hidden="true"></i>Ver el despiste</button>'}
      </section>
      <div class="vaca-radar-console">
        <div class="vaca-radar-map-panel">${scope(null,prop,false,trip)}
          <div class="vaca-radar-map-caption"><span data-radar-running>${voyageCaption}</span><button type="button" data-radar-pause aria-pressed="false">Pausar radar</button></div>
        </div>
        <div class="vaca-radar-report">
          <div class="vaca-radar-phase"><span class="vaca-radar-report-kicker">POR RADIO · LA VACA</span><h4>${leg.title}</h4><p class="vaca-radar-quote">${leg.quote}</p></div>
          <dl class="vaca-radar-telemetry"><div><dt>Posición</dt><dd>${leg.position}</dd></div><div><dt>A bordo</dt><dd>${leg.cargo}</dd></div><div><dt>Rumbo</dt><dd>${escape(trip.route)}</dd></div></dl>
          <div class="vaca-radar-logbook"><span class="vaca-radar-report-kicker">CUADERNO DE BITÁCORA</span><ol class="vaca-radar-log"><li>${escape(trip.log)}</li></ol></div>
        </div>
      </div>`;
  }
  function render(days) {
    const trip=voyage();
    if (trip) return renderVoyage(trip);
    if (!Array.isArray(days) || !days.length) return '';
    const today = days[0], chance = safeChance(today.chance);
    const alert = surge(today.iso);
    const quiet = quietChance(today.iso) !== null;
    const opening = alert ? dive[0] : quiet ? homeward.orbit : phases[0];
    const intro = alert ? 'Los Anunciadores han roto el silencio. ¡La Vaca cae en picado hacia Casa Tosico!' : quiet ? 'La Vaca Mágica ya ha pasado por Casa Tosico. Todo en calma a bordo.' : 'Cinco paradas. Una vaca fugada. Muuu pocas explicaciones.';
    const props = stations.map(station => `<span class="vaca-radar-cow-prop" data-prop="${station.action}">${sprite(station.prop)}</span>`).join('');
    return `<div class="vaca-forecast-heading"><div><p class="vaca-forecast-kicker">${alert ? 'ANOMALÍA DETECTADA' : 'AUTOPISTA ASTRAL · CASA TOSICO'}</p><h3 id="vaca-forecast-title">Radar de pezuñas</h3><p class="vaca-forecast-intro">${intro}</p></div><span class="vaca-radar-seal" aria-hidden="true">${alert ? 'ALERTA<br><b>CUAC</b><span>NIVEL MÁXIMO</span>' : 'PATRULLA<br><b>MUUU</b><span>DE ALTA MAR</span>'}</span></div>
      <div class="vaca-radar-console">
        <div class="vaca-radar-map-panel">${scope(chance,props,alert)}<div class="vaca-radar-map-caption"><span data-radar-running>La Vaca va a su aire. El haz la descubre al pasar.</span><button type="button" data-radar-pause aria-pressed="false">Pausar radar</button></div><div class="vaca-radar-route-progress" data-radar-progress-track role="progressbar" aria-label="Recorrido de las travesuras" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span data-radar-progress></span></div></div>
        <div class="vaca-radar-report"><div class="vaca-radar-today"><div><span>${quiet ? 'OTRA VISITA HOY' : 'POSIBLE VISITA HOY'}</span><strong>${escape(today.chance)}<small>%</small></strong></div><p>${quiet ? 'La Vaca ya ha venido.' : 'La probabilidad de visita.<br>El lío está garantizado.'}</p></div><div class="vaca-radar-phase"><span class="vaca-radar-report-kicker">ÚLTIMA TRAVESURA DETECTADA</span><h4 data-radar-phase>${opening.title}</h4><p class="vaca-radar-quote" data-radar-quote>${opening.quote}</p></div><dl class="vaca-radar-telemetry"><div><dt>Posición</dt><dd data-radar-distance>${escape(orbitName(chance))}</dd></div><div><dt>Sospechas</dt><dd data-radar-activity>${opening.activity}</dd></div><div><dt>Rumbo declarado</dt><dd data-radar-heading>${opening.heading}</dd></div></dl><div class="vaca-radar-logbook"><span class="vaca-radar-report-kicker">RASTRO DE TRAVESURAS</span><ol class="vaca-radar-log" data-radar-log aria-live="off"><li><i aria-hidden="true">✦</i><span>${opening.log}</span></li></ol></div></div>
      </div>
      <div class="vaca-radar-week-heading"><h4>Las próximas órbitas</h4><p class="vaca-forecast-range">${escape(today.dateLabel)} — ${escape(days[days.length - 1].dateLabel)}</p></div>
      <ol class="vaca-forecast-days">${days.map((day, index) => `<li class="vaca-forecast-day" data-outlook="${escape(day.outlook)}"${index === 0 ? ' aria-current="date"' : ''}><p class="vaca-forecast-weekday">${escape(day.weekday)}</p><time class="vaca-forecast-date" datetime="${escape(day.iso)}">${escape(day.dateLabel)}</time><span class="vaca-forecast-icon">${routeIcon(safeChance(day.chance))}</span><strong class="vaca-forecast-chance" aria-label="${escape(day.chance)}% de probabilidad de visita">${escape(day.chance)}<small>%</small></strong><span class="vaca-forecast-signal">${escape(day.signal)}</span></li>`).join('')}</ol>
      <p class="vaca-forecast-note">${quiet ? 'El radar estima la posibilidad de otra visita. Los cascabeles descansan.' : 'Seguimiento mágico orientativo. La Vaca se reserva el derecho a aparecer por sorpresa.'}</p>`;
  }

  function polar(degrees,radius){
    const radians=degrees*Math.PI/180;
    return {x:300+Math.sin(radians)*radius,y:300-Math.cos(radians)*radius};
  }
  const wrap = degrees => (degrees%360+360)%360;
  const azimuth = p => wrap(Math.atan2(p.x-300,300-p.y)*180/Math.PI);
  const degreesText = degrees => String(Math.round(degrees)%360).padStart(3,'0')+'°';
  // The Castora lies due north of Tosico. Draw the outward course on the
  // west side of the dial and the return on the east, clear of the ports.
  function voyagePoint(run, t) {
    const leg=run.trip.phase;
    const drift=Math.sin(run.step*1.7 + run.day);
    if (leg==='delivered') return {x:384, y:300 + 4*Math.sin(t*Math.PI + drift)};
    if (leg==='search') return {x:300 + 38*Math.sin(run.step + t), y:189 + 4*drift};
    const back=leg==='homebound' || leg==='near';
    const height=({forgot:79, outbound:94, homebound:115, near:100})[leg] + (back?-1:1)*t*21 + 5*drift;
    return {x:300 + (back?1:-1)*(46 + 4*Math.sin(run.step))*Math.sin(Math.PI*height/196), y:300-height};
  }
  // A contact is a snapshot. The cow can set off again only after that
  // echo has faded. The outer ring is reserved for the five fixed landmarks.
  function position(run) {
    if (run.trip) return voyagePoint(run,0);
    const {index,progress}=phaseAt(run.elapsed);
    const step=run.step;
    if(run.anomaly) return polar([330,30,321,340,36,23][step%6],125);
    if(index===0){
      const route=[306,341,16,16,342,313,351,18];
      const angle=route[step%route.length];
      return polar(angle,108+(run.day+angle)%17);
    }
    const current=phases[index];
    const to=current.stop==='orbit' ? 306 : stations.find(s=>s.id===current.stop).angle;
    if(current.action!=='travel'){
      const offsets=[0,0,17,-8,-8,-22,4,20,0];
      const offset=offsets[step%offsets.length];
      return polar(to+offset,offset===0?108:115);
    }
    const from=index===1 ? 0 : phases[index-1].angle;
    const t=progress*progress*(3-2*progress);
    const detour=[-15,12,-7,14,0][step%5];
    return polar(from+(to-from)*t+detour,102+(step*13)%21);
  }

  // The rotating light and the contact share one clock. Detect a crossing even
  // if the frame skips over the target or over the north mark.
  function scan(run,point,acquire,call) {
    const bearing=azimuth(point);
    if(acquire) run.sweep=bearing;
    const ahead=wrap(bearing-run.sweep);
    if(acquire || (run.ahead!==null && run.ahead<180 && ahead>=180)) {
      run.detected=run.elapsed;
      run.lastBearing.textContent=degreesText(bearing);
      run.points.length=0;
      if (run.trip && run.trip.phase!=='delivered') {
        for(let i=-16;i<=0;i++) run.points.push(voyagePoint(run,i/4.5));
      }
    }
    run.ahead=acquire ? null : ahead;
    const age=run.elapsed-run.detected;
    const visible=age<2100;
    const opacity=!visible?0:age<=1150?1:1-(age-1150)/950;
    const value=visible?'visible':'hidden';
    if(run.stage.dataset.echo!==value || acquire) {
      run.stage.dataset.echo=value;
      run.contact.textContent=visible ? call : 'Buscando…';
    }
    run.cow.style.setProperty('opacity',opacity.toFixed(3));
    run.cow.style.setProperty('--pulse',String(Math.min(age/1100,1)));
    run.trail.style.setProperty('opacity',opacity.toFixed(3));
    run.beam.style.setProperty('transform','rotate('+run.sweep.toFixed(2)+'deg)');
    const label=degreesText(run.sweep);
    if(label!==run.degrees.textContent)run.degrees.textContent=label;
  }

  // The beam acquires one echo at the top of the dial. Keep that bearing
  // for hit detection as the visible trail accelerates down a clear lane.
  function divePoint(run, point) {
    const t=Math.max(0,Math.min(1,(run.elapsed-run.detected)/2100));
    const side=point.x<300?-1:1;
    const x=point.x+side*(85-Math.abs(point.x-300))*Math.sin(Math.PI*t);
    return {x, y:point.y+220*t*t};
  }
  function lightFlock(run) {
    if(run.elapsed < run.nextPulse && !run.reduced)return;
    run.nextPulse=run.elapsed+50;
    run.ducks.forEach((duck,i)=>{
      const after=wrap(run.sweep-flock[i][0]);
      const strength=run.reduced?1:Math.max(0,1-after/178);
      duck.style.setProperty('--echo',strength.toFixed(2));
    });
  }

  // Travel and arrival are one story. Change only on departure, never on a sweep.
  function storyFor(run,phase) {
    const stop=phases[phase].stop;
    if(stop!==run.storyKey) {
      const variants=root.CastoriRadarStops?.[stop] || [];
      const index=(run.day+stations.findIndex(s=>s.id===stop)+1)%(variants.length+1);
      const base=(run.quiet && homeward[stop]) || stations.find(s=>s.id===stop)||phases[0];
      run.story=index===0 || (stop==='orbit' && run.justVisited) ? base : variants[index-1];
      run.storyKey=stop;
    }
    return run.story;
  }
  function phaseAt(elapsed) {
    const cycleTime = (elapsed % cycleDuration + cycleDuration) % cycleDuration;
    const index = phases.findIndex(phase => cycleTime < phase.start + phase.duration);
    return { index, progress: (cycleTime - phases[index].start) / phases[index].duration, cycleTime };
  }

  function paint(run, force = false, acquire = false) {
    const state = phaseAt(run.elapsed);
    const phase = run.anomaly ? Math.floor(run.elapsed/18000)%dive.length : state.index;
    const current = run.trip ? legs[run.trip.phase] : run.anomaly ? {action:'dive',stop:'orbit',call:'¡EN PICADO!'} : phases[phase];
    if (!run.point) run.point=position(run);
    else if (run.stage.dataset.echo==='visible' && run.elapsed-run.detected>=2100) {
      run.step++;
      run.point=position(run);
      run.ahead=null;
    }
    scan(run,run.point,acquire,current.call);
    if(run.anomaly)lightFlock(run);
    const point=run.trip && run.stage.dataset.echo==='visible'
      ? voyagePoint(run,(run.elapsed-run.detected)/2100)
      : run.anomaly ? divePoint(run,run.point) : run.point;
    run.cow.style.setProperty('--cow-x', (point.x / 6).toFixed(3) + '%');
    run.cow.style.setProperty('--cow-y', (point.y / 6).toFixed(3) + '%');
    const tilt = run.paused ? -5 : run.trip ? Math.sin(run.elapsed/520)*5 : run.anomaly ? (point.x<300?1:-1)*36 + Math.sin(run.elapsed/210)*19 :
      current.action === 'travel' ? Math.sin(run.elapsed / 260) * 9 : Math.sin(run.elapsed / 420) * 5;
    run.cow.style.setProperty('--cow-tilt', tilt.toFixed(2) + 'deg');
    if (force || run.elapsed - run.lastTrail >= 65) {
      if (!run.paused && run.stage.dataset.echo==='visible' && run.trip?.phase!=='delivered') {
        if (run.trip) run.points[run.points.length-1]=point;
        else run.points.push(point);
      }
      if (run.points.length > 26) run.points.shift();
      const path = run.points.map(p => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ');
      run.tail?.setAttribute('points', path); run.tailGlow?.setAttribute('points', path);
      run.lastTrail = run.elapsed;
    }
    if (run.trip) return;
    run.node.style.setProperty('--route-progress', (state.cycleTime / cycleDuration * 100).toFixed(2) + '%');
    const percent = Math.round(state.cycleTime / cycleDuration * 100);
    if (percent !== run.lastPercent) { run.progressTrack?.setAttribute('aria-valuenow', String(percent)); run.lastPercent = percent; }
    const changed = phase !== run.phase;
    if (changed || force) {
      const prior=run.story;
      const story=run.anomaly ? (run.story=dive[phase]) : storyFor(run,phase);
      if(changed && !force && prior && (run.anomaly || (current.action==='travel' && phase!==0))){
        run.node.dispatchEvent?.(new root.CustomEvent('castori:radar-turn'));
      }
      run.phase = phase; run.node.dataset.radarPhase = String(phase);
      run.node.dataset.radarAction = current.action; run.node.dataset.radarStop = current.stop;
      run.title.textContent = story.title; run.quote.textContent = story.quote;
      run.activity.textContent = story.activity; run.heading.textContent = story.heading;
      const station = stations.find(item => item.id === current.stop);
      run.distance.textContent = run.anomaly ? 'Descenso en picado' : current.stop === 'orbit' ? orbitName(run.chance) : current.action === 'travel' ? `Desvío hacia ${station.name.toLowerCase()}` : station.name;
      if (story!==prior) {
        run.logEntries.unshift(story.log); run.logEntries = run.logEntries.slice(0, 3);
        if (run.log) run.log.innerHTML = run.logEntries.map(entry => `<li><i aria-hidden="true">✦</i><span>${escape(entry)}</span></li>`).join('');
      }
    }
  }

  function cancelFrame(run) {
    if (run.frame !== null) root.cancelAnimationFrame(run.frame);
    run.frame = null; run.lastFrame = null;
  }
  function blocked(run) {
    const doc = run.node.ownerDocument, body = doc.body;
    const preferences = root.CastoriChristmas?.preferences?.() || {};
    return run.node.closest?.('details')?.open === false || body?.classList.contains('rmc-showing') ||
      run.localPaused || !run.inViewport || preferences.motionPaused || preferences.reducedMotion || run.media?.matches ||
      body?.classList.contains('christmas-paused') || body?.dataset.christmasMotion === 'off' ||
      body?.dataset.access !== 'open' || doc.visibilityState === 'hidden';
  }
  function frame(run, time) {
    run.frame = null;
    if (mounted !== run) return;
    if (!run.node.isConnected) { unmount(); return; }
    if (blocked(run)) { refresh(); return; }
    if (run.lastFrame !== null) {
      const dt=Math.min(80, Math.max(0,time-run.lastFrame));
      run.elapsed+=dt;
      run.sweep=wrap(run.sweep+dt*360/(run.trip?.phase==='delivered'?8200:run.anomaly?3540:5600));
    }
    run.lastFrame = time;
    paint(run);
    run.frame = root.requestAnimationFrame(time => frame(run, time));
  }
  function refresh() {
    const run = mounted;
    if (!run) return;
    if (!run.node.isConnected) { unmount(); return; }
    run.paused = !!blocked(run);
    run.node.classList.toggle('radar-is-paused', run.paused);
    run.node.dataset.radarPaused = String(run.paused);
    run.node.dataset.userPaused = String(run.localPaused);
    const preferences = root.CastoriChristmas?.preferences?.() || {};
    const reduced = !!(preferences.reducedMotion || run.media?.matches);
    const globalPause = !!(preferences.motionPaused || run.node.ownerDocument.body?.classList.contains('christmas-paused') || run.node.ownerDocument.body?.dataset.christmasMotion === 'off');
    run.pause.disabled = reduced || globalPause;
    run.pause.textContent = reduced ? 'Mínimo movimiento' : globalPause ? 'Movimiento en pausa' : run.localPaused ? 'Reanudar radar' : 'Pausar radar';
    run.pause.setAttribute('aria-pressed', String(run.paused));
    const freeze=reduced && !run.reduced;
    run.reduced=reduced;
    if (freeze) paint(run,true,true);
    run.running.textContent = reduced ? 'La Vaca se ha quedado quietecita.' :
      globalPause || run.localPaused ? 'Barrido en pausa.' : run.trip ? voyageCaption : run.anomaly ? '¡Ocho patitos escoltan a la Vaca!' : 'La Vaca va a su aire. El haz la descubre al pasar.';
    if (run.paused) cancelFrame(run);
    else if (run.frame === null && typeof root.requestAnimationFrame === 'function') run.frame = root.requestAnimationFrame(time => frame(run, time));
  }
  function unmount() {
    const run = mounted;
    if (!run) return;
    mounted = null; cancelFrame(run);
    run.node.removeEventListener('click', run.click);
    run.node.ownerDocument.removeEventListener('visibilitychange', refresh);
    run.node.ownerDocument.removeEventListener('castori:seasonchange', refresh);
    run.media?.removeEventListener?.('change', refresh);
    run.observer?.disconnect(); run.intersection?.disconnect();
  }
  function mount(node) {
    unmount();
    if (!node?.isConnected) return;
    const stage = node.querySelector('[data-radar-stage]');
    if (!stage) return;
    const run = {
      node, stage, trip: voyage(), sweep: 247, ahead: null, detected: -Infinity,
      anomaly: surge(node.dataset.forecastDay), ducks: stage.querySelectorAll('.vr-duck'), nextPulse:0,
      quiet: quietChance(node.dataset.forecastDay) !== null, justVisited: node.dataset.forecastDay === visitDay,
      day: Math.floor(Date.parse((node.dataset.forecastDay || '2026-12-15')+'T00:00:00Z')/86400000),
      step:0, point:null,
      beam: stage.querySelector('[data-radar-beam]'), trail: stage.querySelector('.vr-afterglow'),
      degrees: stage.querySelector('[data-radar-bearing]'), lastBearing: stage.querySelector('[data-radar-last]'),
      contact: stage.querySelector('[data-radar-contact]'),
      chance: safeChance(stage.dataset.chance), elapsed: 0, phase: -1,
      frame: null, lastFrame: null, lastTrail: -100, lastPercent: -1, points: [], logEntries: [], localPaused: false, paused: true, inViewport: true,
      cow: node.querySelector('[data-radar-cow]'), tail: node.querySelector('[data-radar-tail]'),
      tailGlow: node.querySelector('[data-radar-tail-glow]'), title: node.querySelector('[data-radar-phase]'),
      quote: node.querySelector('[data-radar-quote]'), distance: node.querySelector('[data-radar-distance]'),
      activity: node.querySelector('[data-radar-activity]'), heading: node.querySelector('[data-radar-heading]'),
      pause: node.querySelector('[data-radar-pause]'), running: node.querySelector('[data-radar-running]'),
      log: node.querySelector('[data-radar-log]'),
      progressTrack: node.querySelector('[data-radar-progress-track]'),
      media: root.matchMedia?.('(prefers-reduced-motion: reduce)'), observer: null, intersection: null, click: null
    };
    node.dataset.radarAnomaly=String(run.anomaly);
    if(run.trip) {
      node.dataset.radarReturn=run.trip.phase;
      node.dataset.radarPhase=run.trip.phase;
      node.dataset.radarAction='voyage';
      node.dataset.radarStop=run.trip.phase;
    } else delete node.dataset.radarReturn;
    if(run.anomaly) stage.setAttribute('aria-label','Anomalía en el radar de Casa Tosico. Ocho patitos escoltan a la Vaca en caída libre. El haz la descubre al pasar.');
    if (![run.cow, run.pause, run.running].every(Boolean)) return;
    if (!run.trip && ![run.title, run.quote, run.distance, run.activity, run.heading].every(Boolean)) return;
    run.click = event => {
      if (event.target.closest?.('[data-radar-pause]') !== run.pause || run.pause.disabled) return;
      run.localPaused = !run.localPaused;
      refresh();
    };
    mounted = run;
    node.addEventListener('click', run.click);
    node.ownerDocument.addEventListener('visibilitychange', refresh);
    node.ownerDocument.addEventListener('castori:seasonchange', refresh);
    run.media?.addEventListener?.('change', refresh);
    if (root.MutationObserver && node.ownerDocument.body) {
      run.observer = new root.MutationObserver(refresh);
      run.observer.observe(node.ownerDocument.body, { attributes: true, attributeFilter: ['class', 'data-access', 'data-christmas-motion'] });
    }
    if (root.IntersectionObserver) {
      run.intersection = new root.IntersectionObserver(entries => {
        if (mounted !== run) return;
        const entry = entries.find(item => item.target === node);
        if (entry) { run.inViewport = entry.isIntersecting; refresh(); }
      }, { rootMargin: '0px' });
      run.intersection.observe(node);
    }
    refresh(); paint(run, true);
  }

  root.CastoriVacaRadar = { render, mount, refresh, unmount, quietChance, anomalyDay, surge, voyage };
})(typeof window === 'undefined' ? globalThis : window);
