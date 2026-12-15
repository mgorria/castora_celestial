(function (root) {
  'use strict';

  const stations = [
    { id: 'market', name: 'Mercadillo', short: 'Tiendas', angle: 47, dock: 167, action: 'browse', prop: 'bag', call: '¿BOLSAS?',
      title: 'Una parada muuu sospechosa', activity: 'Posibles bolsas escondidas bajo la capa.', heading: 'Dice que solo ha entrado a mirar.', quote: '«Eso no es una bolsa. Es una nube con asas.»', log: 'Mercadillo: la capa parece tener más bultos.' },
    { id: 'fuel', name: 'Gasolinera astral', short: 'Brillo', angle: 112, dock: 155, action: 'refuel', prop: 'glitter', call: '¡BRILLO!',
      title: 'Repostando purpurina', activity: 'El depósito brilla. Las pezuñas, todavía más.', heading: 'Pide gasolina de estrellas sin mirar el precio.', quote: '«¡Lleno, por favor! Y un chorrito en los cuernos.»', log: 'Gasolinera: fuga de purpurina junto al surtidor.' },
    { id: 'cookies', name: 'Merienda clandestina', short: 'Galletas', angle: 171, dock: 170, action: 'nibble', prop: 'cookie', call: 'ÑAM… MUU',
      title: 'La pausa de las migas', activity: 'Bajada inexplicable del nivel de galletas.', heading: 'La investigación requiere otra degustación.', quote: '«No estoy comiendo. Estoy haciendo inventario.»', log: 'Merienda: aparecen migas en el hocico.' },
    { id: 'post', name: 'Correo astral', short: 'Correo', angle: 234, dock: 161, action: 'post', prop: 'letter', call: 'SHHH…',
      title: 'Un sobre que no hemos visto', activity: 'Sello torcido. Destinatario ilegible. Muuu raro.', heading: 'Casa Tosico sigue entre sus planes secretos.', quote: '«¿Una carta? No. Un rectángulo con secretos.»', log: 'Correo: una pezuña tapa el nombre del sobre.' },
    { id: 'lookout', name: 'Mirador de balcones', short: 'Mirador', angle: 289, dock: 165, action: 'look', prop: 'binoculars', call: '¡AJÁ!',
      title: 'Vigilancia de vaca curiosa', activity: 'Prismáticos al revés. Disimulo mejorable.', heading: 'Busca Casa Tosico entre las nubes del mapa.', quote: '«Muuu… todo está lejísimos. Ah. Eran al revés.»', log: 'Mirador: gira los prismáticos y se hace la distraída.' }
  ];
  const phases = [{ duration: 44000, action: 'travel', stop: 'orbit', title: 'Una estela de pezuñas', activity: 'Demasiado MUUU para ir de incógnito.', heading: 'Casa Tosico… con cinco desvíos tentadores.', quote: '«Estoy dando una vuelta. Una muuuuy normal.»', call: 'MUUU', log: 'Señal localizada: la Vaca ha vuelto a escaparse.' }];
  for (const station of stations) {
    phases.push({ duration: 32000, action: 'travel', stop: station.id, call: '¡POR AQUÍ!' });
    phases.push({ duration: 48000, ...station, stop: station.id });
  }
  phases.push({ duration: 36000, action: 'travel', stop: 'orbit', call: '¡MUUU!' });
  let cycleDuration = 0;
  for (const phase of phases) { phase.start = cycleDuration; cycleDuration += phase.duration; }
  let mounted = null;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const safeChance = value => Math.max(0, Math.min(100, Number(value) || 0));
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
    const contacts=stations.map(({angle,dock,id})=>{
      const p=polar(angle,dock+35);
      return `<g transform="translate(${p.x} ${p.y})" data-station="${id}" class="vr-buoy">
        <circle r="9" stroke-dasharray="2 3" fill="none" stroke="currentColor" stroke-width="1.5"/><circle r="4" fill="currentColor"/></g>`;
    }).join('');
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
      ${contacts}
      <g class="vr-afterglow" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline stroke="#97ffb2" stroke-width="9" opacity=".17" data-radar-tail-glow points=""/><polyline stroke="#ffef97" stroke-width="3" stroke-dasharray="2 9" data-radar-tail points=""/></g>
      <circle cx="300" cy="300" r="281" stroke="#80523c" stroke-width="3" fill="none"/>
      <circle cx="300" cy="300" r="285" stroke="#ffd99d" stroke-width="2" fill="none"/>
      <circle cx="300" cy="300" r="292" stroke="#fff4b6" opacity=".6" stroke-width="1" fill="none"/>
      ${bolts}
    </svg>`;
  }

  function scope(chance,props) {
    return `<div class="vaca-radar-stage" data-radar-stage data-chance="${chance}" data-echo="hidden" role="img" aria-label="Radar de Casa Tosico. La Vaca aparece un instante cuando la alcanza el haz. Puedes pausar el radar o elegir una parada para encontrarla.">
      <div class="vr-face" aria-hidden="true">
        ${dial()}
        <div class="vr-beam" data-radar-beam></div>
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
          <span class="vaca-radar-cow-call" data-radar-call>¡MUUU!</span>${props}
        </div>
      </div>
      <div class="vr-meter vr-contact" aria-hidden="true"><span><i></i>SEÑAL</span><strong data-radar-contact>Buscando…</strong>
        <svg viewBox="0 0 120 26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M1 14h12l3-4 4 9 5-12 5 14 3-7h14l4-11 5 21 5-19 4 13 3-4h13l4-5 4 10 3-5h27"/></svg>
      </div>
      <div class="vr-meter vr-degrees" aria-hidden="true"><span>BARRIDO</span><strong data-radar-bearing>000°</strong></div>
      <div class="vr-meter vr-range" aria-hidden="true"><span>ALCANCE</span><strong>6 millas</strong></div>
      <div class="vr-meter vr-last" aria-hidden="true"><span>ÚLTIMO ECO</span><strong data-radar-last>–––°</strong></div>
    </div>`;
  }

  function render(days) {
    if (!Array.isArray(days) || !days.length) return '';
    const today = days[0], chance = safeChance(today.chance);
    const sprite = id => `<svg viewBox="0 0 120 100" aria-hidden="true"><use href="assets/vaca-radar-stations.svg#${id}" width="120" height="100"></use></svg>`;
    const stationRail = `<div class="vaca-radar-station-rail" role="group" aria-label="Seguir las cinco paradas de la Vaca">${stations.map(station => `<button type="button" data-radar-station="${station.id}" aria-label="Seguir a la Vaca: ${station.name}" aria-pressed="false">${sprite(station.id)}<span>${station.short}</span><i aria-hidden="true"></i></button>`).join('')}</div>`;
    const props = stations.map(station => `<span class="vaca-radar-cow-prop" data-prop="${station.action}">${sprite(station.prop)}</span>`).join('');
    return `<div class="vaca-forecast-heading"><div><p class="vaca-forecast-kicker">AUTOPISTA ASTRAL · CASA TOSICO</p><h3 id="vaca-forecast-title">Radar de pezuñas</h3><p class="vaca-forecast-intro">Cinco paradas. Una vaca fugada. Muuu pocas explicaciones.</p></div><span class="vaca-radar-seal" aria-hidden="true">PATRULLA<br><b>MUUU</b><span>DE ALTA MAR</span></span></div>
      <div class="vaca-radar-console">
        <div class="vaca-radar-map-panel">${scope(chance,props)}<div class="vaca-radar-map-caption" aria-hidden="true"><span class="vaca-radar-live-dot"></span><span data-radar-running>El haz delata a la Vaca durante un instante.</span></div>${stationRail}<div class="vaca-radar-route-meta"><span>CASA TOSICO</span><span>5 paradas · 0 explicaciones</span></div><div class="vaca-radar-route-progress" data-radar-progress-track role="progressbar" aria-label="Recorrido de las travesuras" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span data-radar-progress></span></div></div>
        <div class="vaca-radar-report"><div class="vaca-radar-today"><div><span>POSIBLE VISITA HOY</span><strong>${escape(today.chance)}<small>%</small></strong></div><p>La probabilidad de visita.<br>El lío está garantizado.</p></div><div class="vaca-radar-phase"><span class="vaca-radar-report-kicker">ÚLTIMA TRAVESURA DETECTADA</span><h4 data-radar-phase>${phases[0].title}</h4><p class="vaca-radar-quote" data-radar-quote>${phases[0].quote}</p></div><dl class="vaca-radar-telemetry"><div><dt>Posición</dt><dd data-radar-distance>${escape(orbitName(chance))}</dd></div><div><dt>Sospechas</dt><dd data-radar-activity>${phases[0].activity}</dd></div><div><dt>Rumbo declarado</dt><dd data-radar-heading>${phases[0].heading}</dd></div></dl><div class="vaca-radar-actions"><button type="button" data-radar-follow>Seguir la señal</button><button type="button" data-radar-pause aria-pressed="false">Pausar radar</button></div><div class="vaca-radar-logbook"><span class="vaca-radar-report-kicker">RASTRO DE TRAVESURAS</span><ol class="vaca-radar-log" data-radar-log aria-live="off"><li><i aria-hidden="true">✦</i><span>${phases[0].log}</span></li></ol></div><span class="vaca-radar-announcement" data-radar-announcement role="status" aria-live="polite"></span></div>
      </div>
      <div class="vaca-radar-week-heading"><h4>Las próximas órbitas</h4><p class="vaca-forecast-range">${escape(today.dateLabel)} — ${escape(days[days.length - 1].dateLabel)}</p></div>
      <ol class="vaca-forecast-days">${days.map((day, index) => `<li class="vaca-forecast-day" data-outlook="${escape(day.outlook)}"${index === 0 ? ' aria-current="date"' : ''}><p class="vaca-forecast-weekday">${escape(day.weekday)}</p><time class="vaca-forecast-date" datetime="${escape(day.iso)}">${escape(day.dateLabel)}</time><span class="vaca-forecast-icon">${routeIcon(safeChance(day.chance))}</span><strong class="vaca-forecast-chance" aria-label="${escape(day.chance)}% de probabilidad de visita">${escape(day.chance)}<small>%</small></strong><span class="vaca-forecast-signal">${escape(day.signal)}</span></li>`).join('')}</ol>
      <p class="vaca-forecast-note">Seguimiento mágico orientativo. La Vaca se reserva el derecho a aparecer por sorpresa.</p>`;
  }

  function polar(degrees,radius){
    const radians=degrees*Math.PI/180;
    return {x:300+Math.sin(radians)*radius,y:300-Math.cos(radians)*radius};
  }
  const wrap = degrees => (degrees%360+360)%360;
  const azimuth = p => wrap(Math.atan2(p.x-300,300-p.y)*180/Math.PI);
  const degreesText = degrees => String(Math.round(degrees)%360).padStart(3,'0')+'°';
  function position(run,phase,progress){
    const t=progress*progress*(3-2*progress);
    const start={angle:-55,dock:run.radius};
    if(phase===0)return polar(start.angle+69*t,run.radius-12*Math.sin(Math.PI*t));
    if(phase%2===0){
      const stop=stations[phase/2-1];
      return polar(stop.angle,stop.dock);
    }
    const leg=(phase-1)/2;
    const from=stations[leg-1] || {angle:14,dock:run.radius};
    const to=stations[leg] || {...start,angle:305};
    return polar(from.angle+(to.angle-from.angle)*t, from.dock+(to.dock-from.dock)*t-32*Math.sin(Math.PI*t));
  }

  // The rotating light and the contact share one clock. Detect a crossing even
  // if the frame skips over the target or over the north mark.
  function scan(run,point,acquire=false) {
    const bearing=azimuth(point);
    if(acquire) run.sweep=bearing;
    const ahead=wrap(bearing-run.sweep);
    if(acquire || (run.ahead!==null && run.ahead<180 && ahead>=180)) {
      run.detected=run.elapsed;
      run.lastBearing.textContent=degreesText(bearing);
      run.points.length=0;
    }
    run.ahead=acquire ? null : ahead;
    const age=run.elapsed-run.detected;
    const visible=age<2100;
    const opacity=!visible?0:age<=1150?1:1-(age-1150)/950;
    const value=visible?'visible':'hidden';
    if(run.stage.dataset.echo!==value || acquire) {
      run.stage.dataset.echo=value;
      run.contact.textContent=visible?'¡MUUU!':'Buscando…';
    }
    run.cow.style.setProperty('opacity',opacity.toFixed(3));
    run.cow.style.setProperty('--pulse',String(Math.min(age/1100,1)));
    run.trail.style.setProperty('opacity',opacity.toFixed(3));
    run.beam.style.setProperty('transform','rotate('+run.sweep.toFixed(2)+'deg)');
    const label=degreesText(run.sweep);
    if(label!==run.degrees.textContent)run.degrees.textContent=label;
  }

  // Travel and arrival are one story. Change only on departure, never on a sweep.
  function storyFor(run,phase) {
    const stop=phases[phase].stop;
    if(stop!==run.storyKey) {
      const variants=root.CastoriRadarStops?.[stop] || [];
      const index=(run.day+run.visits[stop]++)%(variants.length+1);
      const base=stations.find(s=>s.id===stop)||phases[0];
      run.story=index===0?base:variants[index-1];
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
    const state = phaseAt(run.elapsed), phase = state.index, progress = state.progress;
    const current = phases[phase];
    const point = position(run, phase, progress);
    scan(run,point,acquire);
    run.cow.style.setProperty('--cow-x', (point.x / 6).toFixed(3) + '%');
    run.cow.style.setProperty('--cow-y', (point.y / 6).toFixed(3) + '%');
    const tilt = run.paused ? -5 : current.action === 'travel' ? Math.sin(run.elapsed / 260) * 9 : Math.sin(run.elapsed / 420) * 5;
    run.cow.style.setProperty('--cow-tilt', tilt.toFixed(2) + 'deg');
    run.node.style.setProperty('--route-progress', (state.cycleTime / cycleDuration * 100).toFixed(2) + '%');
    const percent = Math.round(state.cycleTime / cycleDuration * 100);
    if (percent !== run.lastPercent) { run.progressTrack?.setAttribute('aria-valuenow', String(percent)); run.lastPercent = percent; }
    if (force || run.elapsed - run.lastTrail >= 65) {
      if (!run.paused && run.stage.dataset.echo==='visible') run.points.push(point);
      if (run.points.length > 26) run.points.shift();
      const path = run.points.map(p => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ');
      run.tail?.setAttribute('points', path); run.tailGlow?.setAttribute('points', path);
      run.lastTrail = run.elapsed;
    }
    const changed = phase !== run.phase;
    if (changed || force) {
      const prior=run.story;
      const story=storyFor(run,phase);
      if(changed && !force && prior && current.action==='travel' && phase!==0){
        run.node.dispatchEvent?.(new root.CustomEvent('castori:radar-turn'));
      }
      run.phase = phase; run.node.dataset.radarPhase = String(phase);
      run.node.dataset.radarAction = current.action; run.node.dataset.radarStop = current.stop;
      run.title.textContent = story.title; run.quote.textContent = story.quote;
      run.activity.textContent = story.activity; run.heading.textContent = story.heading;
      if (run.call) run.call.textContent = current.call;
      const station = stations.find(item => item.id === current.stop);
      run.distance.textContent = current.stop === 'orbit' ? orbitName(run.chance) : current.action === 'travel' ? `Desvío hacia ${station.name.toLowerCase()}` : station.name;
      for (const button of run.stationButtons) button.setAttribute('aria-pressed', String(button.getAttribute('data-radar-station') === current.stop));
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
      run.sweep=wrap(run.sweep+dt*360/5600);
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
    const held = reduced || globalPause || run.localPaused;
    if (held && !run.held) paint(run,true,true);
    run.held=held;
    run.running.textContent = held ? 'Señal fija. Elige una parada para buscarla.' : 'El haz delata a la Vaca durante un instante.';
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
      node, stage, sweep: 247, ahead: null, detected: -Infinity,
      day: Math.floor(Date.parse((node.dataset.forecastDay || '2026-12-15')+'T00:00:00Z')/86400000),
      visits:Object.fromEntries(['orbit',...stations.map(s=>s.id)].map(id=>[id,0])),
      beam: stage.querySelector('[data-radar-beam]'), trail: stage.querySelector('.vr-afterglow'),
      degrees: stage.querySelector('[data-radar-bearing]'), lastBearing: stage.querySelector('[data-radar-last]'),
      contact: stage.querySelector('[data-radar-contact]'),
      chance: safeChance(stage.dataset.chance), radius: 0, elapsed: 0, phase: -1,
      frame: null, lastFrame: null, lastTrail: -100, lastPercent: -1, points: [], logEntries: [], localPaused: false, paused: true, inViewport: true,
      cow: node.querySelector('[data-radar-cow]'), tail: node.querySelector('[data-radar-tail]'),
      tailGlow: node.querySelector('[data-radar-tail-glow]'), title: node.querySelector('[data-radar-phase]'),
      quote: node.querySelector('[data-radar-quote]'), distance: node.querySelector('[data-radar-distance]'),
      activity: node.querySelector('[data-radar-activity]'), heading: node.querySelector('[data-radar-heading]'),
      pause: node.querySelector('[data-radar-pause]'), running: node.querySelector('[data-radar-running]'),
      call: node.querySelector('[data-radar-call]'), log: node.querySelector('[data-radar-log]'),
      progressTrack: node.querySelector('[data-radar-progress-track]'), announcement: node.querySelector('[data-radar-announcement]'),
      stationButtons: Array.from(node.querySelectorAll('[data-radar-station]')),
      media: root.matchMedia?.('(prefers-reduced-motion: reduce)'), observer: null, intersection: null, click: null
    };
    if (![run.cow, run.title, run.quote, run.distance, run.activity, run.heading, run.pause, run.running].every(Boolean)) return;
    run.radius = 183 - run.chance * .7;
    run.click = event => {
      const button = event.target.closest?.('[data-radar-pause], [data-radar-follow], [data-radar-station]');
      if (!button || !node.contains(button) || button.disabled) return;
      if (button.hasAttribute('data-radar-pause')) run.localPaused = !run.localPaused;
      else {
        const selected = button.getAttribute('data-radar-station');
        const next = selected === null ? (phaseAt(run.elapsed).index + 1) % phases.length : phases.findIndex(phase => phase.stop === selected && phase.action !== 'travel');
        if (next < 0) return;
        run.elapsed = phases[next].start; run.points = []; run.lastTrail = -100; run.lastFrame = null;
        paint(run, true, true);
        if (run.announcement) run.announcement.textContent = `${run.story.title}. ${run.story.activity}`;
      }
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

  root.CastoriVacaRadar = { render, mount, refresh, unmount };
})(typeof window === 'undefined' ? globalThis : window);
