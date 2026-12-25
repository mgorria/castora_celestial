(function (root) {
  'use strict';

  const calendar = root.CastoriChristmas;
  // The decoration review closes at midnight on 1 December in Madrid.
  const DEADLINE = Date.parse('2026-12-01T00:00:00+01:00');
  const END = calendar?.END ?? Date.parse('2027-01-11T00:00:00+01:00');
  const VISIT_START = calendar?.VISIT_START ?? Date.parse('2026-11-13T00:00:00+01:00');
  const VISIT_END = calendar?.VISIT_END ?? Date.parse('2026-11-14T00:00:00+01:00');
  const currentTime = () => calendar?.now() ?? Date.now();
  const voyage = () => root.CastoriVacaRadar?.voyage?.();
  const activeDay = now => voyage()?.day ?? root.CastoriVacaRadar?.anomalyDay?.() ?? dayKey(now);
  const visiting = now => !voyage() && now >= VISIT_START && now < VISIT_END;
  const units = [['days', 'días'], ['hours', 'horas'], ['minutes', 'minutos'], ['seconds', 'segundos']];
  const madridDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' });
  const shortDate = new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', day: 'numeric', month: 'short' });
  const weekday = new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', weekday: 'short' });
  // Storytelling forecasts: stable per date, with the possible surprise windows
  // suggested by Miguel. These are magical signals, not measured probabilities.
  const visitSignals = {
    '2026-11-02': 18, '2026-11-03': 23, '2026-11-04': 31, '2026-11-05': 43,
    '2026-11-06': 8, '2026-11-07': 12, '2026-11-08': 10,
    '2026-11-09': 18, '2026-11-10': 26, '2026-11-11': 58, '2026-11-12': 67,
    '2026-11-13': 76,
    '2026-11-28': 40, '2026-11-29': 55, '2026-11-30': 70,
    '2026-12-01': 80, '2026-12-02': 70, '2026-12-03': 55, '2026-12-04': 40
  };
  const orbits = [
    { limit: 30, outlook: 'quiet', signal: 'Órbita exterior' },
    { limit: 50, outlook: 'whisper', signal: 'Desvío astral' },
    { limit: 70, outlook: 'near', signal: 'Rumbo a Tosico' },
    { limit: 101, outlook: 'bright', signal: 'Órbita de aproximación' }
  ];
  let section = null, timer = null;

  function dayKey(now) {
    const parts = Object.fromEntries(madridDate.formatToParts(new Date(now)).map(part => [part.type, part.value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  }
  function forecast(now = currentTime()) {
    const trip = voyage();
    if (trip) return [{iso: trip.day, signal: trip.signal}];
    // UTC here represents a civil date, so moving one day also works across
    // month/year and daylight-saving boundaries without skipping a day.
    const firstDay = Date.parse(activeDay(now) + 'T00:00:00Z');
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(firstDay + index * 86400000), iso = date.toISOString().slice(0, 10);
      const dayNumber = Math.floor(date.getTime() / 86400000);
      const weekend = [0, 6].includes(date.getUTCDay());
      // Planned windows take priority; other post-visit dates keep a quiet signal.
      const chance = root.CastoriVacaRadar?.surge?.(iso) ? 100 : root.CastoriVacaRadar?.quietChance?.(iso) ?? visitSignals[iso] ?? (iso >= '2026-11-14'
        ? (dayNumber * 17 % 21 + 21) % 21
        : (22 + (dayNumber * 17 % 33 + 33) % 33 + (weekend ? 10 : 0)));
      const orbit = orbits.find(item => chance < item.limit);
      return { iso, weekday: index === 0 ? 'Hoy' : weekday.format(date).replace('.', ''), dateLabel: shortDate.format(date).replace('.', ''), chance, signal: orbit.signal, outlook: orbit.outlook };
    });
  }
  function forecastBody(days) {
    return root.CastoriVacaRadar.render(days);
  }
  function renderForecast(now) {
    if (visiting(now)) return `<section class="vaca-forecast" data-vaca-forecast data-forecast-day="${dayKey(now)}" hidden></section>`;
    const days = forecast(now);
    return `<section class="vaca-forecast" data-vaca-forecast data-forecast-day="${days[0].iso}" aria-labelledby="vaca-forecast-title">${forecastBody(days)}</section>`;
  }
  function remaining(now = currentTime()) {
    const total = Math.max(0, Math.ceil((DEADLINE - now) / 1000));
    return { closed: now >= DEADLINE, days: Math.floor(total / 86400), hours: Math.floor(total / 3600) % 24, minutes: Math.floor(total / 60) % 60, seconds: total % 60 };
  }
  const pad = value => String(value).padStart(2, '0');
  const heading = closed => closed ? '¡Primer aprobado navideño!' : 'La Vaca está puntuando la decoración navideña';
  const copy = closed => closed
    ? '5,1 sobre 10. ¡Es el primer año que Casa Tosico aprueba la decoración navideña! La Vaca está MUUUUUUUUY contenta.'
    : 'La casa ya está decorada y cada detalle cuenta. Aún tienes tiempo para hacer modificaciones.';
  const thought = closed => (closed ? ['✦', '♥', '✦'] : ['?', '?', '?']).map(symbol => `<span>${symbol}</span>`).join('');
  const kicker = closed => closed ? 'EL VEREDICTO DE LA VACA' : 'EL JURADO DE CASA TOSICO';
  const reviewDate = closed => `${closed ? 'VEREDICTO NAVIDEÑO' : 'CIERRE DE LA EVALUACIÓN'}<time datetime="2026-12-01T00:00:00+01:00">1 de diciembre</time>`;
  const verdict = closed => closed ? '<strong>¡5,1 · APROBADO!</strong><br>El primero de la casa.<br>¡Esto se celebra, muuu!' : '';
  function rating(closed) {
    return `<div class="decoration-review-rating-heading"><span>Termómetro navideño</span><strong aria-label="${closed ? 'Puntuación: 5,1 sobre 10' : 'Puntuación pendiente'}">${closed ? '5,1' : '—'} <small>/ 10</small></strong></div>
      <div class="decoration-review-thermometer" ${closed ? 'role="meter" aria-label="Puntuación de la decoración navideña" aria-valuemin="0" aria-valuemax="10" aria-valuenow="5.1" aria-valuetext="5,1 sobre 10: aprobado" style="--decoration-review-fill:51%"' : 'aria-hidden="true"'}><span class="decoration-review-mercury"></span><span class="decoration-review-bulb"></span></div>
      ${closed ? `<p class="decoration-review-rating-note"><span class="decoration-review-pass">¡APROBADO!</span><span>Primer aprobado navideño de la casa</span></p>
        <div class="decoration-review-celebration"><p>LA VACA NO DISIMULA</p><blockquote>«El camino de mesa y esa guirnalda, las “preciosas”, las velas LED, las luces del dormitorio y los cascabeles… ¡Muuu, qué casa! Iba a dar el veredicto muy seria. Se me ha escapado un mugido de alegría.»</blockquote></div>`
        : `<p class="decoration-review-rating-note"><span class="decoration-review-deliberation">Deliberando<span class="decoration-review-thinking-dots" aria-hidden="true"><i></i><i></i><i></i></span></span><span>Puntuación pendiente de la Vaca</span></p>${root.CastoriDecorationComments?.render() || ''}`}`;
  }

  function render(now = currentTime()) {
    if (now >= END) return '';
    const value = remaining(now);
    return `<section class="decoration-review${value.closed ? ' decoration-review-closed' : ''}" data-decoration-review aria-labelledby="decoration-review-title">
      <svg class="decoration-review-sprig" viewBox="0 0 180 130" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-linecap="round"><path d="M180 8C131 23 89 56 22 113" stroke-width="2"/><path d="m145 21-32-9m30 10-11 32m-12-18-34-8m33 9-9 33m-15-20-34-6m33 8-7 34m-15-19-32-5m30 7-4 32m-15-18-26-2m25 4-3 25"/></g><g fill="#d87c76"><circle cx="96" cy="46" r="4"/><circle cx="105" cy="48" r="3"/><circle cx="99" cy="55" r="3.5"/></g></svg>
      <div class="decoration-review-main">
        <div class="decoration-review-intro">
          <div class="decoration-review-juror" aria-hidden="true">
            <span class="decoration-review-thought">${thought(value.closed)}</span>
            <img class="decoration-review-portrait" src="assets/vaca-v2.png" alt="" width="88" height="104">
          </div>
          <div class="decoration-review-copy"><p class="decoration-review-kicker">${kicker(value.closed)}</p><h2 id="decoration-review-title">${heading(value.closed)}</h2><p data-decoration-review-copy>${copy(value.closed)}</p></div>
        </div>
        <div class="decoration-review-rating">${rating(value.closed)}</div>
      </div>
      <div class="decoration-review-deadline"><p class="decoration-review-date">${reviewDate(value.closed)}</p>
        <div class="decoration-review-clock" role="timer" aria-live="off" aria-label="Tiempo para modificar la decoración antes del 1 de diciembre"${value.closed ? ' hidden' : ''}>${units.map(([key, label]) => `<div class="decoration-review-unit"><span data-decoration-review-unit="${key}">${pad(value[key])}</span><span class="decoration-review-label">${label}</span></div>`).join('')}</div>
        <p class="decoration-review-verdict"${value.closed ? '' : ' hidden'}>${verdict(value.closed)}</p>
      </div>
      ${renderForecast(now)}
      <span class="decoration-review-announcement" role="status" aria-live="polite"></span>
    </section>`;
  }

  function pause() { if (timer !== null) clearTimeout(timer); timer = null; }
  function unmount() {
    pause();
    root.CastoriDecorationComments?.unmount();
    root.CastoriVacaRadar?.unmount();
    if (section) {
      section.ownerDocument.removeEventListener('visibilitychange', refresh);
      section.ownerDocument.removeEventListener('castori:seasonchange', refresh);
    }
    section = null;
  }
  function refresh() {
    pause();
    if (!section?.isConnected) { unmount(); return; }
    const now = currentTime();
    if (now >= END) { section.hidden = true; unmount(); return; }
    const weather = section.querySelector('[data-vaca-forecast]');
    const today = activeDay(now);
    if (visiting(now)) {
      if (!weather.hidden || weather.innerHTML) {
        root.CastoriVacaRadar?.unmount();
        weather.innerHTML = '';
      }
      weather.hidden = true;
      weather.removeAttribute('aria-labelledby');
      weather.setAttribute('data-forecast-day', today);
    } else {
      if (weather.hidden || weather.getAttribute('data-forecast-day') !== today ||
          (weather.getAttribute('data-radar-return') || '') !== (voyage()?.phase || '') ||
          (weather.getAttribute('data-radar-anomaly')==='true') !== !!root.CastoriVacaRadar?.surge?.(today)) {
        root.CastoriVacaRadar?.unmount();
        weather.innerHTML = forecastBody(forecast(now));
        weather.setAttribute('data-forecast-day', today);
        weather.setAttribute('aria-labelledby', 'vaca-forecast-title');
        weather.hidden = false;
        root.CastoriVacaRadar?.mount(weather);
      }
      root.CastoriVacaRadar?.refresh();
    }
    const value = remaining(now);
    const wasClosed = section.classList.contains('decoration-review-closed');
    section.classList.toggle('decoration-review-closed', value.closed);
    section.querySelector('.decoration-review-clock').hidden = value.closed;
    section.querySelector('.decoration-review-verdict').hidden = !value.closed;
    if (wasClosed !== value.closed) {
      root.CastoriDecorationComments?.unmount();
      section.querySelector('#decoration-review-title').textContent = heading(value.closed);
      section.querySelector('[data-decoration-review-copy]').textContent = copy(value.closed);
      section.querySelector('.decoration-review-kicker').textContent = kicker(value.closed);
      section.querySelector('.decoration-review-thought').innerHTML = thought(value.closed);
      section.querySelector('.decoration-review-rating').innerHTML = rating(value.closed);
      section.querySelector('.decoration-review-date').innerHTML = reviewDate(value.closed);
      section.querySelector('.decoration-review-verdict').innerHTML = verdict(value.closed);
      if (!value.closed) root.CastoriDecorationComments?.mount(section.querySelector('[data-decoration-comments]'));
      section.querySelector('.decoration-review-announcement').textContent = value.closed ? 'Veredicto de la Vaca: 5,1 sobre 10. ¡Primer aprobado navideño de Casa Tosico! La Vaca está MUUUUUUUUY contenta.' : '';
    }
    for (const [key] of units) {
      const node = section.querySelector(`[data-decoration-review-unit="${key}"]`);
      const text = pad(value[key]);
      if (node.textContent !== text) node.textContent = text;
    }
    if (section.ownerDocument.visibilityState !== 'hidden') {
      const visitBoundary = now < VISIT_START ? VISIT_START : now < VISIT_END ? VISIT_END : null;
      const interval = value.closed ? 60000 : Math.min(1000, DEADLINE - now);
      timer = setTimeout(refresh, Math.max(1, Math.min(interval, visitBoundary === null ? interval : visitBoundary - now)));
    }
  }
  function mount(node) {
    unmount();
    section = node;
    if (!section) return;
    if (!remaining().closed) root.CastoriDecorationComments?.mount(section.querySelector('[data-decoration-comments]'));
    section.ownerDocument.addEventListener('visibilitychange', refresh);
    section.ownerDocument.addEventListener('castori:seasonchange', refresh);
    if (!visiting(currentTime())) root.CastoriVacaRadar?.mount(section.querySelector('[data-vaca-forecast]'));
    refresh();
  }
  root.CastoriDecorationReview = { render, mount, unmount, remaining, forecast };
})(typeof window === 'undefined' ? globalThis : window);
