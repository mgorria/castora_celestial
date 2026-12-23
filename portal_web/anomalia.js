/* A short, server-timed radio storm. No normal scene, daily edition or claim is consumed. */
(function (root) {
  'use strict';
  const doc = root.document;
  const flock = ['gorro','duende','castori','mimosuga','corte','vaca','salchicher','dulcimiel'];
  const routes = ['home','map','conversations','library','memories','vaca'];
  const stations = ['¡Cuac!','¿Me copiáis?','¡Más patos!','¿Quién pilota?','¡Patita a la vista!','¡Tira de la cuerda!'];
  let ctx, loop, trigger, end, sound, layer, last = -Infinity, tookOff = false, previous = -1;
  const active = () => ctx.mode()==='live' && !!root.CastoriAnomalia && doc.body.dataset.access==='open';
  const image = (name,cls='',style='') => '<img alt="" class="'+cls+'" draggable="false" style="'+style+'" src="assets/anunciador-'+name+'.webp">';
  function poster() {
    return `<section class="ao-alert" aria-labelledby="ao-title">
      <div class="ao-picture" aria-hidden="true">
        <img class="ao-cockpit" alt="" fetchpriority="high" src="assets/radar-infinito.webp">
        <div class="ao-glass"></div>
        <div class="ao-target"><i></i><i></i><i></i></div>
        ${image('duende','ao-elf')}${image('gorro','ao-cap')}
      </div>
      <div class="ao-brief">
        <div class="ao-live"><span></span> Anomalía en el radar</div>
        <h1 id="ao-title">¡Patita, <em>mira arriba!</em></h1>
        <p>La Vaca cae en picado hacia Casa Tosico. ¡Los Patitos Anunciadores han tomado los mandos!</p>
        <button type="button" class="ao-listen" data-ao-open>
          <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6" stroke-dasharray="27 11"/><path d="M12 12 19 5"/><circle cx="12" cy="12" r="1.75" fill="currentColor"/></svg>
          Abrir el radar
        </button>
      </div>
    </section>`;
  }
  function openRadar() {
    if (ctx.mode()!=='live' || ctx.view()!=='home' || doc.hidden || doc.body.dataset.access!=='open')return;
    const panel=doc.querySelector('details.cc-review');
    if(!panel || !panel.querySelector('[data-vaca-forecast]'))return;
    stopWave();
    if (!panel.open) panel.open=true;
    else if (!doc.querySelector('dialog[open]')) panel.querySelector('[data-vaca-forecast]').scrollIntoView?.({block:'start'});
  }
  function canPlay() {
    if (!active() || doc.hidden || !ctx.motion() || !routes.includes(ctx.view())
        || doc.body.classList.contains('rmc-showing')
        || doc.activeElement?.matches('input, textarea, select, [contenteditable]')
        || doc.querySelector('.sidebar.open, dialog[open]:not(#modal), .pa-layer:not(.ao-wave), [data-radar-paused="true"][data-user-paused="true"]')) return false;
    const modal=doc.querySelector('#modal[open]');
    return !modal || (!!modal.querySelector('.vl-talk,.vl-paper') && !!root.HTMLElement?.prototype.showPopover);
  }
  function stopWave() {
    clearTimeout(end); clearTimeout(sound);
    layer?.remove(); layer=null;
    doc.body.removeAttribute('data-ao-noise');
  }
  function wave() {
    if (!canPlay() || layer || Date.now()-last<4600)return;
    const style=previous<0 ? 0 : (previous+1+Math.floor(Math.random()*3))%4;
    previous=style;
    const seq=flock.slice(), count=[6,9,4,8][style];
    for(let i=seq.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [seq[i],seq[j]]=[seq[j],seq[i]];
    }
    const ducks=Array.from({length:count},(_,i)=>{
      const x=style===0 ? (i%3)*38+12 : (i+.5)*100/count;
      const scale=style===2 && !i ? 1 : .68+.41*Math.random();
      return image(seq[i%seq.length],'ao-duck',
        '--i:'+i+';--x:'+x+'%;--y:'+(i*19+5)+'%;--size:'+scale+';--tilt:'+(Math.round(Math.random()*45)-22)+'deg');
    }).join('');
    const noise=doc.createElement('div');
    noise.setAttribute('aria-hidden','true');
    noise.className='pa-layer ao-wave ao-wave-'+style;
    noise.innerHTML='<div class="pa-grain"></div><div class="ao-split"></div><div class="ao-fleet">'+ducks+
      '</div><span class="ao-code">'+stations[Math.floor(Math.random()*stations.length)]+'</span>';
    layer=noise;doc.body.append(noise);
    if(noise.showPopover) {
      noise.setAttribute('popover','manual');
      try {noise.showPopover();} catch {stopWave();return;}
    }
    last=Date.now();tookOff=true;
    doc.body.setAttribute('data-ao-noise',style);
    root.CastoriSound?.cue('glitch');
    sound=setTimeout(()=>{if(canPlay())root.CastoriSound?.cue('quack');},350);
    end=setTimeout(stopWave,[1860,2050,1800,2150][style]);
  }
  function after(delay){
    clearTimeout(trigger);
    trigger=setTimeout(wave,delay);
  }
  function beat() {
    if(!active() || doc.hidden)return;
    if(canPlay())wave();
    const aboard=!!doc.querySelector('.cc-review[open]');
    loop=setTimeout(beat, (aboard?7500:11500)+Math.floor(Math.random()*6500));
  }
  function clear(){
    clearTimeout(loop);clearTimeout(trigger);stopWave();
    doc.body.removeAttribute('data-ao-active');
  }
  function mount(){
    clear();
    if(!active() || doc.hidden)return;
    doc.body.setAttribute('data-ao-active','');
    if(!routes.includes(ctx.view()))return;
    loop=setTimeout(beat,tookOff ? 9200+Math.random()*4000 : 1850);
    if(tookOff)after(550);
  }
  function reading(kind) {
    if(active() && (kind==='paper'||kind==='talk'))after(780);
  }
  function init(context){
    ctx=context;
    doc.addEventListener('click',event=>{
      const b=event.target.closest?.('button');
      if(!b || b.disabled)return;
      if(b.hasAttribute('data-ao-open') && active()) {
        if(root.location.hash!=='#radar')root.history.pushState(null,'','#radar');
        openRadar();
      } else if (active() && b.hasAttribute('data-christmas-motion')) {
        stopWave();
      }
    });
    doc.addEventListener('toggle',event=>{
      if(!event.target.matches?.('details.cc-review') || !event.target.isConnected)return;
      stopWave();
      if(!event.target.open && root.location.hash==='#radar')root.history.replaceState(null,'','#inicio');
      else if(event.target.open && active())after(1100);
    },true);
    doc.addEventListener('castori:radar-turn',()=>{if(active())after(160);},true);
    doc.addEventListener('close',event=>{
      if(active() && event.target.matches?.('.pc-film'))after(1700);
    },true);
    doc.addEventListener('visibilitychange',()=>{
      if(doc.hidden)clear();
      else {
        mount();
        if(root.location.hash==='#radar'&&!doc.querySelector('.cc-review[open]'))openRadar();
      }
    });
    doc.addEventListener('pointerdown',stopWave,true);
    doc.addEventListener('keydown',stopWave,true);
    root.addEventListener('pagehide',clear);
    root.addEventListener('pageshow',event=>{if(event.persisted)mount();});
  }
  root.CastoriTormenta={init,mount,openRadar,clear,poster,reading};
})(typeof window==='undefined'?globalThis:window);
