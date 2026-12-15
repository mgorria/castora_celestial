(function(root) {
  'use strict';
  const doc = root.document;
  // Daily readings are theatrical. The travel radius and real notices use the original scale.
  const signals = [
    ['25','Todo en orden','«¿Por qué pone NO TOCAR si está justo a la altura de mi pezuña?»'],
    ['250','Cero de regalo','«He añadido un cero. No pesa nada y queda monísimo».'],
    ['9999','Sobran nueves','«Se me ha quedado una miga debajo del nueve. No levantes la tecla».'],
    ['∞','Infinito','«He tumbado un ocho y ahora no encuentro el final».'],
    ['0','Vaca invisible','«Si cierro los ojos, el radar tampoco me ve a mí».'],
    ['−7','Marcha atrás','«He dado siete pasos hacia atrás. ¡Devuélveme mis pasos!»'],
    ['MUUU','Señal bovina','«Ahora sí. Por fin me entiende la máquina».'],
    ['404','Vaca no encontrada','«No estoy. Y si estoy, no soy yo».'],
    ['3,14','Hora de la tarta','«Castori pidió el número pi. Yo he traído una tarta redonda».'],
    ['∞','Infinito','«Acabo de adelantarme a mí misma. Dos veces».'],
    ['∞+1','Y una más','«Patita, te he guardado el último uno. Me ha costado MUUUcho llegar hasta allí».'],
    ['0','Pausa de galletas','«¿Pero quién ha desenchufado esto para poner la tostadora?»'],
    ['½','Media pezuña','«Tengo una pezuña dentro y las otras tres en la merienda».'],
    ['100³','Cien al cubo','«Me han sobrado tres montones de cien. Los he metido en un cubo».'],
    ['¿?','Ni idea','«Ahora el radar me pregunta a mí. Y yo venía a preguntarle a él».'],
    ['101','Una de propina','«Cien para el viaje y una por si hay peaje».'],
    ['12!','Doce factorial','«Una por cada campanada. ¡El signo es porque me he emocionado!»'],
    ['2027','Año nuevo','«¿Cómo que eso era el año? ¡Yo ya lo he puesto en el radar!»'],
    ['0','Vuelta a empezar','«Me he gastado todo enero en un día. ¿Tú guardaste el tique?»'],
    ['⅓','Reparto de roscón','«Un tercio para ti, otro para mí y el otro para mí también, por si acaso».'],
    ['−∞','Rumbo al revés','«He cogido la salida equivocada. ¿Desde cuándo hay pingüinos en Oriente?»'],
    ['3+1','La cuarta de Oriente','«Los Reyes son tres. Si me pongo una corona, ¿puedo ir de cuarta?»'],
    ['300','Día de Reyes','«Cien por cada camello. El que me ha lamido la cara quería repetir».'],
    ['MUUU','Rebajas','«He comprado cuatro letras al precio de una. Y todavía me sobra una U».'],
    ['∞²','Infinito al cuadrado','«Se me han pegado dos infinitos con el azúcar del roscón».'],
    ['0','Aquí no hay nadie','«¡Patita, que estoy escondida! No mires detrás de la cortina que tiene rabo».'],
    ['∞','Hasta el infinito','«Se me acaba el calendario. Los abrazos que te debo no se acaban nunca».']
  ];
  const caught = [
    ['∞','Te ha visto','«Patita, llevas un rato mirando. Espera, que lo pongo más grande».'],
    ['0','Disimulando','«¡NO MIRES! Si me estás viendo a mí, ¿quién vigila las galletas?»'],
    ['−25','Marcha atrás','«He girado el botón al revés. Ahora es Casa Tosico la que viene a verme».'],
    ['∞²','Infinito al cuadrado','«¡He encontrado otro infinito! Estaba debajo del primero».'],
    ['1','Un testigo','«Una sola testigo. Tú. Podemos arreglar esto con un bizcocho».'],
    ['404','Coartada extraviada','«Se busca una vaca. Responde a cualquier nombre si agitas una bolsa».'],
    ['MUUU','Modo mugido','«Los números me estaban mirando raro. Les he dado la tarde libre».'],
    ['0,01','Una miga','«Solo queda una miga de probabilidad. ¿Te la vas a comer?»'],
    ['∞+1','Recuento oficial','«He contado dos veces el infinito. Y luego he contado a Donetito».']
,
    ['7½','Marea de leche','«Me he bebido media milla. En el mapa parecía un vaso».'],
    ['360','Vuelta completa','«He seguido la flecha y he acabado sentada encima de mi propia cola».'],
    ['SOS','Socorro','«Se me ha caído una magdalena por la borda. ¡Y yo sin bañador!»'],
    ['99,9','Casi','«Me falta una décima. Patita, mira a ver si está debajo de tu zapatilla».'],
    ['⅔','Mal reparto','«Éramos tres en el barco. Dos éramos yo en un espejo».'],
    ['−0','Cero bajo cero','«Se me ha congelado el cero. Tápalo con una mantita».'],
    ['8','Todo de pie','«He puesto el infinito de pie para que quepa en el camarote».'],
    ['√9','Raíz de nueve','«He plantado un nueve en una maceta. Me han salido tres».'],
    ['42','Mensaje en una botella','«La he abierto, he leído el número y ahora no consigo meter el mar dentro».'],
    ['0','Inmersión','«No soy una vaca. Soy un submarino con pestañas».'],
    ['∞','Eco interminable','«He mugido una vez y el mar lleva toda la tarde contestándome».'],
    ['5+5','Diez y sereno','«Cinco olas de ida, cinco de vuelta. Me pienso quedar aquí a contar más».'],
    ['13','Gafe de bolsillo','«Patita, me he cruzado con un gato negro. Le he dado mi gorro de capitana».'],
    ['222','Patitos a babor','«¡Tres patitos en fila! ¿Los ves tú también o tengo que limpiar el cristal?»'],
    ['½','A medias','«Solo asomo medio hocico. El resto está de guardia en la cocina».']
  ];
  const shifts = [
    ['1000','Pezuña atascada','«¡Quita el dedo! Que estoy probando a arreglarlo con el otro cuerno».'],
    ['−1','Te debo una','«Ese uno te lo devuelvo el jueves. Palabra de Mugidora».'],
    ['∞','Infinito','«¡MUUU! ¡Se ha salido el número por detrás!»'],
    ['0','Se ha fundido','«Ya está, arreglado. ¿Por qué está todo tan oscuro?»'],
    ['π','Cifra redonda','«No le encuentro la última cifra. Tú ve merendando».'],
    ['¿25?','Duda razonable','«¿Así estaba cuando llegamos? Dime que sí, Patita».']
,
    ['88','Prismáticos','«Se ve todo doble. Se ve todo doble».'],
    ['−9','Cuentas pendientes','«Se me han caído nueve por la borda. Si flotan, son míos».'],
    ['∞²','Eco del eco','«Un infinito para ti y otro para mí. ¡No los juntes!»'],
    ['33','Revisión médica','«Me han pedido que diga treinta y tres y me ha salido MUUU».'],
    ['¡AY!','Pellizco','«¡Que ese botón me hace cosquillas en la pezuña!»'],
    ['¾','Merienda de guardia','«Era una galleta entera cuando salimos del puerto. No tengo más datos».']
  ];
  const start = Date.UTC(2026,11,15);
  function reading(day) {
    if (!day || day<'2026-12-15' || day>'2027-01-10') return null;
    const n=(Date.parse(day+'T00:00:00Z')-start)/86400000;
    return signals[n] || null;
  }
  function next(current,index,manual=false) {
    const pool=manual?shifts:caught;
    const item=pool[index%pool.length];
    return item[0]===current ? pool[(index+1)%pool.length] : item;
  }
  const spoken = value => String(value).replace('∞','infinito').replace('²',' al cuadrado').replace('³',' al cubo').replace('+',' más ').replace('−','menos ').replace('12!','doce factorial').replace('½','un medio').replace('⅓','un tercio').replace('⅔','dos tercios').replace('¾','tres cuartos').replace('√','raíz de ').replace('π','pi');
  const seen = new Set();
  const storageKey=(mode,role)=>`castori.radar.boton.2026.v1.${mode}.${role}`;
  function watched(key) {
    try {return seen.has(key)||root.localStorage.getItem(key)==='1';} catch {return seen.has(key);}
  }
  function mark(key) {
    seen.add(key);
    try {root.localStorage.setItem(key,'1');}catch { /* In-memory fallback for this tab. */ }
  }

  let ctx, details, board, observer, film, current, auto=0, manual=0;
  const eligible=()=>details?.isConnected && details.open && board?.isConnected && ctx.view()==='home' &&
    ['demo','live'].includes(ctx.mode()) && doc.body.dataset.access==='open' && !doc.hidden;
  function setNumber(node,value) {
    if(!node)return;
    node.textContent=value;
    const pct=doc.createElement('small');pct.textContent='%';node.append(pct);
    node.setAttribute('aria-label',`${spoken(value)} por ciento de probabilidad de visita`);
    node.dataset.digits=String(value.length);
  }
  function dayCell(cell,signal) {
    if(!cell||!signal)return;
    setNumber(cell.querySelector('.vaca-forecast-chance'),signal[0]);
    cell.querySelector('.vaca-forecast-signal').textContent=signal[1];
    cell.dataset.outlook='chaos';
    cell.dataset.infinite=String(signal[0].includes('∞'));
  }
  function display(signal,action='initial') {
    current=signal[0];
    const panel=board.querySelector('[data-radar-live]');
    setNumber(panel.querySelector('strong'),current);
    panel.querySelector('blockquote').textContent=signal[2];
    panel.querySelector('[data-live-kind]').textContent=signal[1];
    panel.dataset.infinite=String(current.includes('∞'));
    panel.dataset.zero=String(current==='0');
    setNumber(board.querySelector('.vaca-radar-today strong'),current);
    setNumber(details.querySelector('[data-radar-summary]'),current);
    dayCell(board.querySelector('.vaca-forecast-day'),signal);
    if (action==='initial')return;
    if(action==='poke') panel.querySelector('[role=status]').textContent=`${spoken(current)} por ciento. ${signal[2]}`;
    if (ctx.motion() && board.dataset.radarPaused!=='true') {
      panel.querySelector('strong').animate?.([
        {transform:'translateY(-8px) rotate(-5deg) scale(.8)',opacity:.4},
        {transform:'translateY(1px) rotate(3deg) scale(1.09)',opacity:1,offset:.55},
        {transform:'none'}
      ],{duration:500,easing:'ease-out'});
      panel.querySelector('.rmc-button').animate?.([{transform:'scale(.83)'},{transform:'none'}],{duration:240});
    }
  }
  // One new number on the same beat as a new story. A daily offset keeps
  // the first surprise fresh even on short visits.
  function onTurn() {
    if(!eligible() || film || locked() || !board.querySelector('[data-radar-live]') ||
       !ctx.motion() || board.dataset.radarPaused==='true' || doc.querySelector('dialog[open]'))return;
    display(next(current,auto++),'watch');
  }
  function sync(){
    if(film && (!board?.isConnected||!details?.open||doc.body.dataset.access!=='open'||doc.hidden))film.finish(false);
    if(!board?.isConnected||board.hidden||board.closest('[hidden]'))return;
    const summary=details.querySelector('summary');
    if(!reading(board.dataset.forecastDay))return;
    if(!summary.querySelector('[data-radar-summary]')){
      summary.insertAdjacentHTML('beforeend','<b data-radar-summary></b>');
      summary.querySelector('small').textContent='La Mugidora ha tocado un botón';
    }
    if(!board.querySelector('[data-radar-live]')) {
      const day=(Date.parse(board.dataset.forecastDay+'T00:00:00Z')-start)/86400000;
      auto=day*7;
      manual=day*5;
      board.classList.add('rmc-active');
      board.querySelector('.vaca-forecast-heading').insertAdjacentHTML('afterend',`<section class="rmc-live" data-radar-live aria-label="Probabilidad de visita de hoy">
        <div class="rmc-digits"><span>VISITA HOY</span><strong></strong></div>
        <div class="rmc-message"><span data-live-kind></span><blockquote></blockquote></div>
        <button type="button" class="rmc-poke" data-radar-poke><i class="rmc-button" aria-hidden="true"></i>NO TOCAR</button>
        <span class="sr-only" role="status"></span>
      </section><div class="rmc-toolbar"><button type="button" data-radar-replay><span aria-hidden="true">▶</span> Ver la película</button><button type="button" data-radar-freeze aria-pressed="false">Fijar la cifra</button></div>`);
      board.querySelectorAll('.vaca-forecast-day').forEach(cell=>dayCell(cell,reading(cell.querySelector('time')?.dateTime)));
      display(reading(board.dataset.forecastDay));
      board.querySelector('.vaca-forecast-note').textContent='La Vaca ha hecho las cuentas con las pezuñas. Ni el infinito confirma una visita ni el cero la descarta.';
      board.querySelector('.vaca-forecast-intro').textContent='«Patita, mira el número. Pero no mucho rato, que se pone nervioso».';
      board.querySelector('[data-radar-live]').dataset.fixed='false';
    }
    const paused = !ctx.motion() || board.dataset.radarPaused==='true';
    const freeze=board.querySelector('[data-radar-freeze]');
    if(freeze){
      freeze.disabled=paused;
      freeze.textContent=paused?'Cifra en pausa':locked()?'Soltar la cifra':'Fijar la cifra';
    }
  }
  const locked=()=>board?.querySelector('[data-radar-live]')?.dataset.fixed==='true';
  function reveal(){
    if(!eligible())return;
    const title=board.querySelector('h3');
    title.tabIndex=-1;title.focus({preventScroll:true});
    board.scrollIntoView({block:'start',behavior:'instant'});
  }
  function toggle() {
    root.CastoriVacaRadar.refresh();
    if(!eligible() || !board.querySelector('[data-radar-live]')){film?.finish(false);return;}
    const key=storageKey(ctx.mode(),ctx.role());
    if(!watched(key) && !doc.querySelector('dialog[open]')){
      if(play())mark(key);
    }else if(!film)reveal();
  }
  function click(event) {
    const b=event.target.closest('button');
    if(!eligible()||!b||b.disabled||film)return;
    if (b.hasAttribute('data-radar-replay'))play();
    if (b.hasAttribute('data-radar-poke')) {
      display(next(current,manual++,true),'poke');
    }
    if(b.hasAttribute('data-radar-freeze')){
      const panel=board.querySelector('[data-radar-live]');
      panel.dataset.fixed=String(!locked());b.setAttribute('aria-pressed',panel.dataset.fixed);sync();
    }
  }
  function clear(keep=false) {
    observer?.disconnect();
    board?.removeEventListener('castori:radar-turn',onTurn);
    details?.removeEventListener('toggle',toggle);details?.removeEventListener('click',click);
    if(!keep)film?.finish(false);
    board=null;details=null;
  }
  function mount() {
    const node=doc.querySelector('details.cc-review');
    const keep=!!(node && details?.open && ctx.view()==='home' && ['demo','live'].includes(ctx.mode()));
    clear(keep);
    if(!node)return;
    details=node;board=node.querySelector('[data-vaca-forecast]');
    if(!board)return;
    if(keep)details.open=true;
    details.addEventListener('toggle',toggle);
    details.addEventListener('click',click);
    observer=new root.MutationObserver(sync);
    observer.observe(board,{attributes:true,attributeFilter:['data-forecast-day','data-radar-paused','hidden']});
    observer.observe(board.parentElement,{attributes:true,attributeFilter:['hidden']});
    sync();
    board.addEventListener('castori:radar-turn',onTurn);
  }
  function init(context) {
    ctx=context;
    doc.addEventListener('visibilitychange',sync);
    root.addEventListener('pagehide',()=>{film?.finish(false);});
    root.addEventListener('pageshow',sync);
  }
  function play() {
    if(film||!eligible())return false;
    const reduced=!ctx.motion()||board.dataset.userPaused==='true';
    film=root.CastoriRadarMovie.show({reduced,done:(toRadar)=>{
      film=null;doc.body.classList.remove('rmc-showing');
      root.CastoriVacaRadar.refresh();
      if(toRadar)reveal();
    }});
    if(!film){reveal();return false;}
    doc.body.classList.add('rmc-showing');root.CastoriVacaRadar.refresh();
    return true;
  }
  root.CastoriRadarChaos={reading,next,storageKey,init,mount,clear};
})(typeof window === 'undefined' ? globalThis : window);
