/* A short transmission from the Mugidora. One animation clock keeps the
   camera, instruments, crew and sound cues in sync, even after a pause. */
(function (root) {
  'use strict';
  const doc = root.document;
  const shots = [
    {duration:3100, title:'¡Anomalía en el radar!', line:'«¿Un porcentaje tan bajito? ¡Eso es lo que me queda de freno!»', cues:[[250,'glitch'],[1600,'vaca'],[2490,'glitch']]},
    {duration:3300, title:'¡La Vaca cae en picado!', line:'«¡MUUU! ¡Patita, esta estrella tiene turbo!»', cues:[[80,'moo'],[1690,'bells']]},
    {duration:3350, title:'¡Patitos, haced de paracaídas!', line:'«¡CUAC! ¡Que somos de goma!»', cues:[[40,'quack'],[800,'quack'],[1790,'glitch'],[2450,'quack']]},
    {duration:4050, title:'Todo bajo control, Patita.', line:'«Ya vuelo derechita. ¿Ves esa estrella sobre Casa Tosico? Te mando un muuuubesito desde aquí.»', cues:[[90,'bells'],[2400,'moo']]}
  ];
  const TAU = Math.PI * 2;
  const clamp = t => Math.max(0, Math.min(1, t));
  const smooth = t => clamp(t)**2 * (3 - 2*clamp(t));
  const fraction = t => t-Math.floor(t);
  const scatter = i => fraction(Math.sin(i * 83.31 + 1.87) * 7236.147);
  const ducks = ['gorro','duende','castori','mimosuga','corte','salchicher','dulcimiel','vaca'];

  function projector(canvas, redraw) {
    const c = canvas.getContext('2d', {alpha:false});
    if (!c) return null;
    const source = file => {
      const img = new Image();
      img.onload = redraw;
      img.src = 'assets/' + file;
      return img;
    };
    const cow = source('vaca-vigia.svg');
    const sky = source('vaca-arrival-highway.webp');
    const flock = ducks.map(name => source('anunciador-' + name + '.webp'));
    const stars = Array.from({length:155}, (_,i) => ({
      x:scatter(4*i), y:scatter(4*i+1), z:scatter(4*i+2), color:['#fff4c9','#adffe9','#eacab6','#fbd5ff'][i%4]
    }));
    let w, h, unit;
    function resize() {
      const dpr = Math.min(2, root.devicePixelRatio || 1);
      w = canvas.clientWidth; h = canvas.clientHeight; unit = Math.min(w,h);
      canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr);
      c.setTransform(dpr,0,0,dpr,0,0);
    }
    function circle(x,y,r,fill,stroke,width=1) {
      c.beginPath(); c.arc(x,y,r,0,TAU);
      if (fill) { c.fillStyle=fill; c.fill(); }
      if (stroke) { c.lineWidth=width; c.strokeStyle=stroke; c.stroke(); }
    }
    function glow(x,y,r,tint) {
      const g = c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,tint); g.addColorStop(1,tint.slice(0,7)+'00');
      c.fillStyle=g; c.fillRect(x-r,y-r,r*2,r*2);
    }
    function write(text,x,y,size,color,weight=650) {
      c.textAlign='center'; c.textBaseline='middle';
      c.font=weight+' '+size+'px ui-monospace,Menlo,Consolas,monospace';
      c.fillStyle=color; c.fillText(text,x,y);
    }
    function sprite(image,x,y,size,angle=0) {
      if (!image.complete || !image.naturalWidth) return;
      const height=size*image.naturalHeight/image.naturalWidth;
      c.save(); c.translate(x,y); c.rotate(angle);
      c.drawImage(image,-size/2,-height/2,size,height);
      c.restore();
    }
    function star(x,y,r,ratio,points,angle,fill) {
      c.beginPath();
      for (let n=0;n<points*2;n++) {
        const a=angle+n*Math.PI/points, d=n%2?r*ratio:r;
        c.lineTo(x+d*Math.cos(a),y+d*Math.sin(a));
      }
      c.closePath(); c.fillStyle=fill; c.fill();
    }
    function scanlines(t,noise) {
      c.fillStyle='#061d2740';
      for (let y=0;y<h;y+=4) c.fillRect(0,y,w,1);
      if (noise<=0) return;
      c.save();
      const dpr=canvas.width/w;
      for(let i=0;i<5;i++){
        const key=Math.floor(t*13)*7+i;
        const y=scatter(key)*h*.9, height=h*(.006+.07*scatter(key+38));
        const dx=(scatter(key+5)-.5)*unit*.105*noise;
        c.drawImage(canvas,0,y*dpr,canvas.width,height*dpr,dx,y,w,height);
        c.fillStyle=i%2?'#80fff521':'#ec457c22'; c.fillRect(0,y,w,height);
      }
      c.restore();
    }
    function instruments(t,still) {
      const r=unit*.425;
      c.save(); c.translate(w*.5,h*.48);
      c.fillStyle='#041922'; c.fillRect(-w,-h,2*w,2*h);
      glow(0,0,r*1.65,'#117263');
      c.strokeStyle='#95efdf1e'; c.lineWidth=1; c.beginPath();
      for(let i=-16;i<=16;i++){
        const s=i*r/6;
        c.moveTo(s,-h); c.lineTo(s,h); c.moveTo(-w,s); c.lineTo(w,s);
      }
      c.stroke();
      for(let i=1;i<=4;i++)circle(0,0,r*i/4,null,'#76edc789');
      for(let i=0;i<120;i++){
        c.rotate(TAU/120); c.fillStyle=i%10?'#8beacf75':'#ffe19f';
        c.fillRect(-.65,r*1.018,1.3,r*(i%10?.025:.075));
      }
      const sweep=-Math.PI*.8+t*4.8;
      c.save(); c.rotate(sweep);
      for(let i=0;i<28;i++){
        c.beginPath(); c.moveTo(0,0); c.arc(0,0,r,-.042,0); c.closePath();
        c.fillStyle='rgba(102,253,198,'+(.34-i*.012)+')'; c.fill();
        if(!i){c.fillStyle='#c1ffe4'; c.fillRect(0,-1,r,2);}
        c.rotate(-.04);
      }
      c.restore();
      const u=clamp(t/3.1), textSize=Math.max(11,unit*.032);
      for(let i=0;i<29;i++){
        const a=i*2.4+u*.36, dist=(.5+.45*scatter(i))*r, x=Math.cos(a)*dist, y=Math.sin(a)*dist;
        if(Math.abs(y)<r*.54)continue;
        c.save();c.globalAlpha=.35+.65*clamp(1-fraction((sweep-a)/TAU)*1.8);
        if(i%3===0) sprite(flock[i%8],x,y,r*.2,.2*Math.sin(i+t));
        else {circle(x,y,2.4,'#ffb490');circle(x,y,5,null,'#ffb49080');}
        c.restore();
      }
      const values=['3','3','3','3','25','79','100','260','999','¡MU!','∞'];
      const value=values[still?values.length-1:Math.min(values.length-1,Math.floor(t*4.6))];
      const gold=value==='∞'?'#ffcd79':'#ddfff2';
      c.fillStyle='#031d26ed';c.fillRect(-w,-r*.48,w*2,r*.96);
      c.fillStyle='#baf9d55c';for(const y of [-.48,.48])c.fillRect(-w,r*y,w*2,1);
      write('PROBABILIDAD DE VISITA',0,-r*.30,textSize,gold);
      write(value+'%',0,.095*r,r*(value.length>2?.415:.52),gold,760);
      c.restore();
      scanlines(t,still?0:Math.max(0,1-Math.abs(t-1.08)*5,1-Math.abs(t-2.26)*4,1-Math.abs(t-3.1)*7));
    }

    function firmament(t) {
      const g=c.createLinearGradient(0,0,w*.35,h);
      g.addColorStop(0,'#1f163f'); g.addColorStop(.52,'#133359'); g.addColorStop(.84,'#1a5b74'); g.addColorStop(1,'#65566e');
      c.fillStyle=g; c.fillRect(0,0,w,h);
      glow(w*.2,h*.2,unit*.56,'#a4527d58');
      glow(w*.79,h*.76,unit*.7,'#32fed531');
      for(const s of stars){
        const depth=.12+1.6*s.z**2;
        const x=fraction(s.x+.17*t*depth)*w, y=fraction(s.y-t*.57*depth)*h;
        c.fillStyle=s.color; c.globalAlpha=.24+s.z*.59;
        c.beginPath(); c.moveTo(x,y); c.lineTo(x+1.6*s.z,y+.5);
        c.lineTo(x+depth*depth*unit*.022,y-depth*depth*unit*.058); c.fill();
      }
      c.globalAlpha=1;
      const ladder=unit*.05;
      for(let i=-1;i<Math.ceil(h/ladder)+1;i++){
        const y=i*ladder-fraction(t*6)*ladder, n=i+Math.floor(t*6);
        c.fillStyle=n%5?'#bce3ff7a':'#ffe39e'; const len=unit*(n%5?.016:.036);
        c.fillRect(w*.044,y,len,1);c.fillRect(w*.956-len,y,len,1);
      }
    }

    // The camera follows a star in accelerated descent, then pulls back as
    // the ducks catch it. Sample the same path for each point of the wake.
    function flight(t) {
      const p=clamp(t/3.3), brake=clamp((t-3.3)/3.35);
      return {
        x:w*(.72-.24*p-.092*Math.sin(p*5)-.095*brake),
        y:h*(.14+.48*p*p+.13*Math.sin(p*3.1)-.14*brake+.016*Math.sin(t*5)),
        size:unit*(.064+.146*smooth(p*1.35)-.035*brake)
      };
    }
    function comet(t) {
      const {x,y,size:r}=flight(t);
      const tilt=.25*Math.sin(t*3)-.19;
      for(let i=0;i<70;i++){
        const u=(70-i)/70, past=flight(t-u*.81);
        const x0=past.x+r*(u*.79+(scatter(i)-.5)*.8*u), y0=past.y-r*2.9*u;
        c.globalAlpha=.68*(1-u);
        if(i%2)star(x0,y0,r*.075*scatter(i+92),.28,4,.28,'#ffe19e');
        else circle(x0,y0,r*.013,'#fff6b8');
      }
      c.globalAlpha=1;
      const trail=c.createLinearGradient(x,y-3.4*r,x,y);
      trail.addColorStop(0,'#ffcb5400');trail.addColorStop(.74,'#ffb33cb0');trail.addColorStop(1,'#fff6aa');
      c.fillStyle=trail; c.beginPath();c.moveTo(x-r*.5,y);
      c.quadraticCurveTo(x,y-r*1.4,x+r*1.2,y-r*4.8);
      c.quadraticCurveTo(x+r*.51,y-r*1.38,x+r*.57,y);c.fill();
      glow(x,y,r*1.86,'#ffab3ab2');
      c.save();c.translate(x,y);c.rotate(tilt);
      // The wind lifts the hem behind the rider. The front hooves hold
      // the two side points of the star as it rolls into the turn.
      c.save(); c.scale(r,r);
      const gust=Math.sin(t*8)*.075;
      c.lineWidth=.035;c.fillStyle='#be274b';c.strokeStyle='#ffcb74';
      c.beginPath();c.moveTo(-.39,-.30);
      c.quadraticCurveTo(-.76,-.22,-1.07,-.63+gust);
      c.quadraticCurveTo(-1.04,-.20,-.73,.12+gust);
      c.quadraticCurveTo(.12,.79,.78,.05);
      c.quadraticCurveTo(.66,-.32+gust,.31,-.40);
      c.closePath();c.fill();c.stroke();
      c.fillStyle='#ffebc1';c.strokeStyle='#5e3536';
      c.beginPath();c.moveTo(-.28,-.24);
      c.bezierCurveTo(-.64,-.10,-.62,.31,-.53,.39);
      c.lineTo(.53,.39);c.bezierCurveTo(.61,.20,.59,-.09,.30,-.24);
      c.closePath();c.fill();c.stroke();
      c.restore();
      sprite(cow,0,-.76*r,1.62*r,.13*Math.sin(t*5));
      const gold=c.createLinearGradient(0,0,0,1.15*r);
      gold.addColorStop(0,'#fff6ad');gold.addColorStop(.48,'#ffd265');gold.addColorStop(1,'#e78428');
      star(0,.68*r,.86*r,.55,5,-Math.PI/2,'#ac491c');
      star(0,.62*r,.86*r,.55,5,-Math.PI/2,'#fffddd');
      star(0,.62*r,.79*r,.55,5,-Math.PI/2,gold);
      star(0,.62*r,.4*r,.33,4,-Math.PI/2,'#fffedf');
      for(const dir of [-1,1]){
        circle(r*dir*.51,r*.31,r*.128,'#ffedd4','#552d31',r*.022);
        circle(r*dir*.51,r*.354,r*.096,'#733731');
      }
      c.restore();
    }

    function stampede(t,front) {
      const u=clamp((t-3.3)/3.35), count=front?7:19;
      for(let i=0;i<count;i++){
        const k=i+(front?25:0);
        const fall=smooth((u-scatter(k)*.29)/.37);
        const theta=TAU*i/count+.8*u+(front?0:.31);
        const ring=(front?.98:.71)+scatter(k+14)*.2;
        const x=w*(.5+.48*Math.cos(theta)*ring);
        const y=h*(.51+.45*Math.sin(theta)*ring-1.35*(1-fall));
        const size=unit*(front?.22+scatter(k+35)*.12:.088+scatter(k+38)*.116);
        const spin=(1-fall)*Math.PI*2*(k%2?1:-1)+.27*Math.sin(theta+t*3);
        sprite(flock[k%flock.length],x,y+Math.sin(k*7+t*4)*size*.047,size,spin);
      }
    }

    function farewell(t) {
      if(sky.complete && sky.naturalWidth){
        const width=Math.max(w,h*sky.naturalWidth/sky.naturalHeight), height=width*sky.naturalHeight/sky.naturalWidth;
        c.drawImage(sky,(w-width)*.67,(h-height)*.34,width,height);
      }else{
        firmament(6.65); comet(6.65);
      }
      for(const s of stars.slice(0,51)){
        const k=.5+.5*Math.cos(t*2.2+s.z*14), size=unit*(.001+.014*k*k);
        star(w*s.x,h*fraction(s.y-t*.04*s.z),size,.25,4,.4*t,'#fff5c9');
      }
      const up=smooth((t-.47)*1.4);
      sprite(flock[7],w*.15,h+unit*(.16-up*.27),unit*.315,.29+.065*Math.sin(t*4));
    }
    function draw(index,ms,still) {
      if(!unit)return;
      const t=ms/1000;
      if(index===0)instruments(t,still);
      else if(index===3)farewell(t);
      else{
        const time=t+(index===2?3.3:0);
        firmament(time);
        if(index===2)stampede(time,false);
        comet(time);
        if(index===2)stampede(time,true);
        if(!still && (index===1 && t<.24 || index===2 && Math.abs(t-1.79)<.19)) scanlines(t,1);
      }
    }
    return {resize,draw};
  }

  function show({reduced=false,done}) {
    const dialog=doc.createElement('dialog');
    if(!dialog.showModal)return null;
    const motion=root.matchMedia?.('(prefers-reduced-motion: reduce)');
    reduced=!!(reduced||motion?.matches);
    dialog.className='rmc-film pc-film';
    dialog.setAttribute('aria-labelledby','pc-title');
    dialog.setAttribute('aria-describedby','pc-line');
    dialog.innerHTML='<div class="rmc-cinema"><header><span>✦ Radar de pezuñas</span>'+
      '<button type="button" data-rmc-skip autofocus>Saltar</button></header>'+
      '<div class="pc-stage" aria-hidden="true"><canvas></canvas><div class="rmc-progress">'+
      shots.map(()=>'<i></i>').join('')+'</div></div>'+
      '<section aria-live="polite" aria-atomic="true"><h2 id="pc-title"></h2><p id="pc-line"></p></section>'+
      '<footer><button type="button" data-rmc-audio>Silenciar</button>'+
      '<button type="button" data-rmc-pause>Pausar</button><button type="button" data-rmc-next>Siguiente</button></footer></div>';
    const get=selector=>dialog.querySelector(selector);
    const skip=get('[data-rmc-skip]'),pause=get('[data-rmc-pause]'),next=get('[data-rmc-next]'),audio=get('[data-rmc-audio]');
    const bars=dialog.querySelectorAll('.rmc-progress i');
    let index=0,ended=false,paused=reduced,elapsed=0,last=0,cue=0,frame=null;
    const player=projector(get('canvas'),redraw);
    if(!player)return null;
    const allowed=!!root.CastoriSound?.enabled?.();
    // A cold notification tap may open the film before Web Audio has a gesture.
    let sound=allowed && root.CastoriSound.primed?.()!==false;
    audio.hidden=!allowed||reduced;
    audio.textContent=sound?'Silenciar':'Sonido';
    audio.setAttribute('aria-pressed',String(sound));
    function redraw(){
      if(ended||!dialog.open)return;
      const duration=shots[index].duration;
      player.draw(index,reduced?duration*.76:elapsed,reduced);
      bars[index].style.transform='scaleX('+(reduced?1:clamp(elapsed/duration))+')';
    }
    function resize(){
      if(ended)return;
      player.resize();redraw();
    }
    function finish(toRadar=true){
      if(ended)return;
      ended=true;
      root.cancelAnimationFrame(frame);
      motion?.removeEventListener?.('change',reduce);
      root.removeEventListener('resize',resize);
      doc.removeEventListener('visibilitychange',visibility);
      if(dialog.open)dialog.close();
      dialog.remove();done(toRadar);
    }
    function visibility(){if(doc.hidden)finish(false);}
    function tick(stamp){
      if(ended||paused||doc.hidden)return;
      if(last)elapsed+=Math.min(stamp-last,140);
      last=stamp;
      const shot=shots[index];
      while(cue<shot.cues.length && shot.cues[cue][0]<=elapsed){
        if(sound)root.CastoriSound?.cue(shot.cues[cue][1]);
        cue++;
      }
      if(elapsed>=shot.duration){advance();return;}
      redraw();
      frame=root.requestAnimationFrame(tick);
    }
    function transport(){
      root.cancelAnimationFrame(frame);last=0;
      pause.hidden=reduced;
      pause.textContent=paused?'Continuar':'Pausar';
      if(!paused)frame=root.requestAnimationFrame(tick);
    }
    function go(){
      const shot=shots[index];
      dialog.dataset.shot=String(index);
      elapsed=cue=0;
      get('#pc-title').textContent=shot.title;
      get('#pc-line').textContent=shot.line;
      next.textContent=index===shots.length-1?'Ir al radar':'Siguiente';
      skip.textContent=index===shots.length-1?'Cerrar':'Saltar';
      bars.forEach((bar,i)=>bar.style.transform='scaleX('+(i<index?1:0)+')');
      transport();resize();
    }
    function advance(){if(index===shots.length-1)finish();else{index++;go();}}
    function reduce(e){if(e.matches){reduced=paused=true;audio.hidden=true;transport();redraw();}}
    next.onclick=advance;
    skip.onclick=()=>finish();
    pause.onclick=()=>{paused=!paused;transport();};
    audio.onclick=event=>{
      sound=!sound;audio.setAttribute('aria-pressed',String(sound));audio.textContent=sound?'Silenciar':'Sonido';
      if(sound)root.CastoriSound?.startFilm?.(event);
      else root.CastoriSound?.stop?.();
    };
    dialog.oncancel=e=>{e.preventDefault();finish();};
    dialog.onclose=()=>finish();
    doc.body.append(dialog);
    try{dialog.showModal();}catch{dialog.remove();return null;}
    root.addEventListener('resize',resize);
    doc.addEventListener('visibilitychange',visibility);
    motion?.addEventListener?.('change',reduce);
    go();
    return {finish};
  }

  root.CastoriPicado={show};
})(typeof window==='undefined'?globalThis:window);
