(function(root) {
  'use strict';
  const outbound=[
    ['Una señal en el cielo','La Centralita dejó a la Vaca al mando del radar. Durante doce segundos.','vaca-arrival-highway.webp',3700],
    ['Una sola instrucción','«Patita, aquí pone NO TOCAR. ¿Tú crees que con la pezuña cuenta?»','radar-boton.webp',4400],
    ['Probabilidad de visita','«¡MUUU! ¡Que alguien sujete el porcentaje!»','',3500],
    ['Parte oficial de la Mugidora','«Ha sido la galleta. Yo estaba aquí, tranquilísima, vigilándola».','radar-infinito.webp',4900]
  ];
  const souvenir=[
    ['Las cuatro pezuñas de puntillas','«Patita, me puse un calcetín en cada pezuña. Hasta mi sombra iba de puntillas.»','vaca-arrival-departure.webp',4800],
    ['Una luz conocida','«Desde la autopista astral vi tantas estrellas que casi me paso de largo. Y entonces reconocí tu ventana.»','vaca-arrival-highway.webp',5600],
    ['La Vaca ya ha venido','«Los patitos tenían razón. El 19 de diciembre estuve en Casa Tosico. Y todavía me dura la sonrisa. Muuu.»','vaca-arrival-arrival.webp',6200]
  ];
  const meter=['25','26','43','66','99','100','101','250','888','9999','0','−7','MUUU','∞'];
  const doc=root.document;
  function show({reduced,arrived=false,done}) {
    const shots=arrived?souvenir:outbound;
    const dialog=doc.createElement('dialog');
    if(!dialog.showModal)return null;
    const motion=root.matchMedia?.('(prefers-reduced-motion: reduce)');
    let index=0,elapsed=0,last=0,frame=null,digit=-1,ended=false,paused=reduced;
    let audio=null, enabled=false;
    const stars=Array.from({length:42},(_,i)=>`<i style="--a:${i*137.5}deg;--r:${18+(i*13)%45}vmin;--d:${i%12*.08}s;--h:${i%3}"></i>`).join('');
    const picture=(src,i)=>src?`<img alt="" decoding="async" src="assets/${src}" class="rmc-still" data-art="${i}">`:'';
    dialog.className=arrived?'rmc-film rmc-memory':'rmc-film';
    dialog.setAttribute('aria-labelledby','rmc-title');
    dialog.setAttribute('aria-describedby','rmc-line');
    dialog.innerHTML=`<div class="rmc-cinema">
      <header><span>✦ &nbsp; ${arrived?'El viaje del 19 de diciembre':'El botón rojo'}</span><button type="button" data-rmc-skip autofocus>Saltar</button></header>
      <div class="rmc-screen" aria-hidden="true">
        ${shots.map((s,i)=>picture(s[2],i)).join('')}
        ${arrived?'':`<div class="rmc-reticle"><i></i><b></b></div>
        <div class="rmc-red"></div>
        <div class="rmc-gauge"><div class="rmc-wheel"></div><div class="rmc-needle"></div>
          <div class="rmc-counter"><span>PROBABILIDAD DE VISITA</span><strong>25</strong><small>%</small></div>
        </div>
        <div class="rmc-sparks">${stars}</div>`}
        <div class="rmc-progress">${shots.map(()=>'<i></i>').join('')}</div>
      </div>
      <section aria-live="polite" aria-atomic="true"><h2 id="rmc-title"></h2><p id="rmc-line"></p></section>
      <footer><button type="button" data-rmc-audio aria-pressed="false">Activar sonido</button>
        <button type="button" data-rmc-pause>Pausar</button><button type="button" data-rmc-next>Siguiente</button></footer>
    </div>`;
    const $=selector=>dialog.querySelector(selector);
    const skip=$('[data-rmc-skip]'), next=$('[data-rmc-next]'), pause=$('[data-rmc-pause]'), sound=$('[data-rmc-audio]');
    const counter=$('.rmc-counter strong'), bars=Array.from(dialog.querySelectorAll('.rmc-progress i'));
    const Audio=root.AudioContext||root.webkitAudioContext;
    sound.hidden=!Audio;
    function tone(hz,endHz,duration,offset=0,wave='sine'){
      if(!enabled || !audio || audio.state!=='running' || ended || doc.hidden)return;
      const at=audio.currentTime+offset;
      const note=audio.createOscillator(),gain=audio.createGain();note.type=wave;
      note.frequency.setValueAtTime(hz,at);note.frequency.exponentialRampToValueAtTime(endHz,at+duration);
      gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.055,at+.019);
      gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
      note.connect(gain);gain.connect(audio.destination);note.start(at);note.stop(at+duration+.02);
    }
    function score(){
      if(arrived){
        const note=[330,392,440][index];
        tone(note,note,1.3);tone(note*1.5,note*1.5,1.8,.65);
        return;
      }
      if(index===0){tone(196,293,.9);tone(880,870,.65,.3);tone(880,870,.7,1.5);}
      if(index===1){tone(392,392,.4);tone(494,494,.4,.32);tone(554,587,.9,.72);}
      if(index===2){tone(122,63,.33,0,'triangle');tone(160,1290,1.85,.16,'triangle');}
      if(index===3){tone(330,330,.3);tone(247,220,.5,.21);tone(164,81,1.12,.5,'triangle');tone(1318,1318,.95,1.7);}
    }
    function silence(){if(audio){audio.close().catch(()=>{});audio=null;}}
    async function playSound(){
      if(!enabled||ended||!Audio)return;
      try{
        const a=audio=new Audio();
        await a.resume();
        if(audio===a)score();
      }catch{silence();enabled=false;sound.textContent='Sin sonido';sound.setAttribute('aria-pressed','false');}
    }
    function finish(toRadar=true){
      if(ended)return;
      ended=true;root.cancelAnimationFrame(frame);silence();
      motion?.removeEventListener?.('change',reduce);
      if(dialog.open)dialog.close();
      dialog.remove();done(toRadar);
    }
    function draw(){
      if(ended)return;
      const [, , ,duration]=shots[index],t=Math.min(1,elapsed/duration);
      bars[index].style.transform=`scaleX(${reduced?1:t})`;
      if(!arrived && index===2){
        const n=reduced?meter.length-1:Math.min(meter.length-1,Math.floor(elapsed/169));
        if(digit!==n){
          digit=n;counter.textContent=meter[n];
          counter.dataset.wide=String(meter[n].length>3);
          dialog.dataset.burst=String(n===meter.length-1);
          $('.rmc-needle').style.transform=`rotate(${reduced?110:[-116,-110,-74,-33,0,9,37,75,97,131,-116,-139,89,119][n]}deg)`;
          if(!reduced){if(n===meter.length-1)tone(1200,1800,.5);else tone(280+42*n,330+43*n,.1);}
        }
      }
    }
    function tick(time){
      frame=null;if(ended||paused||doc.hidden)return;
      if(last)elapsed+=Math.min(160,time-last);
      last=time;draw();
      if(elapsed>=shots[index][3])advance();
      else frame=root.requestAnimationFrame(tick);
    }
    function transport(){
      root.cancelAnimationFrame(frame);last=0;
      dialog.classList.toggle('rmc-hold',paused);
      dialog.classList.toggle('rmc-reduced',reduced);
      pause.hidden=reduced;
      pause.textContent=paused?'Continuar':'Pausar';
      if(!paused)frame=root.requestAnimationFrame(tick);
    }
    function go(){
      const [title,line]=shots[index];
      elapsed=0;digit=-1;dialog.dataset.shot=String(index);dialog.dataset.burst='false';
      $('#rmc-title').textContent=title;
      $('#rmc-line').textContent=!arrived&&index===2&&reduced?'25 %, 9999 %, cero, infinito… '+line:line;
      next.textContent=index===shots.length-1?'Ir al radar':'Siguiente';
      skip.textContent=index===shots.length-1?'Cerrar':'Saltar';
      bars.forEach((bar,i)=>bar.style.transform=`scaleX(${i<index?1:0})`);
      draw();transport();
      if(enabled){silence();playSound();}
    }
    function advance(){if(index===shots.length-1)finish();else {index++;go();}}
    function reduce(e){if(e.matches){reduced=paused=true;silence();transport();draw();}}
    next.onclick=advance;
    pause.onclick=()=>{paused=!paused;transport();if(paused)silence();else if(enabled)playSound();};
    skip.onclick=()=>finish();
    sound.onclick=()=>{
      enabled=!enabled;sound.textContent=enabled?'Silenciar':'Activar sonido';
      sound.setAttribute('aria-pressed',String(enabled));
      if(enabled)playSound();else silence();
    };
    dialog.oncancel=e=>{e.preventDefault();finish();};
    dialog.onclose=()=>finish();
    doc.body.append(dialog);
    try{dialog.showModal();}catch{dialog.remove();return null;}
    motion?.addEventListener?.('change',reduce);
    go();
    return {finish};
  }
  root.CastoriRadarMovie={show};
})(typeof window === 'undefined' ? globalThis : window);
