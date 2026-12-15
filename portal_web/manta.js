(function(root) {
  'use strict';
  const doc=root.document;
  const labels = {
    'visit-20261113':'La noche que vino la Vaca', cafe:'La mesa del río', kitchen:'El recetario de Dulcimiel',
    cow:'Travesuras de la Vaca', clock:'El cajón de las horas sueltas',nose:'¡A… achís!', forest:'La flor entre las páginas',
    star:'Una estrella fugaz',book:'El bolsillo de los domingos',door:'La puerta diminuta'
  };
  const key='castori.quilt.demo.1';
  const stamp=new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Madrid'});
  const visit='visit-20261113';
  let ctx, patches={},titles={},epoch=0,sequence=Promise.resolve(),letterController,loaded=false;
  const canWrite=()=>ctx.mode()==='demo'||(ctx.mode()==='live'&&ctx.role()==='sandra');
  function label(id) {
    if(Object.hasOwn(labels,id))return labels[id];
    if(id.startsWith('welcome-'))return ctx.stories.find(s=>s.id===id.slice(8))?.title;
    if(id.startsWith('letter-'))return 'Una carta de la Vaca';
    if(id.startsWith('story-'))return 'Un cuento de Mimosuga';
    if(id.startsWith('cinema-'))return 'Una celebración en casa';
    return titles[id] || root.CastoriVelada?.title(id);
  }
  function button(id) {
    if (!canWrite()) return '';
    return `<button type="button" class="button secondary cc-stitch" data-stitch="${ctx.esc(id)}" ${patches[id]?'disabled':''}>${ctx.icon(patches[id]?'check':'heart')}${patches[id]?'En la manta':'Guardar en la manta'}</button>`;
  }
  function shell() {
    return `<section class="cc-quilt"><div class="cc-wool"><div><div class="eyebrow">MIS RECUERDOS</div><h1>La manta de <em>Brumilda</em></h1><p>«Patita, cada vez que guardas algo bonito, le coso un trocito más».</p></div></div><div id="cc-patches" aria-live="polite">Brumilda está buscando el hilo…</div></section>`;
  }
  function redraw() {
    const area=doc.querySelector('#cc-patches'); if(!area)return;
    const all=Object.entries(patches).filter(([id,time])=>label(id)&&Number.isFinite(Date.parse(time))).reverse();
    const available=!patches[visit] && dateReady();
    area.innerHTML=`${all.length?`<div class="cc-quilt-top"><h2>Un hilo para volver</h2><p>Toca un retal para revivirlo.</p></div><div class="cc-patchwork">${all.map(([id,time],i)=>{
      const symbol=id.startsWith('letter-')?'chat':/^(welcome|paper|story|book)/.test(id)?'book':id.startsWith('night')?'moon':['heart','star','home'][i%3];
      const name=ctx.esc(label(id)), safeId=ctx.esc(id);
      return `<div class="cc-patch"><button data-revisit="${safeId}">${ctx.icon(symbol)}<strong>${name}</strong><small>${stamp.format(new Date(time))}</small></button>${canWrite()?`<button class="cc-cut" data-cut="${safeId}" aria-label="Descoser ${name}">${ctx.icon('close')}</button>`:''}</div>`;
    }).join('')}</div>`:`<p class="cc-empty">Aquí caben tus cuentos, cartas y días especiales. Busca «Guardar en la manta» al abrirlos.</p>`}
    <div class="cc-start">${available?`<button class="button" data-revisit="${visit}">Recordar la visita de la Vaca</button>`:''}<button class="button secondary" data-view="library">Ir a la biblioteca</button></div>`;
  }
  function dateReady() {return ctx.date().getTime()>=Date.parse('2026-11-13T00:00:00+01:00');}
  function announce(message) {
    if(!doc.getElementById('modal').open){ctx.toast(message);return;}
    const holder=doc.getElementById('modal-content');
    let note=holder.querySelector('.cc-sewn');
    if(!note){note=doc.createElement('p');note.className='cc-sewn';note.setAttribute('role','status');holder.append(note);}
    note.textContent=message;
  }
  function queue(id,keep=true) {
    const at=epoch, mode=ctx.mode();
    if (!['demo','live'].includes(mode))return;
    sequence=sequence.then(async()=>{
      if(at!==epoch||ctx.mode()!==mode)return;
      try {
        let next,names={};
        if(mode==='demo') {
          next=JSON.parse(root.localStorage.getItem(key)||'{}');
          if(id){if(keep)next[id] ||= ctx.date().toISOString();else delete next[id];root.localStorage.setItem(key,JSON.stringify(next));}
        }else{
          const data=await (id?ctx.bridge.stitch(id,keep):ctx.bridge.quilt());
          next=data.patches;names=data.titles||{};
        }
        if(at!==epoch||ctx.mode()!==mode)return;
        if(!next||typeof next!=='object'||Array.isArray(next))throw Error();
        const isNew=id&&keep&&!patches[id];
        patches=next;titles=names;loaded=true;redraw();
        if(id)for(const b of doc.querySelectorAll('[data-stitch]'))if(b.dataset.stitch===id){b.innerHTML=ctx.icon('check')+'En la manta';b.disabled=true;}
        if(isNew)announce('Brumilda ha cosido un retal nuevo.');
        if(id&&!keep)announce('Retal descosido. El original sigue en su sitio.');
      }catch{
        if(at!==epoch)return;
        if(id) {
          announce('No se pudo confirmar la puntada. Revisa la manta antes de volver a intentarlo.');
          for(const b of doc.querySelectorAll('[data-stitch]'))if(b.dataset.stitch===id)b.disabled=false;
        }else{
          const area=doc.querySelector('#cc-patches');
          if(area)area.innerHTML='<p>Ahora no podemos abrir la manta.</p><button class="button" data-reload-quilt>Volver a intentar</button>';
        }
      }
    });
  }
  function remember(id) {
    if(!canWrite())return false;
    if(/^(paper|talk|night)(-|$)/.test(id)){
      if(!root.CastoriVelada?.canStitch(id))return false;
    }else if(!label(id))return false;
    if(!patches[id])queue(id);
    return true;
  }
  function stopLetter() {letterController?.abort();letterController=null;}
  async function letter(id) {
    stopLetter();
    const controller=new AbortController();letterController=controller;
    ctx.showModal('<h2 id="modal-title">Abriendo la carta…</h2>');
    try{
      let before=null;
      do{
        const page=await ctx.bridge.history('vaca',before,controller.signal);
        if(controller.signal.aborted)return;
        const row=page.messages?.find(m=>String(m.id)===id&&m.role==='assistant');
        if(row){
          ctx.showModal(`<article class="cc-letter"><div class="eyebrow">DEL BUZÓN DE LA VACA</div><h2 id="modal-title">Para Patita</h2><div class="story-text">${ctx.esc(row.text)}</div><div class="story-signature">La Vaca Mágica.</div></article>`);
          return;
        }
        if(!page.has_more||!page.next_cursor||before===page.next_cursor)break;
        before=page.next_cursor;
      }while(!controller.signal.aborted);
      if(!controller.signal.aborted)ctx.showModal('<h2 id="modal-title">Esta carta ya no está en el buzón.</h2>');
    }catch{if(!controller.signal.aborted)ctx.showModal('<h2 id="modal-title">No ha llegado el correo.</h2><p>Vuelve a abrir la carta en un ratito.</p>');}
  }
  function revisit(id) {
    if(id===visit&&dateReady())return ctx.showModal(`<article class="cc-place"><img class="cc-memory-art" src="assets/vaca-arrival-arrival.webp" alt="La Vaca con su paquete en la nieve"><div class="eyebrow">13 DE NOVIEMBRE DE 2026</div><h2 id="modal-title">La noche que vino la Vaca</h2><p>Castori abrió el expediente del aterrizaje. Había una pezuña estampada donde debía ir la firma y una nota en el margen.</p><blockquote>«Patita, he entrado de puntillas. Si han sonado todos los cascabeles, ha sido por la emoción de verte. Muuu».</blockquote>${button(visit)}</article>`);
    if(!Object.hasOwn(patches,id))return;
    if(id.startsWith('welcome-'))ctx.openStory(id.slice(8));
    else if(id.startsWith('story-'))ctx.openLiveStory(id.slice(6));
    else if(id.startsWith('letter-'))letter(id.slice(7));
    else if(id.startsWith('cinema-'))root.CastoriCinema.replay(id.slice(7));
    else if(/^(paper|talk|night)-/.test(id))root.CastoriVelada.open(id);
    else ctx.open(id);
  }
  function click(e) {
    const b=e.target.closest('button');
    if(!b||doc.body.dataset.access!=='open')return;
    const {stitch,revisit:target,cut,unpick}=b.dataset;
    if(stitch&&remember(stitch))b.disabled=true;
    else if(target)revisit(target);
    else if(b.hasAttribute('data-reload-quilt'))queue();
    else if(cut&&canWrite())ctx.showModal(`<h2 id="modal-title">¿Descoser este retal?</h2><p>${ctx.esc(label(cut))} saldrá de la manta. El original se conserva.</p><button class="button" data-unpick="${ctx.esc(cut)}">Descoser</button> <button class="text-button" data-keep-patch>Dejarlo aquí</button>`);
    else if(unpick&&canWrite()) {ctx.close();queue(unpick,false);}
    else if(b.hasAttribute('data-keep-patch'))ctx.close();
  }
  function mount(){
    stopLetter();
    if(ctx.mode()==='offline'){const area=doc.querySelector('#cc-patches');if(area)area.textContent='Vuelve a conectar para ver tu manta.';return;}
    if(ctx.view()==='memories'&&loaded)redraw();
    if(ctx.view()==='memories'||!loaded)queue();
  }
  function clear(){epoch++;patches={};titles={};loaded=false;sequence=Promise.resolve();stopLetter();}
  function init(context){ctx=context;doc.addEventListener('click',click);doc.getElementById('modal').addEventListener('close',()=>{if(!doc.getElementById('modal').open)stopLetter();});}
  root.CastoriQuilt={init,mount,remember,button,clear,shell,has:id=>Object.hasOwn(patches,id)};
})(typeof window === 'undefined' ? globalThis : window);
