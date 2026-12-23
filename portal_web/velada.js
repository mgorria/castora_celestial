/* Fiction only. A clipping and its conversation share a cast and an episode.
   The blanket keeps a public edition or story key, never a message or recording. */
(function (root) {
  'use strict';
  const cast = {
    c: ['Castori', 'castori.png'],
    m: ['Mimosuga', 'mimosuga.png'],
    v: ['La Vaca Mágica', 'vaca-v2.png'],
    s: ['Doctor Salchicher', 'salchicher.png'],
    d: ['Dulcimiel', 'dulcimiel.png'],
    p: ['Patita']
  };
  // Original sample set for the separate demo. Live reading always uses the server clock.
  const issues = [
    {
      section: 'Investigación', headline: 'Catorce metros de papel y ni un solo recorte',
      lead: 'El rollo del almacén ha amanecido en los huesos. Un hilo dorado cruza el pasillo, sube cinco escalones y se pierde bajo la puerta del establo. La única testigo dice que ya estaba así cuando llegó.',
      portrait: 'v', caption: 'La testigo, momentos antes de irse.',
      brief: ['Economía', 'Se agota la cinta adhesiva', 'Una compradora con capa burdeos ha pedido «lo justo para un nudito». Se ha llevado también el expositor.'],
      column: ['Fe de erratas', 'Donde ayer decía «vaca responsable» debía decir «vaca presuntamente responsable».'],
      title: '¿Quién tiene las tijeras?', place: 'En la mesa de envolver',
      lines: [['m', '¿Alguien ha visto mis tijeras?'], ['c', '¿Las de envolver regalos?'], ['m', 'Sí, las de mango rojo.'], ['v', 'Yo me voy.'], ['c', 'Nadie te ha preguntado nada.'], ['v', '¡POR ESO!']],
      choices: [
        ['Mira debajo de la capa.', 'v', '¡Patita! ¡Que por ahí se empieza a desenvolver una vaca entera!'],
        ['Te cubro. Corre.', 'c', 'Consta en acta que, durante un instante, he estado mirando al techo.']
      ]
    },
    {
      section: 'Sociedad', headline: 'Mimosuga invita a tres y meriendan diecisiete',
      lead: 'La anfitriona ha ido encajando taburetes entre las sillas hasta que la mesa, por iniciativa propia, ha sacado dos alas. En el último recuento quedaba un sitio junto a la ventana.',
      portrait: 'm', caption: 'La anfitriona reserva el sitio de la ventana.',
      brief: ['Desde el café', 'La porción de cortesía', 'La Señora Migaja defiende que al enderezar el borde del bizcocho los recortes no cuentan. El bizcocho ya es redondo.'],
      column: ['Anuncio por palabras', 'Se busca la dueña de un sombrero de paja. De momento lo está ocupando un perro de pelo rizado.'],
      title: 'La silla de la ventana', place: 'A la hora de merendar',
      lines: [['d', 'He traído tres platos.'], ['m', 'Ponlos ahí, al lado de los otros catorce.'], ['d', '¿Y esa silla vacía?'], ['m', 'Es la de Patita. Desde ahí se ven los trenes.'], ['c', 'El tren pasa una vez al día.'], ['m', 'Ya. Y hoy le hemos pedido que pase despacio.']],
      choices: [
        ['¡Ya veo la locomotora!', 'm', 'Saca el pañuelo, que el maquinista nos busca en esta ventana.'],
        ['Hazme un huequito a tu lado.', 'd', 'Toma, te cambio el sitio. Desde aquí también se alcanza la tarta.']
      ]
    },
    {
      section: 'Sucesos', headline: 'El reloj del zaguán da las cinco dos veces',
      lead: 'A las cinco en punto se sirvió el té. A las cinco y cuatro volvieron a ser las cinco en punto. Antes de que llegara el relojero, el vecindario había aprovechado para repetir.',
      portrait: 'c', caption: 'Castori abrió dos actas a la misma hora.',
      brief: ['Entrevista', '«Me faltaba un sorbo»', 'El relojero ha consultado al péndulo. Según sus declaraciones, la cucharilla seguía dando vueltas y le pareció de mala educación avanzar.'],
      column: ['Aviso de la oficina', 'Quien haya llegado tarde a la primera merienda puede presentar el justificante de la segunda.'],
      title: 'Un minuto prestado', place: 'Bajo el reloj del zaguán',
      lines: [['c', 'Tengo aquí dos actas de las cinco.'], ['s', 'La segunda tiene una mancha de leche.'], ['m', 'Esa es la primera. En la segunda ya se había acabado.'], ['c', 'Voy a necesitar que alguien me preste un minuto.'], ['v', 'El mío te lo doy, pero me lo devuelves en domingo.']],
      choices: [
        ['Te presto uno de lunes.', 'c', 'Recibido. Te lo guardo en la cajita de los festivos.'],
        ['¿Y si paramos el reloj?', 'm', 'Lleva parado un buen rato, mi vida. Ahora lo que oyes es la cucharilla.']
      ]
    },
    {
      section: 'Crónica local', headline: 'Una cesta de magdalenas se pone a roncar',
      lead: 'La redacción ha enviado a un corresponsal a la cocina. Tras levantar con cuidado el paño de cuadros, el enviado ha visto primero una trufa marrón y después dos orejas de rizos.',
      portrait: 's', caption: 'El doctor insiste en que se hable bajito.',
      brief: ['Deportes', 'Récord de puntillas', 'Dulcimiel ha cruzado la cocina con ocho platos, siete cucharillas y una campanilla en equilibrio. Sigue durmiendo el campeón.'],
      column: ['Última hora', 'Las magdalenas aparecen en la camita de Donetito, arropadas y en perfecto orden.'],
      title: 'Operación puntillas', place: 'En el umbral de la cocina',
      lines: [['s', 'Silencio. Se le mueve una oreja.'], ['d', '¿Puedo pasar con la bandeja?'], ['s', 'Sí. Lo que me preocupa es el cencerro.'], ['v', '¡Lo llevo envuelto en un calcetín!'], ['s', 'Estupendo. ¿Hay otro para la voz?']],
      choices: [
        ['Yo llevo la bandeja.', 'd', 'Tú por aquí, yo por allá y a la de tres… Ya está. ¡Ni una cucharilla!'],
        ['Hagamos una siesta colectiva.', 'v', 'Pido el lado de la cesta que huele a limón.']
      ]
    },
    {
      section: 'El tiempo', headline: 'Lluvia fina dentro de un paraguas cerrado',
      lead: 'Tía Lironda se ha traído una llovizna de su último viaje. Al sacudir el paraguas en el jardín, la lluvia ha preguntado dónde estaban las violetas y se ha quedado toda la tarde.',
      portrait: 'd', caption: 'Dulcimiel, corresponsal en el jardín.',
      brief: ['Jardinería', 'Ensayo de campanillas', 'Una gota por flor basta para tocar las cuatro primeras notas. Para la quinta hará falta una escalera.'],
      column: ['Objetos perdidos', 'Se ha encontrado un arcoíris de bolsillo en el felpudo. Para recogerlo, indicar de qué color empieza.'],
      title: 'Un paraguas para dos', place: 'En la puerta del jardín',
      lines: [['d', 'Gotea en la maceta de las violetas.'], ['m', 'Déjala un poco, que viene de muy lejos.'], ['c', '¿La maceta?'], ['m', 'La lluvia, hombre.'], ['d', 'Ahora está pidiendo una vuelta en regadera.']],
      choices: [
        ['Que venga a mojarme las patitas.', 'm', 'Le he dicho que vaya por el camino corto. Asoma una patita y verás.'],
        ['Le presto mis botas.', 'd', '¡Qué bien! Así puede volver dando saltos por los charcos.']
      ]
    },
    {
      section: 'Cultura', headline: 'La biblioteca estrena una balda de finales sueltos',
      lead: 'Al ventilar la sala de lectura se han volado tres últimas páginas. Castori ha recogido un beso, un viaje en barca y una receta de buñuelos. Cada lector podrá elegir cómo termina su libro.',
      portrait: 'c', caption: 'El bibliotecario aún tiene harina en la manga.',
      brief: ['Crítica literaria', 'Un desenlace redondo', 'Mimosuga ha elegido la receta para una novela de viajes. Asegura que la travesía gana mucho con azúcar por encima.'],
      column: ['Carta a la redacción', '«El beso que falta lo llevo pegado en la frente. ¿Es preciso devolverlo?». Firmado, una lectora.'],
      title: 'Se busca el último renglón', place: 'En la sala de lectura',
      lines: [['c', 'A este cuento le falta el final.'], ['v', 'Y entonces apareció una vaca guapísima.'], ['c', 'Es un manual de encuadernación.'], ['v', 'Y entonces apareció una vaca guapísima con cola.'], ['m', 'De pegar, supongo.']],
      choices: [
        ['Y se quedó pegada a la portada.', 'v', '¡Perfecto! Ahora necesito que me pases de página.'],
        ['Yo elijo el final de la barca.', 'm', 'Pues sube, sol mío. Hay dos remos y la tarde entera.']
      ]
    },
    {
      section: 'Vida del barrio', headline: 'Un ovillo azul completa la vuelta al pueblo',
      lead: 'Se le escapó a Brumilda cuesta abajo. Al alcanzarlo, la ovejita descubrió que el hilo había pasado de casa en casa y que cada vecina había tejido un pedacito por el camino.',
      portrait: 'm', caption: 'Mimosuga reconoce el punto de su vecina.',
      brief: ['Moda', 'Bufanda para un puente', 'La prenda mide veintiún pasos de tortuga. La barandilla se la ha probado y no ha querido devolverla.'],
      column: ['Servicio de recados', 'Se ruega a todo el que esté sujetando el cabo azul que tire dos veces. A Brumilda le gustaría saber si ha llegado al río.'],
      title: 'El hilo que llama a la puerta', place: 'En el puente del río',
      lines: [['m', 'Tira dos veces, despacito.'], ['d', 'Una… y dos.'], ['c', 'En la oficina acaba de sonar el timbre.'], ['m', 'Entonces el hilo está bien puesto.'], ['d', '¿Y si tiramos tres?'], ['c', 'Se me sube la persiana.']],
      choices: [
        ['Tiro tres veces.', 'c', 'Buenas tardes, Patita. ¡Qué bien te veo desde aquí!'],
        ['Anudo un lazo para Brumilda.', 'm', 'Mira el otro extremo. Te ha contestado con una flor de lana.']
      ]
    }
  ];
  const books = [
    {
      title: 'El tren de las ventanas encendidas',
      letter: 'Te he dejado la infusión en la mesita, Patita. Si te duermes a mitad del viaje, yo me encargo de avisar al revisor.',
      paragraphs: [
        'Aquel tren tenía una estación en el fondo de mi costurero. La descubrí una noche en que andaba yo buscando un botón de nácar para el camisón. Metí la pata entre los carretes y, en vez del botón, saqué un billete.',
        '«Ida y vuelta. Ventanilla. Salida en cuanto se duerma el último gorrión». Me asomé al balcón. Solo quedaba uno despierto, empeñado en colocar una pajita que le sobresalía del nido.',
        'Me dio tiempo a ponerme el chal, a coger dos mandarinas y a dejarle a Caparantonio una nota en la cocina. Iba por la mitad de mi firma cuando oí el silbido.',
        'Por la ranura del costurero asomó una locomotora azul. Dio una vuelta a la mesa, frenó delante de mí y abrió sus puertecitas de latón. Dentro, con un sombrero tan ancho que ocupaba dos asientos, estaba Tía Lironda.',
        '—Vamos, mujer, que en la próxima curva se ve mi escuela. Te he guardado el asiento bueno.',
        'Yo no sabía cómo iba a caber allí. Di un paso y ya estaba sentada a su lado, con las mandarinas en el regazo y los pies en un escabel de terciopelo.',
        'El tren salía por la ventana de mi cuarto, cruzaba los tendederos y se metía en un campo de hierba altísima. En cada tallo había una ventana encendida. Por unas se veía cenar a una familia. Por otras se veía una cocina vacía, con los platos puestos a escurrir.',
        'Tía Lironda me dio un codazo.',
        '—Ahora.',
        'Pasamos tan cerca de una escuela que pude leer la fecha en la pizarra. En el último pupitre una liebre menuda hacía dibujos en el margen de un cuaderno. La punta de una de sus orejas estaba mojada de tinta.',
        '—Mira que me lo decía mi madre —murmuró mi amiga, tocándose la oreja.',
        'Pelamos las mandarinas sin hablar. Yo iba pensando qué ventana me gustaría encontrar a mí. Se me ocurrían días de fiesta, el baile de la plaza, una excursión al mar. Hasta ensayé el saludo que haría si me veía pasar.',
        'Y de pronto apareció un martes.',
        'Un martes cualquiera, de esos en los que se friega el suelo y se dejan las sillas boca abajo sobre la mesa. Yo estaba en el pasillo con el cubo. Caparantonio volvía de comprar el pan.',
        'En cuanto vio que el suelo estaba mojado, se quitó las zapatillas. Se quedó en el umbral, alargó el brazo todo lo que pudo y me ofreció el pico de la barra.',
        'Yo lo partí en dos y le devolví la mitad.',
        '—¿Quiere que paremos? —preguntó el revisor.',
        'Le pedí que fuéramos un poquito más despacio. Lo justo para ver cómo se le caían a Caparantonio las migas en las puntas de los calcetines. Tenía yo olvidados aquellos calcetines. Eran verdes, con una raya amarilla.',
        'Cuando la ventana se quedó atrás, Tía Lironda me puso en la mano el último gajo de mandarina.',
        '—A mí también me gustan mucho los martes —dijo.',
        'El viaje de vuelta lo hice medio dormida. Recuerdo que alguien me colocó bien el chal y que al llegar a la mesa de mi cuarto la locomotora dio un silbidito tan bajo que el gorrión siguió durmiendo.',
        'En la cocina había luz. Caparantonio estaba sentado en una silla, leyendo la media firma que yo le había dejado.',
        '—¿Has encontrado el botón? —me preguntó.',
        'Entonces me acordé del camisón. Busqué en el bolsillo del chal y allí estaba el botón de nácar, cosido con cuatro puntadas al billete de vuelta.',
        'Lo guardo todavía, nietecita. En el reverso, con la letra inclinada de Tía Lironda, pone «Para otro martes».'
      ]
    },
    {
      title: 'La orquesta de los charcos',
      letter: 'Hoy he abierto un poquito la ventana para que oigas el jardín desde la cama. He puesto la tetera al fuego. Mientras se hace la tila, te cuento lo del concierto.',
      paragraphs: [
        'Primero sonó una nota muy grave. Luego otra igual. Después, una tan fina y tan larga que Donetito levantó la cabeza de golpe y se quedó mirando la pata de mi butaca.',
        '—Por ahí abajo no va a ser, pequeño. Vamos a mirar fuera.',
        'Había llovido toda la tarde. Las baldosas del patio brillaban como si alguien las hubiera untado de miel y de la canaleta caía una gota, después otra, después dos juntas.',
        'Donetito salió el primero, con su pelo marrón recién peinado. Volvió a buscarme con una oreja chorreando. En los rizos de la otra llevaba una hoja de geranio.',
        'A cada paso que daba, sonaba una nota distinta.',
        'Le sequé las patas. Silencio. Dio una vuelta por la alfombra. Nada. Puso una patita en el primer charco y el patio entero hizo «do».',
        'Hice yo la prueba con el pie izquierdo. También «do». En el charco que se había formado junto al cubo sonó un «mi» precioso, y en el que había debajo del limonero encontramos un «sol» que nos hizo cosquillas en la tripa.',
        'A esas alturas se había asomado Caparablanda por encima de la tapia.',
        '—¿Os importa tocar algo que sepa bailar?',
        'Nos quedamos los dos mirándola. Bueno, yo la miré a ella. Donetito miró el trozo de pan que llevaba en la mano.',
        'Caparablanda entró por la puerta del jardín, se recogió las faldas y nos enseñó un vals que bailaba de joven. Un paso largo, dos cortitos y media vuelta. Un paso largo, dos cortitos y media vuelta.',
        'El inconveniente era que, para tocar el vals entero, había que pasar por un charco que quedaba al otro lado de la tapia, en el patio de la Señora Migaja.',
        'Llamamos a la puerta.',
        '—Venimos a pedirte prestado un fa.',
        'La Señora Migaja dejó el delantal en el respaldo de una silla, se calzó las botas de agua y fue a probar todos sus charcos. Tenía dos fas, uno de ellos un poco ronco, y un si que le pareció demasiado agudo para aquellas horas.',
        'Acordamos que, cada vez que Caparablanda levantara un pañuelo, la Señora Migaja daría un salto en el fa bueno.',
        'La primera vez levantó el pañuelo para sonarse la nariz y nos adelantamos todos. La segunda, Donetito se sentó en el mi. La tercera salió tan bien que, al terminar, oímos aplausos.',
        'Las ventanas de la calle estaban llenas de vecinos en camisón. Alguno llevaba la almohada debajo del brazo. En el piso de arriba, dos ratoncitos bailaban el vals encima de una caja de zapatos.',
        'Nos pidieron otra pieza. Yo ya tenía los pies algo fríos, de modo que nos sentamos en el escalón a pensar en una canción cortita.',
        'Fue entonces cuando empezó a soplar el aire.',
        'Una hoja de limonero cayó en el sol. Otra, más pequeña, rozó el borde del mi. La canaleta soltó de golpe las cuatro gotas que le quedaban, y desde el otro lado de la tapia llegó, puntualísimo, el fa.',
        'Nadie levantaba el pañuelo. El jardín se sabía la canción.',
        'Nos quedamos escuchando hasta que se apagó la luz del último balcón. La Señora Migaja nos pasó por encima de la tapia una toalla grande, todavía caliente de la plancha.',
        'Envolví a Donetito y me lo llevé a casa. Ya dormido, con la nariz escondida bajo mi codo, movía las patas al compás.',
        'Un paso largo, dos cortitos y media vuelta.',
        'A la mañana siguiente los charcos se habían secado. Solo quedaba uno diminuto en la huella de mi zapatilla. Me agaché a escucharlo antes de barrer el patio.',
        'Tan bajito, Patita, que tuve que acercar la oreja a la baldosa. Allí dentro, alguien estaba afinando.'
      ]
    },
    {
      title: 'Una carta para la luna de abajo',
      letter: 'Patita, esta noche te escribo desde el porche. Hay luna en el cielo y otra en el río. A una de las dos le debo una carta desde hace mucho. Te la voy a leer.',
      paragraphs: [
        'Querida luna de abajo, perdona que haya tardado tanto en contestarte. He probado con tres clases de papel y con una hoja de lechuga. De momento, lo único que ha llegado a la otra orilla ha sido la lechuga.',
        'Me preguntas si me acuerdo de aquella noche en que te llevamos a dar un paseo. ¡Cómo no me voy a acordar! Si todavía tengo en la entrada el cubo de esmalte azul con el asa torcida.',
        'Habíamos ido al río a buscar una aguja de tejer que se le había caído a Brumilda desde el puente. Ella miraba entre los juncos y yo removía los guijarros con la punta de un palo.',
        'Al levantar una piedra redonda vi una esquina de papel. Tiré con mucho cuidado. Era un sobre cerrado con una escama de plata. Dentro había una pregunta escrita con una letra que se movía un poco.',
        '«¿Cómo se ve el río desde arriba?»',
        'Levanté la vista. En el cielo, la luna estaba a lo suyo, asomada por detrás de un tejado. Miré al agua. Allí estabas tú, esperando.',
        'Brumilda leyó el recado dos veces.',
        '—Podemos subirla al puente en mi cesta.',
        'Probamos primero con la cesta. El agua se escapó entre los mimbres y tú volviste al río en siete pedazos, que se juntaron enseguida. Me acuerdo de lo que te reíste al verte siete narices.',
        'Fui a casa por el cubo. Cuando volví, Brumilda había tejido una bufanda para el asa, porque el metal por la noche está helado y nos quedaba una buena caminata.',
        'Te recogimos con un poquito de agua y un renacuajo que quiso venir también. Nos repartimos el peso y subimos muy despacio la cuesta del molino.',
        'A mitad del camino nos pediste que parásemos. Yo pensé que ibas incómoda. Querías ver una cosa que se encendía y se apagaba detrás de un zarzal.',
        'Era una luciérnaga. En el río las habías visto cientos de veces, me dijiste, pero siempre de barriga. Aquella noche pudiste verle las alas.',
        'Al llegar al puente, dejamos el cubo sobre el pretil y esperamos a que el agua se quedara quieta.',
        '—¿Qué ves? —preguntó Brumilda.',
        '—Un camino de plata que se dobla al fondo. Y una piedra grande. Y dos cabezas muy juntas.',
        'Nos apartamos un poco para que vieras mejor.',
        '—¡Volved, volved! Que estaba contando las pecas.',
        'Tú me contaste once. Brumilda dice que eran doce y que la última me la tapaba el borde de las gafas. Esta mañana he intentado contármelas en el espejo. Siempre pierdo la cuenta cuando llego a la nariz.',
        'Después te llevamos de vuelta. El renacuajo se bajó antes, en una charquita que le venía mejor para ir a su casa. En cuanto tocaste el río, encendiste un caminito de luz hasta los juncos.',
        'Y allí, apoyada en dos tallos como si estuviera tendida al sol, apareció la aguja de Brumilda.',
        'Esta vez te mando la carta en un barquito de corteza. Caparantonio le ha puesto una vela de pañuelo y un timón de cáscara de nuez. Ha insistido en probarlo en la bañera. Según él, navega de maravilla, incluso con jabón.',
        'He repasado los dobleces del sobre con la uña, igual que hiciste tú. Y, a falta de una escama de plata, he puesto un pétalo de jazmín.',
        'Si llega a tus manos, enciende dos veces el agua junto a mi porche. Estaré allí un ratito, con la labor en el regazo.',
        'Y si te apetece otro paseo, avisa. He dejado el cubo preparado junto a la puerta. En el fondo hay un taburete de corcho.',
        'Es por si viene el renacuajo.'
      ]
    }
  ];

  const dayMs = 86400000;
  const madrid = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' });
  const dateline = new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', dateStyle: 'full' });
  const shortDate = new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', dateStyle: 'medium' });
  const dayKey = ms => new Date(ms).toISOString().slice(0, 10).replace(/-/g, '');
  const todayMs = () => Date.parse(madrid.format(ctx.date()) + 'T00:00:00Z');
  const issueIndex = ms => ((ms - Date.UTC(2026, 11, 15)) / dayMs % issues.length + issues.length) % issues.length;
  const nightClock = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', hourCycle: 'h23' });
  // Keep the same bedtime story across midnight, including the two clock changes.
  const bookIndex = () => (todayMs() / dayMs - (Number(nightClock.format(ctx.date())) < 20 ? 1 : 0)) % books.length;
  const replyFor = date => 1 + Math.abs(Math.floor((date - Date.UTC(2026, 11, 15)) / (7 * dayMs))) % 2;
  let ctx, current, pending;

  function parseDemo(id) {
    if (ctx.mode() !== 'demo' || typeof id !== 'string') return;
    if (id === 'night') return { kind: id, index: bookIndex() };
    if (id === 'talk') return { kind: id, index: issueIndex(todayMs()) };
    const exact = /^(talk|night)-(\d)(?:-([12]))?$/.exec(id);
    if (exact) {
      const [, kind, i, choice] = exact;
      if (kind === 'night' ? !books[i] || choice : !issues[i]) return;
      return { kind, index: Number(i), choice: Number(choice || 0) };
    }
    const paper = /^paper-(\d{4})(\d{2})(\d{2})$/.exec(id);
    if (id !== 'paper' && !paper) return;
    const date = paper ? Date.UTC(+paper[1], +paper[2] - 1, +paper[3]) : todayMs();
    if (paper && (dayKey(date) !== id.slice(6) || date > todayMs())) return;
    return { kind: 'paper', index: issueIndex(date), date };
  }

  function title(id) {
    const item = parseDemo(id);
    if (!item) return '';
    if (item.kind === 'paper') return 'El Castori Ilustrado · ' + shortDate.format(item.date);
    return item.kind === 'night' ? books[item.index].title : issues[item.index].title;
  }

  function stop() {
    pending?.abort();
    pending = null;
    if (!current) return;
    const before = current;
    current = null;
    before.dispose();
  }

  // Bind to the new article only, so no delegated listener survives a replacement.
  function show(kind, html) {
    stop();
    ctx.showModal(`<article class="velada vl-${kind}${ctx.motion() ? '' : ' vl-still'}">${html}</article>`);
    const host = document.querySelector('#modal-content > .velada');
    const dialog = host.closest('dialog');
    const viewport = host.parentElement;
    viewport.scrollTop = 0;
    dialog.scrollTop = 0;
    const find = sel => host.querySelector(sel);
    find('#modal-title').focus({ preventScroll: true });
    const actions = {};
    let timer;
    function click(event) {
      const button = event.target.closest('[data-vl]');
      if (button && host.contains(button)) actions[button.dataset.vl]?.(button);
    }
    host.addEventListener('click', click);
    const page = current = {
      host, find, actions,
      active: () => current === page && host.isConnected && dialog.open,
      wait(fn, ms) {
        clearTimeout(timer);
        timer = setTimeout(() => { if (page.active()) fn(); }, ms);
      },
      resetScroll() {
        viewport.scrollTop = 0;
        dialog.scrollTop = 0;
        find('#modal-title').focus({ preventScroll: true });
      },
      dispose() {
        clearTimeout(timer);
        host.removeEventListener('click', click);
        document.removeEventListener('visibilitychange', hide);
        root.removeEventListener('pagehide', hide);
        page.pause?.();
      }
    };
    function hide(event) {
      if (document.hidden || event.type === 'pagehide') page.pause?.();
    }
    document.addEventListener('visibilitychange', hide);
    root.addEventListener('pagehide', hide);
    actions.save = b => {
      if (ctx.remember(b.dataset.key) === false) {
        b.textContent = 'Volver a intentar guardar';
        return;
      }
      b.innerHTML = ctx.icon('check') + 'Cosido a la manta';
      b.disabled = true;
    };
    return page;
  }
  const button = (action, label, attrs = '') => `<button type="button" class="vl-btn" data-vl="${action}" ${attrs}>${label}</button>`;
  const save = id => root.CastoriQuilt?.button(id) ??
    button('save', ctx.icon('heart') + 'Guardar en la manta', `data-key="${id}"`);
  const heading = label => `<h2 id="modal-title" tabindex="-1">${label}</h2>`;
  const portrait = (who, alt = '') => `<img src="assets/${cast[who][1]}" alt="${alt}" width="88" height="88">`;

  function newspaper({ date, item }, daily) {
    const page = show('paper', `
      <header class="vl-print-head">
        <span class="vl-kicker">La Castora Celestial</span>
        ${heading('El Castori Ilustrado')}
        <time datetime="${new Date(date).toISOString().slice(0, 10)}">${dateline.format(date)}</time>
      </header>
      <section class="vl-front">
        <div><small class="vl-kicker">${ctx.esc(item.section)}</small>
          <h3>${ctx.esc(item.headline)}</h3>
          <p>${ctx.esc(item.lead)}</p>
        </div>
        <figure>${portrait(item.portrait, cast[item.portrait][0])}<figcaption>${ctx.esc(item.caption)}</figcaption></figure>
      </section>
      <div class="vl-columns">
        <section><small class="vl-kicker">${ctx.esc(item.brief[0])}</small><h4>${ctx.esc(item.brief[1])}</h4><p>${ctx.esc(item.brief[2])}</p></section>
        <aside><small class="vl-kicker">${ctx.esc(item.column[0])}</small><p>${ctx.esc(item.column[1])}</p></aside>
      </div>
      <div class="vl-actions">
        ${daily ? button('talk', ctx.icon('chat') + 'Ir a la tertulia', 'data-solid') : ''}
        ${save('paper-' + dayKey(date))}
      </div>
      <p class="vl-tomorrow">${daily ? 'A medianoche, Castori vuelve a poner en marcha la imprenta.' : 'Un recorte que Brumilda guardó para ti.'}</p>`);
    page.stitch = 'paper-' + dayKey(date);
    if (daily) page.actions.talk = () => root.CastoriVelada.open('talk');
  }

  function conversation({ index, choice = 0, item, reply, answer: chosen }, replay = false) {
    const page = show('talk', `
      <header class="vl-talk-head">
        <span class="vl-kicker">${ctx.esc(item.place)}</span>
        ${heading(ctx.esc(item.title))}
        <span class="vl-flourish" aria-hidden="true">✦</span>
      </header>
      <div class="vl-voices" role="log" aria-label="La tertulia" aria-live="polite"></div>
      <div class="vl-talk-controls"></div>`);
    const { actions, find } = page;
    const stage = find('.vl-voices');
    const footer = find('.vl-talk-controls');
    const key = 'talk-' + index;
    let shown = 0;

    function line(who, text) {
      stage.insertAdjacentHTML('beforeend', `<div class="vl-voice vl-voice-${ctx.esc(who)}">
        ${who === 'p' ? '<span aria-hidden="true">P</span>' : portrait(who)}
        <p><b>${cast[who][0]}</b>${ctx.esc(text)}</p>
      </div>`);
    }
    function finish(answer, focus = false) {
      if (answer) {
        const [text, speaker, reply] = chosen;
        line('p', text);
        line(speaker, reply);
      }
      page.stitch = key + (answer ? '-' + answer : '');
      footer.innerHTML = `${answer || replay ? '' : `<fieldset><legend>¿Te apuntas, Patita?</legend><div class="vl-actions">${button('join', ctx.esc(chosen[0]))}</div></fieldset>`}
        <div class="vl-actions">${save(page.stitch)}</div>
        <p class="vl-tomorrow">${replay ? 'Una charla que se quedó cosida a tu manta.' : 'Mañana nos volvemos a sentar juntos. Te guardamos la silla.'}</p>`;
      if (focus) footer.querySelector('button:not(:disabled)')?.focus();
    }
    function reveal() {
      if (shown === item.lines.length) return;
      do {
        line(...item.lines[shown++]);
      } while (!ctx.motion() && shown < item.lines.length);
      if (shown === item.lines.length) {
        finish(choice);
      } else {
        page.wait(() => reveal(), 1450 + 16 * item.lines[shown - 1][1].length);
      }
    }
    if (!replay) actions.join = () => {
      if (shown !== item.lines.length) return;
      delete actions.join;
      finish(reply, true);
    };
    reveal();
  }

  // A noise loop and filtered crackles; generated only after an explicit press.
  function ambience(page, report) {
    const Audio = root.AudioContext || root.webkitAudioContext;
    let audio;
    const loops = new Map();
    function stopAll() {
      loops.forEach((node, key) => {
        node.stop();
        page.find('[data-vl="' + key + '"]').setAttribute('aria-pressed', 'false');
      });
      loops.clear();
      if (audio) audio.close().catch(() => {});
      audio = null;
    }
    function toggle(b) {
      const key = b.dataset.vl;
      if (loops.has(key)) {
        loops.get(key).stop();
        loops.delete(key);
        b.setAttribute('aria-pressed', 'false');
        if (!loops.size) stopAll();
        return;
      }
      report('');
      try {
        const engine = audio ||= new Audio();
        const started = engine.resume();
        const rain = key === 'rain';
        const buffer = engine.createBuffer(1, engine.sampleRate * 6, engine.sampleRate);
        const data = buffer.getChannelData(0);
        let crackle = 0;
        for (let i = 0; i < data.length; i++) {
          if (!rain && Math.random() < 5 / buffer.sampleRate) crackle = Math.random() * 0.75;
          const swell = 0.76 + 0.1 * Math.sin(4 * Math.PI * i / data.length) + 0.08 * Math.cos(10 * Math.PI * i / data.length);
          data[i] = (2 * Math.random() - 1) * (rain ? swell : 0.16 * swell + crackle);
          crackle *= 0.994;
        }
        const loop = engine.createBufferSource();
        loop.buffer = buffer;
        loop.loop = true;
        const filter = engine.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = rain ? 2150 : 680;
        const gain = engine.createGain();
        gain.gain.value = 0;
        gain.gain.linearRampToValueAtTime(rain ? 0.13 : 0.58, engine.currentTime + 0.5);
        loop.connect(filter).connect(gain).connect(engine.destination);
        loop.start();
        loops.set(key, loop);
        b.setAttribute('aria-pressed', 'true');
        started.catch(() => {
          if (engine === audio) { stopAll(); report('El sonido está bloqueado. Puedes volver a intentarlo.'); }
        });
      } catch (_) {
        stopAll();
        report('Este dispositivo no puede reproducir el sonido ambiente.');
      }
    }
    page.actions.rain = page.actions.fire = toggle;
    return stopAll;
  }

  function storyteller(page, book, readPage, startParagraph, report) {
    const synth = root.speechSynthesis;
    const control = page.find('[data-vl="speak"]');
    let voice;
    function stopReading() {
      const reading = voice;
      voice = null;
      if (reading) synth.cancel();
      page.find('.vl-current')?.classList.remove('vl-current');
      control.textContent = 'Escuchar desde aquí';
      control.setAttribute('aria-pressed', 'false');
    }
    function say(index) {
      if (!page.active()) return;
      if (index >= book.paragraphs.length) return stopReading();
      readPage(index, true);
      // Keep requests short for devices that stop long utterances mid-story.
      const phrases = book.paragraphs[index].match(/[^.!?…]+[.!?…]*[»”]?/g) || [];
      function next() {
        if (!phrases.length) return say(index + 1);
        try {
          const line = new root.SpeechSynthesisUtterance(phrases.shift().trim());
          line.lang = 'es-ES';
          const voices = synth.getVoices();
          const spanish = voices.find(v => v.localService && /^es[-_]ES/i.test(v.lang)) ||
            voices.find(v => v.localService && /^es/i.test(v.lang));
          if (spanish) line.voice = spanish;
          line.rate = 0.9;
          line.onend = () => { if (page.active() && voice === line) next(); };
          line.onerror = () => { if (page.active() && voice === line) unavailable(); };
          voice = line;
          synth.speak(line);
        } catch (_) { unavailable(); }
      }
      next();
    }
    function unavailable() {
      stopReading();
      report('No hemos podido iniciar la voz del dispositivo. Puedes leer el cuento aquí.');
    }
    page.actions.speak = () => {
      if (voice) return stopReading();
      if (!synth || !root.SpeechSynthesisUtterance) return unavailable();
      report('');
      control.textContent = 'Parar la narración';
      control.setAttribute('aria-pressed', 'true');
      say(startParagraph());
    };
    return stopReading;
  }

  function bedtime({ index, book }) {
    const page = show('night', `
      <div class="vl-sky">
        <div class="vl-glows" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="vl-night-head">
          <span class="vl-kicker">La última luz de la casa</span>
          ${heading('Buenas noches, Patita')}
        </div>
      </div>
      <div class="vl-awake">
        <div class="vl-night-panel">
          <div class="vl-note">${portrait('m', 'Mimosuga')}<p>${ctx.esc(book.letter)}<em>Tu abuela Mimosuga</em></p></div>
          <div class="vl-actions vl-sound">
            ${button('rain', 'Lluvia', 'aria-pressed="false"')}
            ${button('fire', 'Chimenea', 'aria-pressed="false"')}
            ${button('sleep', ctx.icon('moon') + 'Apagar la casa', 'data-solid')}
          </div>
          <div class="vl-report" role="status"></div>
        </div>
        <section class="vl-reader" aria-labelledby="vl-story-title">
          <span class="vl-kicker">Un cuento de Mimosuga</span>
          <h3 id="vl-story-title">${ctx.esc(book.title)}</h3>
          <div class="vl-actions">
            ${button('speak', 'Escuchar el cuento', 'data-solid aria-pressed="false"')}
          </div>
          <p class="vl-tomorrow">Cada tarde, a las 20:00, Mimosuga abre otro cuento para ti.</p>
          <div class="vl-turn">
            ${button('prev', 'Anterior', 'aria-label="Página anterior"')}
            <span class="vl-number" role="status"></span>
            ${button('more', 'Siguiente', 'aria-label="Página siguiente"')}
          </div>
          <div class="vl-paragraphs" tabindex="-1"></div>
          <div class="vl-actions">
            ${button('turn', 'Pasar página')}
            ${save('night-' + index)}
            ${button('sleep', ctx.icon('moon') + 'Apagar la casa')}
          </div>
        </section>
      </div>
      <div class="vl-asleep" hidden>
        <p tabindex="-1" role="status">Ya puedes dormir tranquila, Patita. Yo me quedo de guardia.</p>
        <em>Castori</em>
        <div class="vl-actions">${button('wake', 'Volver a encender')}${button('close', 'Hasta mañana', 'data-solid')}</div>
      </div>`);
    const { host, actions, find } = page;
    const perPage = 4;
    const pages = Math.ceil(book.paragraphs.length / perPage);
    let at = -1;
    const words = find('.vl-paragraphs');
    const report = text => { find('.vl-report').textContent = text; };
    const silence = ambience(page, report);
    const stopReading = storyteller(page, book, render, () => at * perPage, report);
    page.pause = () => { stopReading(); silence(); };
    function render(index, spoken = false) {
      const target = Math.floor(index / perPage);
      if (target !== at) {
        at = target;
        const text = book.paragraphs.slice(at * perPage, (at + 1) * perPage);
        words.innerHTML = text.map(p => `<p>${ctx.esc(p)}</p>`).join('');
        find('.vl-number').textContent = (at + 1) + ' de ' + pages;
        find('[data-vl="prev"]').disabled = at === 0;
        find('[data-vl="more"]').disabled = at === pages - 1;
        find('[data-vl="turn"]').textContent = at === pages - 1 ? 'Volver al principio' : 'Pasar página';
      }
      Array.from(words.children).forEach((p, i) => p.classList.toggle('vl-current', spoken && i === index % perPage));
    }
    function turn(delta) {
      stopReading();
      render((at + delta + pages) % pages * perPage);
      if (ctx.motion()) words.animate?.([
        { opacity: .46, transform: 'perspective(850px) rotateY(' + (delta > 0 ? 21 : -21) + 'deg)', transformOrigin: delta > 0 ? 'left' : 'right' },
        { opacity: 1, transform: 'perspective(850px) rotateY(0)' }
      ], {duration: 380, easing: 'ease-out'});
      words.focus({ preventScroll: true });
      find('.vl-turn').scrollIntoView({ block: 'start' });
    }
    actions.prev = () => turn(-1);
    actions.more = actions.turn = () => turn(1);
    page.stitch = 'night-' + index;
    actions.sleep = () => {
      page.pause();
      host.classList.add('vl-dark');
      find('.vl-awake').hidden = true;
      find('.vl-asleep').hidden = false;
      find('.vl-asleep p').focus({ preventScroll: true });
      host.parentElement.scrollTop = 0;
    };
    actions.wake = () => {
      host.classList.remove('vl-dark');
      find('.vl-awake').hidden = false;
      find('.vl-asleep').hidden = true;
      page.resetScroll();
    };
    actions.close = () => ctx.close();
    render(0);
  }

  // Fetch only the requested item. Replays use permanent keys from Brumilda's quilt.
  // Cancel a pending read when the modal is replaced, closed or the account changes.
  async function live(id) {
    const saved = id.includes('-');
    const kind = id.split('-')[0];
    const title = {paper: 'El Castori Ilustrado', talk: 'La tertulia', night: 'Buenas noches, Patita'}[kind];
    const intro = {paper: 'Castori está doblando el periódico…', talk: 'Te están guardando una silla…', night: 'Mimosuga busca el marcapáginas…'}[kind];
    ctx.showModal(`<div class="eyebrow">CASA TOSICO</div>${heading(title)}<p role="status">${intro}</p>`);
    const controller = pending = new AbortController();
    try {
      const delivery = await ctx.bridge.velada(id, controller.signal);
      if (pending !== controller || ctx.mode() !== 'live' || !document.getElementById('modal').open) return;
      if (delivery?.kind !== kind || !Number.isInteger(delivery.index)
          || !(kind === 'night' ? delivery.book : delivery.item)
          || (kind === 'talk' && (!saved || delivery.choice) && !delivery.answer)) {
        throw Error('missing edition');
      }
      pending = null;
      if (kind === 'paper') newspaper({ ...delivery, date: Date.parse(delivery.day + 'T00:00:00Z') }, !saved);
      if (kind === 'talk') conversation(delivery, saved);
      if (kind === 'night') bedtime(delivery);
      if (!saved && (kind === 'paper' || kind === 'talk')) root.CastoriAnunciadores?.opened?.(kind);
      if (!saved) root.CastoriTormenta?.reading(kind);
    } catch (error) {
      if (controller.signal.aborted || ctx.mode() !== 'live' || !document.getElementById('modal').open) return;
      pending = null;
      ctx.showModal(`${heading(title)}<p role="status">${error.status === 404 ? 'Esta entrega ya no está en la manta.' : 'No hemos podido abrirlo. Vuelve a intentarlo en un ratito.'}</p>`);
    }
  }

  root.CastoriVelada = {
    init(context) { ctx = context; },
    open(id) {
      const mode = ctx.mode();
      if (mode === 'live') {
        if (typeof id !== 'string' || !/^(?:paper(?:-[0-9]{8})?|talk(?:-[0-9]{1,2}(?:-[12])?)?|night(?:-[0-9]{1,2})?)$/.test(id)) return false;
        if (id.includes('-') && !root.CastoriQuilt?.has?.(id)) return false;
        live(id);
        return true;
      }
      // A slow connection or a failed login must never open a second, local edition.
      if (mode !== 'demo') {
        const message = mode === 'checking'
          ? 'Estamos abriendo la casa. Vuelve a probar en unos segundos.'
          : 'Necesitamos conexión para traer la entrega de hoy. Vuelve a intentarlo en un ratito.';
        ctx.showModal(`${heading('Casa Tosico')}<p role="status">${message}</p>`);
        return false;
      }
      const selected = parseDemo(id);
      if (!selected) return false;
      const replay = id !== selected.kind;
      if (replay && !root.CastoriQuilt?.has?.(id)) return false;
      const { index, choice } = selected;
      if (selected.kind === 'paper') newspaper({ ...selected, item: issues[index] }, !replay);
      if (selected.kind === 'talk') {
        const reply = choice || replyFor(todayMs());
        const item = issues[index];
        conversation({ ...selected, item, reply, answer: item.choices[reply - 1] }, replay);
      }
      if (selected.kind === 'night') bedtime({ ...selected, book: books[index] });
      return true;
    },
    today() {
      if (ctx.mode() !== 'demo') return null;
      const issue = issues[issueIndex(todayMs())];
      return { paper: issue.headline, talk: issue.title, night: books[bookIndex()].title };
    },
    canStitch(id) { return current?.active() === true && current.stitch === id; },
    title, stop
  };
})(typeof window === 'undefined' ? globalThis : window);

