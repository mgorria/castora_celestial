/* A Patita. A four-page story, with one clock for the actors and the sound. */
(function (root) {
  'use strict';
  const doc = root.document;
  const shots = [
    { duration:3700, title:'¿Todo entregado?', line:'La Vaca ya le había llevado sus regalos a Patita. Miró en el saco. Vacío…', cues:[[260,'bells'],[2100,'quack']] },
    { duration:4200, title:'«¡Cuac! ¡Te has dejado uno!»', line:'«En la Castora Celestial, en algún rincón del establo. ¡Y pone Patita!»', cues:[[50,'quack'],[1370,'bells']] },
    { duration:3500, title:'¡MUUU! ¡Media vuelta!', line:'«¡Ay, mis cuernos! ¡Voy a por él! Patito, sujétame el mapa.»', cues:[[120,'moo'],[2430,'quack']] },
    { duration:5000, title:'Palabra de Vaca', line:'«Patita, volveré a Casa Tosico con tu regalo. Y con un abrazo de esos que hacen sonar mi cencerro.»', cues:[[290,'bells'],[3450,'moo']] }
  ];
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const pop = x => 1 + (clamp(x) - 1) ** 2 * (2.7 * clamp(x) - 1);
  const tau = Math.PI * 2;
  const gold = '#ffdb87', cream = '#fff6cc', ink = '#4d1f38';

  function projector(canvas, redraw) {
    const c = canvas.getContext('2d', {alpha:false});
    if (!c) return null;
    function source(file) {
      const img = new Image();
      img.onload = redraw;
      img.src = 'assets/' + file;
      return img;
    }
    const cabin = source('radar-infinito.webp'), duck = source('anunciador-gorro.webp');
    const office = source('casa-madrugada.webp'), cow = source('vaca-vigia.svg');
    const portrait = source('vaca-arrival-departure.webp');
    const stars = Array.from({length:108}, (_,i) => ({
      x:(i * .618034) % 1, y:(.27 + i * .271828) % 1, size:1 + i % 4
    }));
    // Keep the action inside a central 440-unit square on narrow phones.
    let w, h, unit;
    function resize() {
      const dpr = Math.min(2, root.devicePixelRatio || 1);
      canvas.width = Math.round(canvas.clientWidth*dpr);
      canvas.height = Math.round(canvas.clientHeight*dpr);
      unit = Math.min(canvas.width/440, canvas.height/480);
      w = canvas.width/unit;
      h = canvas.height/unit;
      c.setTransform(unit, 0, 0, unit, canvas.width/2, canvas.height/2);
      c.lineCap = c.lineJoin = 'round';
    }
    function at(x, y, angle, scale, draw) {
      if (scale <= 0) return;
      c.save(); c.translate(x,y); c.rotate(angle); c.scale(scale,scale);
      draw(); c.restore();
    }
    function paint(path, fill, line, width=2) {
      if (fill) { c.fillStyle=fill; c.fill(path); }
      if (line) { c.strokeStyle=line; c.lineWidth=width; c.stroke(path); }
    }
    const shape = (d, ...colors) => paint(new Path2D(d),...colors);
    function oval(x,y,rx,ry,...colors) {
      const p=new Path2D();
      p.ellipse(x,y,rx,ry,0,0,tau);
      paint(p,...colors);
    }
    function gradient(y,end,...colors) {
      const g = c.createLinearGradient(0,y,0,end);
      colors.forEach((value,i)=>g.addColorStop(i/(colors.length-1),value));
      return g;
    }
    function glow(x,y,r,color) {
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
      c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r);
    }
    function text(label,x,y,size,color) {
      c.font='bold '+size+'px Georgia, serif';
      c.textAlign='center'; c.fillStyle=color; c.fillText(label,x,y);
    }
    function sparkle(x,y,size) {
      at(x,y,0,size/10,()=>shape('M0-15 Q1-1 10 0 Q1 1 0 15 Q-1 1-10 0 Q-1-1 0-15',cream));
    }
    function dust(t,sky) {
      for (const [i,s] of stars.entries()) {
        const x=(s.x-.5)*w+Math.sin(i+t)*5, y=(.5-(s.y+t*.006*s.size)%1)*h;
        const a=.55+.4*Math.sin(i+2*t);
        c.globalAlpha=sky?a:a*.65;
        if(i%11===0) sparkle(x,y,s.size*1.6);
        else oval(x,y,s.size*.45,s.size*.45,i%2?cream:gold);
      }
      c.globalAlpha=1;
    }
    function scene(img,fx,fy,zoom,x,y) {
      c.fillStyle=gradient(-240,240,'#0d1536','#40305a','#b1554a');
      c.fillRect(-w/2,-h/2,w,h);
      if (!img.naturalWidth) return;
      const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight)*zoom;
      const a=img.naturalWidth*scale,b=img.naturalHeight*scale;
      c.drawImage(img,Math.max(w/2-a,Math.min(-w/2,x-a*fx)),Math.max(h/2-b,Math.min(-h/2,y-b*fy)),a,b);
    }
    function sprite(img,x,y,size,angle) {
      if(!img.naturalWidth)return;
      const height=size*img.naturalHeight/img.naturalWidth;
      at(x,y,angle,1,()=>c.drawImage(img,-size/2,-height/2,size,height));
    }
    function checkSack(t) {
      const peek=pop((t-1.42)/.73);
      scene(cabin,.5,.49,1.05+t*.021,-25-22*peek,-53);
      c.fillStyle=gradient(-20,240,'#290d2300','#2d0b1cbb');
      c.fillRect(-w/2,-20,w,260);
      const shake=Math.sin(23*t)*smooth(t/.7)*(1-smooth((t-1.35)/.28));
      at(36+6*shake,124+35*(1-pop(t/.75)),shake*.05-.05,1,()=>{
        oval(0,70,222,39,'#20091d99');
        const sack=gradient(-15,162,'#d72d48','#9c1338','#490826');
        shape('M-161-26 Q-125-7-145 23 C-215 126-190 166-18 159 C185 184 224 112 146 16 L161-26Z',sack,'#591431',5);
        oval(0,-29,161,42,'#4d1126',gold,7);
        oval(0,-24,151,35,'#250f21');
        c.save();
        c.clip(new Path2D('M-200-350 H200 V-28 Q0 54-200-28Z'));
        sprite(duck,7,-123*peek+96,153,-.18+.1*Math.sin(t*7));
        c.restore();
        shape('M-161-27 Q0 53 161-27 L149 4 Q0 78-149 4Z',gradient(-28,53,cream,'#e69b4c','#a13e37'),'#8f3227',3);
        shape('M-160-23 Q0 54 160-23 M-148 6 Q0 78 148 6',null,gold,5);
        shape('M-118 20 Q-143 79-123 114 M-80 32 Q-105 50-100 78 M115 21 Q141 46 126 80',null,'#f6825e66',6);
        for(let i=-1;i<=1;i++)sparkle(i*54,78-i*i*8,14-6*i*i);
      });
      at(131,-63,.1,pop((t-2.03)/.36),()=>{
        shape('M-67-2 C-75-52 62-59 70-9 Q82 34-32 31 L-64 51 L-54 21Z',cream,ink,4);
        text('¡CUAC!',1,7,28,ink);
      });
      dust(t,false);
    }
    function parcel(t) {
      const ruby=gradient(-45,91,'#7f1a36','#ce2d44','#77112e');
      const silk=gradient(-78,90,cream,'#ed9332','#fff6a6','#a74f1f');
      shape('M-96-48 H96 V83 Q96 90 89 90 H-89 Q-96 90-96 83Z',ruby,ink,4);
      for (const x of [-75,-42,42,75]) {
        for (let j=0;j<3;j++) sparkle(x,j*33-10+(Math.abs(x)%2)*13,4);
      }
      shape('M-103-69 H103 V-29 H-103Z',gradient(-69,-29,'#fd665b','#b5173b'),ink,4);
      shape('M-99-64 H99 M-99-36 H99',null,gold,2);
      shape('M-15-69 H15 V90 H-15Z',silk,'#93442d',2);
      for(const sign of [-1,1]) {
        c.save(); c.scale(sign,1);
        shape('M0-71 Q18-69 45-47 L44-64 L61-66 Q39-82 0-76',silk,'#9b3b29',2);
        at(0,-77,.04*Math.sin(t*4+sign),1,()=>{
          shape('M0 4 C22-38 83-66 72-19 Q68 13 0 4Z',silk,'#802e31',2);
          shape('M13-2 Q65-41 61-19 Q58-6 13-2','#a64a25','#ffe288');
        });
        c.restore();
      }
      oval(0,-75,18,14,silk,'#a04e34');
      at(0,-71,.42*Math.sin(5*t)*Math.exp(-t*.8)-.1,pop((t-.8)/.55),()=>{
        shape('M0 0 L40 68',null,cream,3);
        at(40,68,-.08,1,()=>{
          shape('M0-15 L21-32 H128 V32 H21 L0 15Z',cream,'#c38b49',3);
          oval(12,0,5,5,ink,gold);
          text('Para',73,-6,16,'#a34d3b');
          text('Patita',73,19,29,ink);
        });
      });
    }
    function discovery(t) {
      scene(office,.66,.55,1.18-.025*t,0,-12);
      c.fillStyle='#160c2a88'; c.fillRect(-w/2,-h/2,w,h);
      const pulse=smooth(t/.65);
      glow(26,-15,235*pulse+20,'#ffc450dd');
      oval(0,173,w*.69,106,'#402132','#d89757',7);
      oval(0,164,w*.69,104,gradient(60,230,'#f8b86e','#ae5b3e','#552439'),gold,4);
      oval(28,110,142,24,'#49172a99');
      at(23,23+5*Math.sin(t*2),0,.64+.36*pop(t/.66),()=>parcel(t));
      for(let j=0;j<7;j++){
        const a=j*.45-2.94;
        sparkle(22+167*Math.cos(a),8+175*Math.sin(a),pulse*(7+4*Math.sin(j+4*t)));
      }
      // The crumbs point back to the scene of the crime.
      for(let i=0;i<3;i++) {
        at(90+i*39,158-i*8,.15*i,.85,()=>{
          oval(0,6,36,19,'#7e3026');
          oval(0,0,36,19,'#e7994d','#ffc680',3);
          for(let j=0;j<6;j++)oval(23*Math.sin(5*j),10*Math.cos(8*j),4,3,'#6a3128');
        });
      }
      oval(-129,158,63,12,'#63223866');
      sprite(duck,-133,95+90*(1-pop(t/.75))-10*Math.abs(Math.sin(4*t)),167,.12);
      dust(t,false);
    }
    function hoof(x,y,angle) {
      at(x,y,angle,1,()=>{
        for(const sign of [-1,1]){
          at(sign*5,0,.24*sign,1,()=>oval(0,0,3.8,8,gold));
        }
      });
    }
    function turn(t) {
      c.fillStyle=gradient(-h/2,h/2,'#0a1a39','#154761','#1b253f');
      c.fillRect(-w/2,-h/2,w,h);
      glow(-137,80,265,'#61d8af66');
      c.strokeStyle='#7edcc324'; c.lineWidth=1.5;
      for(let r=40;r<Math.hypot(w,h);r+=40)oval(-129,70,r,r,null,c.strokeStyle,1.5);
      for(let i=0;i<20;i++)at(-129,70,i*tau/20,1,()=>shape('M0-20V-1100',null,'#80ffe724',1));
      dust(t,true);
      // First fly away, bank right, then double back to the Castora.
      function point(u) {
        const v=1-u;
        return [v*v*v*38+3*v*v*u*303-3*v*u*u*17-77*u*u*u,
          v*v*v*132-3*v*v*u*244-3*v*u*u*135-12*u*u*u];
      }
      const progress=smooth(t/3.6);
      for(let i=0;i<62;i++) {
        const u=i/62, [x,y]=point(u);
        if(u>progress)oval(x,y,2,2,'#acfbeaaa');
        else if(i%3===0) {
          const [a,b]=point(u+.01);
          hoof(x+Math.sin(i)*4,y+Math.cos(i)*4,Math.atan2(b-y,a-x)+Math.PI/2);
        }
      }
      at(-130,87,0,1,()=>{
        glow(0,-8,104,'#ffd47299');
        oval(0,0,59,59,'#633044',gold,3);
        c.save(); c.beginPath(); c.arc(0,0,54,0,tau); c.clip();
        if(office.naturalWidth)c.drawImage(office,-.62*400,-.5*225,400,225);
        c.restore();
        sparkle(0,-59,13);
        shape('M-74 47 H89 L80 64 L89 81 H-74 L-65 64 Z',cream,'#ab653a');
        text('La Castora',8,71,22,ink);
      });
      const [x,y]=point(progress);
      glow(x,y,86,'#fff9c483');
      sprite(cow,x,y+Math.sin(t*6)*4,116,.42*Math.cos(t*1.74));
      at(-92,-110,-.21,pop(t/.31)*(1-smooth((t-1.1)/.4)),()=>{
        for(let j=0;j<14;j++)at(0,0,j*tau/14,1,()=>shape('M0-54V-64',null,gold,4));
        oval(0,0,86,48,'#bb1c3e',gold,3);
        text('¡MUUU!',0,11,35,cream);
      });
      sprite(duck,151,154+140*(1-pop((t-2.18)/.5)),116,-.27);
    }
    function promise(t) {
      scene(portrait,.61,.255,1.32-.04*t,0,-65);
      c.fillStyle=gradient(-40,225,'#1d103000','#19172f99','#0b1936');
      c.fillRect(-w/2,-40,w,300);
      // Two moving banks of snow, with a candlelit window in the distance.
      for(let j=0;j<2;j++) {
        const y=136+44*j, offset=Math.cos(t*.53)*(5+9*j);
        for(let n=-Math.ceil(w/100);n<=Math.ceil(w/100);n++) {
          if(Math.abs(n)<2) continue;
          const x=n*51+offset+12*Math.sin(n*3.1+j);
          at(x,y+3,.05*Math.cos(n),.68+.46*Math.sin(n*1.17+j),()=>{
            shape('M0-104 Q-8-74-22-51 L-14-53 Q-19-38-31-19 L-22-22 Q-28-6-40 12 H40 Q28-6 22-22 L31-19 Q19-38 14-53 L22-51 Q8-74 0-104Z',j?'#112238':'#205068');
            shape('M0-104 Q-8-74-22-51 Q-4-69 11-68Z M-14-53 L-31-19 Q-21-31-10-33Z M24-19 L34 4 L24 1Z','#bbe0ed');
            if(j)for(let k=0;k<6;k++){
              const bx=Math.sin(k*2+n)*(7+2*k), by=k*10-56;
              glow(bx,by,9,'#ffb634ab');
              oval(bx,by,2,2,cream);
            }
          });
        }
        oval(0,y+97,w,98,gradient(y,y+88,j?'#98c9d7':'#759eb5','#152648'));
      }
      at(0,120,0,1,()=>{
        glow(0,0,102,'#ffb054ab');
        shape('M27-34 V-62 H43 V-26Z','#7c3d39','#381830',3);
        shape('M25-63 H45',null,cream,6);
        shape('M-55-27 V46 H55 V-27 L0-70Z','#7c3d39','#381830',3);
        shape('M-70-17 L0-80 L70-17 58-13 0-62-58-13Z',cream,'#815246',3);
        shape('M-11 45 V21 A11 11 0 0 1 11 21 V45Z','#341e32');
        for(const x of [-32,32]){
          glow(x,5,35,'#ffaa44bb');
          at(x,5,0,1,()=>{
            shape('M-10-12 H10 V12 H-10Z',cream,'#ffc055');
            shape('M0-12 V12 M-10 0 H10',null,'#8e4640');
          });
        }
        sparkle(0,-25,11);
      });
      for(let i=0;i<5;i++){
        const u=(t*.36+i/5)%1;
        c.globalAlpha=Math.sin(u*Math.PI)*smooth((t-.55)/.4);
        at(35+u*152+8*Math.sin(7*u),56-147*u,.23, .6+.55*u,()=>{
          shape('M0 12 C-35-9-5-23 0-10 C5-23 35-9 0 12Z','#f84c6f',cream);
        });
      }
      c.globalAlpha=1;
      dust(t,true);
    }
    const pages = [checkSack,discovery,turn,promise];
    function draw(index,ms) {
      if (!unit) return;
      pages[index](ms/1000);
      c.strokeStyle='#ffdd9566'; c.lineWidth=1.6;
      c.strokeRect(-w/2+10,-h/2+10,w-20,h-20);
      for (const sign of [-1,1]) sparkle((w/2-10)*sign,-h/2+10,7);
    }
    return {resize, draw};
  }

  function show({reduced=false,done=()=>{}}) {
    const dialog=doc.createElement('dialog');
    if(!dialog.showModal)return null;
    const motion=root.matchMedia?.('(prefers-reduced-motion: reduce)');
    reduced=!!(reduced||motion?.matches);
    dialog.className='rmc-film dp-film';
    dialog.setAttribute('aria-labelledby','dp-title');
    dialog.setAttribute('aria-describedby','dp-line');
    dialog.innerHTML='<div class="rmc-cinema"><header><span>✦ El último lazo</span>'+
      '<button type="button" data-rmc-skip autofocus>Saltar</button></header>'+
      '<div class="dp-stage" aria-hidden="true"><canvas></canvas><div class="rmc-progress">'+
      shots.map(()=>'<i></i>').join('')+'</div></div>'+
      '<section aria-live="polite" aria-atomic="true"><h2 id="dp-title"></h2><p id="dp-line"></p></section>'+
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
      player.draw(index,reduced?duration*.76:elapsed);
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
      get('#dp-title').textContent=shot.title;
      get('#dp-line').textContent=shot.line;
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

  root.CastoriDespiste={show};
})(typeof window==='undefined'?globalThis:window);
