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
    ['∞+1','Recuento oficial','«He contado dos veces el infinito. Y luego he contado a Donetito».'],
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
    ['½','A medias','«Solo asomo medio hocico. El resto está de guardia en la cocina».'],
    ['1000','Pezuña atascada','«¡Tengo la pezuña atascada! Voy a probar con el otro cuerno».'],
    ['−1','Te debo una','«Ese uno te lo devuelvo el jueves. Palabra de Mugidora».'],
    ['∞','Infinito','«¡MUUU! ¡Se ha salido el número por detrás!»'],
    ['0','Se ha fundido','«Ya está, arreglado. ¿Por qué está todo tan oscuro?»'],
    ['π','Cifra redonda','«No le encuentro la última cifra. Tú ve merendando».'],
    ['¿25?','Duda razonable','«¿Así estaba cuando llegamos? Dime que sí, Patita».'],
    ['88','Prismáticos','«Se ve todo doble. Se ve todo doble».'],
    ['−9','Cuentas pendientes','«Se me han caído nueve por la borda. Si flotan, son míos».'],
    ['∞²','Eco del eco','«Un infinito para ti y otro para mí. ¡No los juntes!»'],
    ['33','Revisión médica','«Me han pedido que diga treinta y tres y me ha salido MUUU».'],
    ['¡AY!','Pellizco','«¡He pisado un botón y me ha hecho cosquillas en la pezuña!»'],
    ['¾','Merienda de guardia','«Era una galleta entera cuando salimos del puerto. No tengo más datos».']
  ];
  const start = Date.UTC(2026,11,15);
  const memories = [
    '«Patita, aún llevo en la capa un poquito de la luz de tu casa.»',
    '«He guardado el mapa. Me sé tu tejado de memoria.»',
    '«Hay un cascabel que todavía suena bajito cuando me acuerdo de ti.»',
    '«Le he contado a Mimosuga lo bonita que estaba la casa. Dos veces.»',
    '«¿Ves, Patita? Los patitos tenían razón. ¡He estado en Casa Tosico!»',
    '«He apuntado el viaje en la bitácora. La manchita de al lado es un beso.»',
    '«Ya puedo quitarme los calcetines de andar de puntillas. ¡Qué alivio!»'
  ];
  const quietChance = day => root.CastoriVacaRadar?.quietChance?.(day);
  const surge = day => root.CastoriVacaRadar?.surge?.(day);
  const voyage = () => root.CastoriVacaRadar?.voyage?.();
  const transmissions = [
    ['999','¡En picado!','«Patita, ese número tan bajito era lo que me quedaba de freno. ¡Voy para abaaaajo!»'],
    ['∞','Nochebuena','«¡Patita! Los patitos han puesto tu casa en el centro del universo.»'],
    ['9999','Cuac, cuac, cuac','«¡Quitad las patitas del nueve! Eso también va por mí.»'],
    ['∞²','Doble eco','«He oído dos muuus. El segundo era yo llegando antes que el primero.»'],
    ['3600','Vuelta de campana','«He dado una voltereta y se me ha caído el horizonte al bolsillo.»'],
    ['∞+1','Pico de señal','«Un infinito para el viaje y uno más por si tengo que dar un rodeo.»'],
    ['777','Torre ocupada','«Castori dice que abra la capa. ¡La tengo llena de patitos!»'],
    ['∞','Señal desbordada','«¡Patita, se me ha salido el porcentaje por la ventanilla!»']
  ];
  const transmission = (day,index) => transmissions[(index + (day==='2026-12-24'?1:0))%transmissions.length];
  function reading(day) {
    const trip=voyage();
    if(trip) return day===trip.day ? [String(trip.signal),trip.title,trip.line] : null;
    if (!day || day<'2026-12-15' || day>'2027-01-10') return null;
    if(surge(day))return transmission(day,0);
    const n=(Date.parse(day+'T00:00:00Z')-start)/86400000;
    const chance=quietChance(day);
    if(chance!=null)return [String(chance),'Visita del 19 de diciembre',memories[n%memories.length]];
    return signals[n] || null;
  }
  // A day's six automatic readings repeat on the next circuit.
  // The next day starts at a different point in the collection.
  function next(current,index,day=0) {
    const offset=day*7;
    const itemAt=i=>caught[(offset+i%6)%caught.length];
    const item=itemAt(index);
    return item[0]===current ? itemAt(index+1) : item;
  }
  const spoken = value => String(value).replace('∞','infinito').replace('²',' al cuadrado').replace('³',' al cubo').replace('+',' más ').replace('−','menos ').replace('12!','doce factorial').replace('½','un medio').replace('⅓','un tercio').replace('⅔','dos tercios').replace('¾','tres cuartos').replace('√','raíz de ').replace('π','pi');
  const seen = new Set();
  const storageKey=(mode,role,alert=false)=>`castori.radar.${alert?'picado':'boton'}.2026.v1.${mode}.${role}`;
  function watched(key) {
    try {return seen.has(key)||root.localStorage.getItem(key)==='1';} catch {return seen.has(key);}
  }
  function mark(key) {
    seen.add(key);
    try {root.localStorage.setItem(key,'1');}catch { /* In-memory fallback for this tab. */ }
  }

  let ctx, details, board, observer, film, current, auto=0, dayOffset=0;
  const eligible=()=>details?.isConnected && details.open && board?.isConnected && ctx.view()==='home' &&
    ['demo','live'].includes(ctx.mode()) && doc.body.dataset.access==='open' && !doc.hidden;
  function setNumber(node,value) {
    if(!node)return;
    node.textContent=value;
    const pct=doc.createElement('small');pct.textContent='%';node.append(pct);
    const meaning=board.dataset.radarReturn ? 'de fuerza de la señal' :
      `de probabilidad de ${board.dataset.radarCalm==='true'?'otra visita':'visita'}`;
    node.setAttribute('aria-label',`${spoken(value)} por ciento ${meaning}`);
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
    if(board.dataset.radarCalm!=='true')dayCell(board.querySelector('.vaca-forecast-day'),signal);
    if (action==='initial')return;
    if (ctx.motion() && board.dataset.radarPaused!=='true') {
      panel.querySelector('strong').animate?.([
        {transform:'translateY(-8px) rotate(-5deg) scale(.8)',opacity:.4},
        {transform:'translateY(1px) rotate(3deg) scale(1.09)',opacity:1,offset:.55},
        {transform:'none'}
      ],{duration:500,easing:'ease-out'});
    }
  }
  // One new number on the same beat as a new story. A daily offset keeps
  // the first surprise fresh even on short visits.
  function onTurn() {
    if(!eligible() || film || board.dataset.radarReturn || board.dataset.radarCalm==='true' || !board.querySelector('[data-radar-live]') ||
       !ctx.motion() || board.dataset.radarPaused==='true' || doc.querySelector('dialog[open]'))return;
    display(board.dataset.radarAnomaly==='true' ? transmission(board.dataset.forecastDay,++auto) : next(current,auto++,dayOffset),'watch');
  }
  function sync(){
    if(film && (!board?.isConnected||!details?.open||doc.body.dataset.access!=='open'||doc.hidden))film.finish(false);
    if(!board?.isConnected||board.hidden||board.closest('[hidden]'))return;
    const summary=details.querySelector('summary');
    const day=board.dataset.forecastDay, signal=reading(day);
    if(!signal)return;
    const calm=quietChance(day)!=null;
    const alert=board.dataset.radarAnomaly==='true';
    const trip=voyage();
    if(!summary.querySelector('[data-radar-summary]')){
      summary.insertAdjacentHTML('beforeend','<b data-radar-summary></b>');
    }
    if(trip) {
      if(details.dataset.radarReturn!==trip.phase) film?.finish(false);
      details.dataset.radarReturn=trip.phase;
      details.dataset.radarAnomaly='false';
      board.dataset.radarCalm='false';
      board.classList.add('rmc-active');
      summary.querySelector('small').textContent=trip.route+' · El último lazo';
      setNumber(summary.querySelector('[data-radar-summary]'),signal[0]);
      return;
    }
    if(details.dataset.radarReturn || board.dataset.radarCalm!==String(calm) || details.dataset.radarAnomaly!==String(alert)){
      delete details.dataset.radarReturn;
      details.dataset.radarAnomaly=String(alert);
      board.dataset.radarCalm=String(calm);
      board.querySelector('[data-radar-live]')?.remove();
      film?.finish(false);
    }
    if(!board.querySelector('[data-radar-live]')) {
      summary.querySelector('small').textContent=alert?'¡Anomalía! La Vaca cae en picado':calm?'La Vaca ya ha venido · Otra visita hoy':'La Mugidora ha tocado un botón';
      dayOffset=(Date.parse(board.dataset.forecastDay+'T00:00:00Z')-start)/86400000;
      auto=0;
      board.classList.add('rmc-active');
      board.querySelector('.vaca-forecast-heading').insertAdjacentHTML('afterend',`<section class="rmc-live" data-radar-live aria-label="Probabilidad de ${calm?'otra ':''}visita hoy">
        <div class="rmc-digits"><span>${alert?'SEÑAL DE VISITA':calm?'OTRA VISITA HOY':'VISITA HOY'}</span><strong></strong></div>
        <div class="rmc-message"><span data-live-kind></span><blockquote></blockquote></div>
        <button type="button" class="rmc-replay" data-radar-replay><i class="rmc-button" aria-hidden="true"></i>${alert?'Ver el picado':calm?'Recordar viaje':'Ver película'}</button>
      </section>`);
      display(signal);
      if(calm)return;
      board.querySelectorAll('.vaca-forecast-day').forEach(cell=>{
        const date=cell.querySelector('time')?.dateTime;
        if(quietChance(date)==null)dayCell(cell,reading(date));
      });
      if(alert){
        board.querySelector('.vaca-forecast-note').textContent='Castori ha perdido la cuenta al pasar del 100 %. El único dato confirmado es un MUUU cada vez más cerca.';
        return;
      }
      board.querySelector('.vaca-forecast-note').textContent='La Vaca ha hecho las cuentas con las pezuñas. Ni el infinito confirma una visita ni el cero la descarta.';
      board.querySelector('.vaca-forecast-intro').textContent='«Patita, mira el número. Pero no mucho rato, que se pone nervioso».';
    }
  }
  function reveal(){
    if(!eligible())return;
    const title=board.querySelector('h3');
    title.tabIndex=-1;title.focus({preventScroll:true});
    board.scrollIntoView({block:'start',behavior:'instant'});
  }
  function toggle() {
    root.CastoriVacaRadar.refresh();
    if(!eligible() || !board.querySelector('[data-radar-live]')){film?.finish(false);return;}
    const key=storageKey(ctx.mode(),ctx.role(),board.dataset.radarAnomaly==='true');
    if(!board.dataset.radarReturn && board.dataset.radarCalm!=='true' && !watched(key) && !doc.querySelector('dialog[open]')){
      if(play())mark(key);
    }else if(!film)reveal();
  }
  function click(event) {
    const b=event.target.closest('button');
    if(!eligible()||!b||b.disabled||film)return;
    if (b.hasAttribute('data-radar-replay'))play();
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
    observer.observe(board,{attributes:true,attributeFilter:['data-forecast-day','data-radar-paused','data-radar-anomaly','data-radar-return','hidden']});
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
    if(film||!eligible()||board.dataset.radarReturn==='delivered')return false;
    const reduced=!ctx.motion()||board.dataset.userPaused==='true';
    const done=toRadar=>{
      film=null;doc.body.classList.remove('rmc-showing');
      root.CastoriVacaRadar.refresh();
      if(toRadar)reveal();
    };
    const player=board.dataset.radarAnomaly==='true' ? root.CastoriPicado : root.CastoriRadarMovie;
    film=board.dataset.radarReturn ? root.CastoriDespiste?.show({reduced,done})
      : player?.show({reduced,arrived:board.dataset.radarCalm==='true',done});
    if(!film){reveal();return false;}
    doc.body.classList.add('rmc-showing');root.CastoriVacaRadar.refresh();
    return true;
  }
  root.CastoriRadarChaos={reading,next,storageKey,init,mount,clear,play};
})(typeof window === 'undefined' ? globalThis : window);
