# Control Castora

## El último lazo

Del 25 de diciembre de 2026 al 10 de enero de 2027, hora de Madrid, `state.return_trip` publica una postal al día. El radar mide la fuerza de la señal y el corto se abre a petición. Hasta Reyes hay una columna y una apertura de tertulia en la edición habitual. Las lecturas guardadas conservan la versión de su día.

En **Despacho del Castor → La Vaca Mágica → El último lazo**, el propietario puede confirmar la entrega una sola vez cuando ya se haya hecho. El servidor guarda el instante y cambia la postal, el radar y la memoria de las conversaciones en ambos accesos. No se envían avisos ni se activa una campaña. Ninguna fecha marca la entrega por sí sola. El especial se retira al terminar la temporada.

## Anomalía en el radar de pezuñas

Del 23 de diciembre de 2026 a las 21:00 al inicio del 25, hora de Madrid, `state.radar_anomaly` activa una transmisión especial. La señal arranca en el 999 % el día 23 y en infinito el 24. La portada lleva al radar. El enlace `/castori/#radar` abre el panel después de entrar en la cuenta. La película se estrena una vez por perfil y navegador, con su propia clave independiente del estreno anterior.

La bandada aparece en el radar y se cuela en la navegación y las lecturas. El movimiento reducido evita las interferencias y deja avanzar la película por pasos. La señal no altera las ediciones diarias, los turnos de los días anteriores ni los planes de visita. Al terminar el especial vuelve el radar en calma.

## Los Patitos Anunciadores y el sonido de la casa

La Vaca Mágica vino a Casa Tosico el 19 de diciembre de 2026. A las 08:21 de Madrid terminaron las escenas de los Patitos Anunciadores y las interferencias breves, incluidas las solicitudes de pestañas antiguas. El servidor comunica la visita en `state.vaca_visit`. La portada, el periódico y la tertulia del día celebran la noticia. Hasta el 10 de enero incluido, los personajes pueden recordarla en la conversación. La carta que ya se envió por Telegram se archiva una sola vez en el buzón de la Vaca, sin otro aviso inmediato.

El radar marca la probabilidad de otra visita. El día 19 muestra un 1 % y los días siguientes oscila entre el 1 % y el 4 %. El barrido y las historias continúan, sin alterar la cifra del día. La película del viaje queda como recuerdo de reproducción manual.

### Antes de la visita

Las apariciones comenzaron el 18 de diciembre. La casa esperaba entre 8 y 20 segundos de actividad visible antes de preparar la escena. Con movimiento reducido aparecía una sola imagen fija.

El servidor ofrece en `state` el día y la escena vigentes. Después de cargar las ilustraciones, la web de Sandra solicita la aparición a `POST /anunciadores`. Los dos accesos comparten la misma marca diaria en `web_anunciadores`. La reserva se guarda antes de responder, por lo que un corte justo después de guardarla puede consumir el turno. La vista del propietario registra su propia visualización en el navegador y no gasta la de Sandra.

Los días de la campaña, el patito asoma durante 650 milisegundos. Cada apertura del periódico o de la tertulia del día tiene una probabilidad inicial del 38 %. En los botones del rincón, el mapa, las conversaciones, la biblioteca y los recuerdos es del 14 %. Tras un fallo hay que esperar 45 segundos para volver a probar con el mismo destino. Cada destino tiene su propio reloj.

Si todavía no ha asomado ninguno ese día, la primera interferencia se prepara al visitar tres destinos distintos o abrir las dos lecturas del día, lo que ocurra antes. Se respetan la pausa entre apariciones y la escena en curso. Tras la escena se dejan al menos 3,5 segundos de calma. Con movimiento reducido o al releer retales de la manta se omite el efecto.

El servidor registra por separado estas interferencias en `web_interferencias` al recibir `POST /interferencia`. Sandra puede ver hasta tres al día con al menos 90 minutos de separación, incluso al pasar la medianoche o cambiar de dispositivo. El propietario tiene su propio contador local.

«Sonido» abre la prueba de tres notas. Los efectos de la casa, los cascabeles y los patitos comparten el ajuste de silencio. El audio se prepara al tocar la página y respeta el silencio elegido antes de esta actualización. La narración y las películas conservan sus propios controles.

## El radar de a bordo

El barrido da una vuelta en 5,6 segundos y el eco de la Vaca dura 2,1 segundos. El rumbo de la última detección sigue visible entre barridos. Las cinco paradas aparecen siempre, con su nombre e ilustración. La Vaca decide su próxima posición después de desvanecerse, y puede volver a aparecer en el mismo sitio. La pausa congela la imagen exacta, incluido un eco oculto. Con movimiento reducido se muestra una detección fija.

El porcentaje y el relato cambian juntos a los 44 segundos de actividad y luego cada 80 segundos. El tiempo se detiene al cerrar el radar, dejarlo fuera de la vista, ocultar la pestaña o ver la película. Cada día se muestra una de las siete historias de cada destino, incluida la órbita. Al dar otra vuelta se repite la selección diaria.

## El botón rojo del Radar de pezuñas

En Mi rincón, la primera apertura del radar estrena «El botón rojo» una vez por navegador, perfil y modo. Puede saltarse o repetirse con «Ver la película». El sonido es opcional. Con movimiento reducido, las escenas avanzan al pulsar «Siguiente» y la cifra cambia solo al tocar el botón o cambiar de día.

Del 15 al 18 de diciembre de 2026, las cifras de la Vaca cambiaban si el radar quedaba abierto y a la vista. Desde el 19 se mantiene el porcentaje bajo del día. Los porcentajes son de cuento y no modifican las visitas ni los avisos.

## La casa viva y el cine

La portada utiliza la hora de Madrid. Hay desayuno desde las 06:00, correo desde las 13:00, chimenea desde las 20:00 y madrugada desde las 00:00. El ambiente meteorológico es de cuento y cambia de forma determinista. «Ver otras horas» solo cambia la ilustración hasta que vuelvas al reloj real o salgas de la vista. Los sobres, las citas y los estrenos mantienen su propio calendario. Las notas musicales son opcionales. La lectura utiliza la voz española disponible en el dispositivo.

Desde el mapa se accede a ocho lugares, con una lista equivalente para pantallas pequeñas y teclado. La cocina incluye tres recetas y el café permite elegir la merienda. El Castori Ilustrado y la tertulia ofrecen una entrega diaria a partir de la medianoche de Madrid, con una única réplica opcional. Mimosuga cambia de cuento a las 20:00 de Madrid. La interfaz permite releer los retales cosidos y reserva las demás entregas para su día. El servidor entrega solo la lectura vigente o una guardada en la manta. El catálogo de la casa contiene 70 tríos diarios y cuatro especiales fijos para el 24, 25 y 31 de diciembre y el 6 de enero. Cada especial pausa un día la serie habitual. En la siguiente vuelta cambia la réplica de la tertulia. El modo de demostración conserva su muestra local de siete periódicos, siete tertulias y tres cuentos. Los diálogos de las tertulias no envían mensajes a los bots. Los toques del reloj, las huellas, la estrella, la puerta y los demás secretos respetan el movimiento reducido.

«Mis recuerdos» conserva los antiguos favoritos de bienvenida y añade la manta de Brumilda. El servidor guarda en web_quilts una referencia y una fecha por retal, sin copiar el texto. Las cartas se leen desde el historial autorizado y los cuentos desde la biblioteca. Solo la usuaria de la casa puede coser o descoser. La vista del propietario es de lectura. El borrado del historial de la Vaca retira los retales de cartas y la retirada de un estreno elimina su retal. Los recuerdos del boceto quedan en el navegador, separados de los reales.

En «Despacho del Castor» abre «El cine de la casa». Selecciona la escena y prueba el ensayo. Para programar el estreno elige día y hora de Madrid o marca el estreno inmediato, añade la dedicatoria si quieres y confirma. Se rechazan horas ambiguas o inexistentes por cambio de horario. La cartelera de inicio se actualiza al entrar, al recuperar la pestaña y cada 30 segundos si está visible. Solo el Despacho puede ver los estrenos futuros. No se envían mensajes ni avisos externos. Para cancelar, retira la escena en la misma cartelera del Despacho.


Sistema de bots de Telegram para una narrativa personal.

El proyecto ejecuta varios bots en el mismo proceso:

- **Oficina Castori**, el bot visible para Sandra.
- **Mimosuga**, una tortuguita muy mayor y entrañable, figura de abuela para Sandra.
- **Corte de Pompones y Plumas**, tribunal carinoso para juicios de broma.
- **Doctor Salchicher**, consultorio de cuidados cotidianos y mimos.
- **Centralita Magica**, el bot privado desde el que se envian mensajes y se reciben respuestas.

La estructura esta preparada para anadir mas animales en el futuro mediante el diccionario `ANIMALS` de `main.py`.

## Requisitos

- Python 3.11 o superior.
- Tokens de BotFather:
  - `TOKEN_CASTORI`
  - `TOKEN_MIMOSUGA`
  - `TOKEN_CORTE`
  - `TOKEN_CENTRALITA`
- Tu chat id personal de Telegram:
  - `MI_CHAT_ID`
  - `CASTORI_CHAT_ID` si ya se conoce el chat id de Sandra.
  - `MIMOSUGA_CHAT_ID` si ya se conoce el chat id de Sandra para Mimosuga.
  - `CORTE_CHAT_ID` si ya se conoce el chat id de Sandra para la Corte.

## Configuracion local

Crea un archivo `.env` en la raiz del proyecto con este contenido:

```env
TOKEN_CASTORI=token_real_de_oficina_castori
TOKEN_MIMOSUGA=token_real_de_mimosuga
TOKEN_CORTE=token_real_de_corte
TOKEN_CENTRALITA=token_real_de_centralita_magica
MI_CHAT_ID=tu_chat_id
CASTORI_CHAT_ID=
MIMOSUGA_CHAT_ID=
CORTE_CHAT_ID=
LOG_LEVEL=INFO
DATA_FILE=data.json
MAX_HISTORY_PER_ANIMAL=50
```

Instala dependencias:

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Arranca el sistema:

```powershell
.\start.ps1
```

## Uso

Primero Sandra debe abrir el bot **Oficina Castori** y enviar `/start`.

En ese momento el proyecto guarda automaticamente su `chat_id` en `data.json`.

Desde tu Telegram, abre **Centralita Magica** y usa:

```text
/status
/castori texto que quieres enviar
/mimosuga texto que quieres enviar
/corte texto que quieres enviar
/historial castori
/historial mimosuga
/historial castori 20
/acusar Patita cruzo el pasillo sin entregar beso reglamentario.
/alegar Niego los hechos y solicito atenuante por preparacion de cafe.
/caso_estado
/programar mimosuga lunes 09:00 Que tengas buena semana, patita.
/programar_mimosuga lunes 06:00
/programar mimosuga 21/06/2026 16:00 Tengo algo que contarte, sol mio.
/programados
/cancelar id_de_programacion
/pausar_programas
/reanudar_programas
/status
```

Las respuestas que Sandra envie a Oficina Castori se copiaran automaticamente a tu chat privado con Centralita.
El historial guarda los ultimos mensajes de cada animal en `data.json`.
Los mensajes programados pueden ser semanales o de una fecha exacta, se revisan periodicamente y se envian en la zona horaria configurada.
`/programar_mimosuga lunes 06:00` crea un saludo cariñoso nuevo cada lunes en la
oficina de Patita. Usa la fecha local, la época del año y los últimos ocho saludos
para variar temas y formas de hablar; no consulta conversaciones personales.
Requiere entrega web y la identidad de Patita en la oficina, respeta la pausa global
y se cancela con `/cancelar ID`. Repetir el comando no duplica el mismo horario.
La generación tiene un tiempo máximo y una alternativa cariñosa si no está
disponible. Los envíos se reservan antes de entregarlos y no se repiten si su
resultado es incierto. Esta programación no envía copias por Telegram.
La frase descriptiva del panel nunca se entrega como saludo, incluso si falta por
error la marca de generación automática. Al arrancar, `MIMOSUGA_SCHEDULE_AUDIT`
registra el estado guardado, la próxima fecha y la disponibilidad del buzón de
Patita, sin incluir textos de mensajes ni identificadores personales.
Si algo raro ocurre, `/pausar_programas` detiene los envios programados hasta usar `/reanudar_programas`.
`/status` muestra el estado general: bots vinculados, Railway/worker, base de datos,
OpenAI, programaciones, respuestas suaves de Mimosuga, cuentos y comandos utiles.

## Cuentos y lore

Mimosuga puede ofrecer un cuento diario con:

```text
/cuento
/cuento historia de Caparantonio
/cuento algo sobre una carta antigua
```

El flujo es:

1. Mimosuga comprueba si Patita ya recibio cuento hoy.
2. Si no lo recibio, genera dos opciones basadas en `lore/resumen-para-ia.md`.
   Si Patita escribe algo despues de `/cuento`, lo usa como tema orientativo.
3. Patita elige una opcion con botones.
4. Mimosuga genera y envia el cuento completo.
5. Solo despues de enviarlo se consume el limite diario.
6. La historia queda guardada en PostgreSQL con estado `pending`.

Comandos privados de administrador en **Centralita Magica**:

```text
/admin_ultimos
/admin_ver ID
/admin_aprobar ID
/admin_descartar ID
/admin_canon ID
/admin_lore
/admin_memoria_cuentos
/admin_cuento_prueba mimosuga
/mimosuga_auto status
/mimosuga_auto on
/mimosuga_auto auto
/mimosuga_auto revision
/mimosuga_auto off
```

El lore editable vive en:

```text
lore/resumen-para-ia.md
lore/continuidad-canonica.md
lore/reglas-de-tono.md
lore/personajes/
lore/historias/
```

`lore/continuidad-canonica.md` sirve para fijar hechos que solo deben ocurrir una vez,
como el primer encuentro de Mimosuga y Caparantonio. Cuando una historia de origen te
guste, resume ahi la version canonica para que futuras historias no la contradigan.

## Respuestas suaves de Mimosuga

Mimosuga puede preparar borradores automaticos de respuesta cuando Patita le escriba.
Puede funcionar en modo revision o en modo automatico. En modo revision, el administrador
recibe la propuesta en **Centralita Magica** y decide con botones si la envia o la descarta.
En modo automatico, Mimosuga envia sola las respuestas que la IA considera charla ligera;
si el mensaje parece delicado, importante o ambiguo, avisa al administrador y no envia nada.

Comandos privados:

```text
/mimosuga_auto on
/mimosuga_auto auto
/mimosuga_auto revision
/mimosuga_auto off
/mimosuga_auto status
```

`/mimosuga_auto on` activa el modo revision. Para activar envio automatico hay que usar
explicitamente `/mimosuga_auto auto`.

Cuando esta encendido, cada mensaje textual que llegue a Mimosuga genera una propuesta
breve si la IA lo considera una charla ligera. Para que no responda frase por frase,
el bot espera unos segundos antes de redactar: si Patita envia varios mensajes seguidos,
los agrupa y prepara una sola respuesta para todo el bloque. Si el mensaje parece delicado
o no trivial, la Centralita avisa al administrador y no propone una respuesta automatica.

La espera de agrupacion se puede ajustar con:

```env
AUTO_REPLY_IDLE_SECONDS=90
```

## Corte de Pompones y Plumas

La Corte permite abrir juicios de broma desde **Centralita Magica**:

```text
/acusar Patita cruzo el pasillo sin entregar beso reglamentario.
```

Patita recibe una acusacion formal desde el bot de la Corte. Sus alegaciones se agrupan
durante `AUTO_REPLY_IDLE_SECONDS` segundos, igual que Mimosuga, y la IA responde como juez.
Si ya hay suficientes alegaciones, dicta sentencia con condenas carinosas: abrazos, besos
reglamentarios, sofa, modo amor o indemnizacion de mimos.

Patita tambien puede iniciar una causa desde el propio bot de la Corte:

```text
/acusar Miguel ha cometido abandono de abrazo reglamentario.
```

Cuando Patita abre causa, Control Castori avisa al administrador y permite responder con:

```text
/alegar <texto>
```

Si Patita escribe en la Corte sin causa abierta, el bot solo informa de que no hay proceso
abierto y le indica que use `/acusar` para presentar denuncia.

La Corte consulta normativa editable en:

```text
lore/corte/codigo-penal-infracciones-pata.md
lore/corte/codigo-penal-infracciones-oso.md
lore/corte/jurisprudencia.md
lore/corte/jueces.md
```

Tambien consulta automaticamente las ultimas sentencias guardadas en PostgreSQL como
jurisprudencia reciente. Si un articulo o precedente encaja, la IA puede citarlo en la
sentencia.

Cada causa elige automaticamente un juez ponente desde `lore/corte/jueces.md`.
Los jueces tienen criterios distintos: algunos absuelven con facilidad, otros se fijan
mas en fugas de abrazo, otros rebajan por atenuantes o archivan por exceso de encanto.
Esto ayuda a que las sentencias no sean siempre "culpable con atenuantes".

Antes del fundamento y del fallo, el juez incluye una valoracion personal en primera
persona. Comenta los hechos y las alegaciones con su propio caracter, de modo que no solo
cambian el veredicto y la pena: tambien cambia la voz con la que se dicta la sentencia.

Tras una acusacion, la parte acusada recibe botones de estrategia de defensa:
negar hechos, alegar atenuantes, confesar parcialmente o solicitar acuerdo de sofa.
Al pulsar un boton, la Corte formula una pregunta de interrogatorio antes de recibir
las alegaciones libres.

Para consultar la ultima causa:

```text
/caso_estado
```

## Railway

### Doctor Salchicher

Bot: [Doctor Salchicher](https://t.me/DoctorSalchicher_bot).
Es un personaje de cuidados generales para una persona adulta. Hace una o dos
preguntas por turno y propone una receta de cuidados para molestias leves recientes.
No diagnostica, receta medicamentos ni aconseja suplementos como jalea real.
La IA selecciona preguntas y cuidados de un catalogo acotado, no envia consejos
medicos de texto libre. Esto limita su alcance; no es un sistema de triaje validado.

En el servicio **worker**, anadir:

```env
TOKEN_SALCHICHER=token_nuevo_de_BotFather
SALCHICHER_CHAT_ID=el_mismo_id_personal_de_Patita
SALCHICHER_IDLE_SECONDS=90
```

Reutiliza `OPENAI_API_KEY`, `OPENAI_MODEL` y el volumen `DATA_FILE` existentes.
Opcionalmente `SALCHICHER_MODEL` permite elegir otro modelo solo para este bot.
No requiere otra base de datos ni migraciones. Si falta el token, los otros bots
siguen funcionando. Solo permite chats privados del propietario y de Patita:
usa `SANDRA_TELEGRAM_ID`, o el chat conocido de Salchicher/Mimosuga/Castori.
No vincula al primer desconocido que le escriba.

Patita abre el enlace y pulsa **Iniciar**. `/start` solo notifica al administrador,
sin saludos automaticos. Al escribir o usar `/consulta`, elige consulta privada o
compartirla con el Oso. Luego cuenta lo que le pasa. Los mensajes se agrupan tras
90 segundos de silencio. El bot recuerda la consulta, pregunta lo que falte y da
cuidados sencillos cuando procede. Ante posible urgencia detectada por el filtro
local responde inmediatamente, incluso con el modo automatico apagado. El modelo
tambien revisa el contexto; los filtros no garantizan detectar todas las urgencias.

Control Castori:

```text
/status
/salchicher_auto on
/salchicher_auto off
/salchicher Un abrazo de consultorio, patita.
```

En el bot Salchicher: `/consulta`, `/ayuda` y `/olvidar`. El administrador puede
probarlo desde su propio chat con Salchicher, sin vincular su ID como el de Patita.
Si ella opta por compartir, Control recibe un resumen por respuesta con el bloque
de entrada y la respuesta completa. Si elige privado no se reenvian sus textos.

En la web, **Iniciar consulta** abre un episodio de cuidados compartido entre Sandra y Miguel. Sandra acepta
el procesamiento de sus mensajes y elige por separado si quiere conservar la
consulta en su historial; guardar no viene activado por defecto. Las consultas
antiguas de Telegram no se importan ni adquieren permiso de archivo por abrir la web.
Una consulta web nueva reemplaza la sesión temporal anterior sin copiar sus textos
ni su permiso de compartir con el Oso. No existe un diagnóstico médico automático.

La memoria vive en `data.json` del volumen, separada del historial general, cuentos
y lore. Sin permiso de archivo, la consulta se elimina al cerrarla o tras 48 horas
sin mensajes, igual que las sesiones tradicionales de Telegram. Con permiso de
archivo, **Me encuentro bien** la cierra con estado `recovered`, una declaración de
Sandra. Tras 30 días sin mensajes se cierra como `inactive`, nunca como curada. Leer
una consulta no prolonga ese plazo. Las consultas guardadas permanecen disponibles
para leer hasta borrarlas; abrir un historial no reanuda la conversación. Sólo puede
haber una consulta activa por persona.

**Borrar consulta** elimina ese episodio y cancela su respuesta pendiente.
`/olvidar` elimina todas las consultas guardadas y la sesión activa de quien lo
solicita, además del espejo web. No borra copias en Telegram ni los registros que el
proveedor pudiera conservar. OpenAI
recibe los textos para responder con `store=False`; esto no equivale a una promesa
de retencion cero del proveedor. No se imprimen sintomas ni respuestas IA en logs.
Una consulta pendiente puede continuar tras reiniciar; no se reenvian respuestas
ya reservadas. Un envio con resultado incierto no se repite automaticamente.

Personalidad editable: `lore/personajes/doctor-salchicher.md`.
Catalogo y limites: `salchicher_service.py`. Vida de la consulta: `salchicher.py`.
Pruebas sin API, Telegram ni cobros: `python -m unittest discover -s tests -v`.

Fuentes para el catalogo (revisadas el 15/10/2026):

- [NHS: cuidados del resfriado](https://www.nhs.uk/conditions/common-cold/).
- [NHS: dificultad para respirar](https://www.nhs.uk/symptoms/shortness-of-breath/).
- [Comunidad de Madrid: urgencias y 112](https://www.comunidad.madrid/salud/atencion-urgencias-emergencias-sanitarias).
- [TGA: precauciones con jalea real](https://www.tga.gov.au/resources/advertising-permissions/royal-jelly).

### Vaca Mágica

La Vaca habla con Patita, guarda su lista de ilusiones y prepara mensajes para las
visitas sorpresa de la temporada navideña. Es revoltosa, impulsiva y cómplice: en sus historias
se escapa del establo para llevar regalos, arma pequeños líos y los justifica con
un «muuu» descarado. Le entusiasman las sorpresas y habla con mugidos y palabras
como «muuuuy» y «muuuucho», sin repetir siempre el mismo arranque. Mimosuga conserva
la voz de abuela; la Vaca expresa su cariño jugando y tramando travesuras. Apuntar
un deseo nunca promete que vaya a recibirlo ni anuncia una visita.

En el servicio **worker**, configurar:

```env
TOKEN_VACA=token_nuevo_de_BotFather
VACA_CHAT_ID=el_id_personal_de_Patita
VACA_IDLE_SECONDS=20
```

Reutiliza `OPENAI_API_KEY`, `OPENAI_MODEL`, `APP_TIMEZONE` (por defecto
`Europe/Madrid`) y el volumen `DATA_FILE`. `VACA_MODEL` permite elegir otro modelo
para la Vaca. No requiere otra base de datos ni migraciones. Si falta `TOKEN_VACA`,
este bot no se inicia y los demás siguen funcionando.

Patita debe abrir el bot y pulsar **Iniciar** antes de activar visitas. La vinculación
se limita a su identidad conocida: `SANDRA_TELEGRAM_ID`, el ID configurado de Vaca o
el chat conocido de Mimosuga/Castori. Solo se aceptan chats privados de Patita y del
propietario; no se vincula a un desconocido que escriba primero. Las pruebas del
propietario mantienen una lista independiente.

Patita puede decir «apúntame unas botas negras», corregir «mejor en talla 38», pedir
que quite algo o consultar sus deseos. Si comenta que algo le gusta sin pedirlo,
la Vaca pide aclaración antes de modificar la lista. La conversación se agrupa tras
`VACA_IDLE_SECONDS` segundos de silencio. También dispone de comandos directos:

```text
/ayuda
/lista
/pedir botas negras talla 38 https://ejemplo.com/botas
/quitar w1
/favorito w1
/olvidar
```

`/favorito` pone o retira la estrella. `/olvidar` borra la memoria de conversación y
cancela su respuesta pendiente, conservando la lista; no borra mensajes de Telegram.
La lista admite hasta 60 deseos y conserva los enlaces y preferencias que facilite
Patita. La ayuda explica que el Oso puede consultar esa lista para preparar sorpresas.

Desde el chat **privado** del propietario con Control Castori:

```text
/vaca_ayuda
/vaca_deseos
/vaca_auto on
/vaca_auto off
/vaca_auto status
/vaca ¡Muuu! Ese cascabel se ha puesto a sonar solo. Yo estaba siendo discretísima.
/vaca_visita 15/12/2026 08:30 | un libro de ilustraciones y unos calcetines suaves
```

`/vaca_visita` prepara un borrador privado con los regalos, fechas y los tres textos.
Por defecto hay una pista tres días antes a las 18:00, otra el día anterior a las
18:00 y el mensaje de la mañana a la hora indicada. Las pistas que ya hayan pasado
o caigan fuera de diciembre se omiten; una visita próxima puede tener solo el mensaje
de la mañana. La entrega y cualquier horario editado deben ser futuros y de diciembre.

Revisar el borrador y activarlo con su ID:

```text
/vaca_visitas
/vaca_visitas ID
/vaca_activar ID
```

Hasta activar, no se envía ningún mensaje de esa visita. La mañana presupone que el
propietario habrá colocado los regalos para la fecha planificada: el bot no verifica
una entrega física ni exige otra confirmación cada noche. El generador de pistas
recibe los regalos para redactar el borrador privado, que debe revisarse antes de
activarlo. La conversación de Patita no recibe los regalos ni las fechas pendientes.

Para ajustar una visita, los eventos se llaman `pista1`, `pista2` y `manana`:

```text
/vaca_texto ID pista1 | Muuu… he escondido una pista tan bien que ahora me está escondiendo ella a mí.
/vaca_hora ID pista1 12/12/2026 19:00
/vaca_fecha ID 20/12/2026 08:30
/vaca_cancelar ID
/vaca_pausa on
/vaca_pausa off
```

Cambiar un texto o una hora devuelve la visita a borrador y requiere activarla de
nuevo. `/vaca_fecha` cambia la entrega y recalcula las pistas pendientes, conservando
los textos y lo ya enviado. Para mover la entrega a otro año se debe usar ese comando,
no `/vaca_hora`. Un mensaje enviado o de resultado incierto no se modifica ni reenvía.
La cancelación conserva ese historial. `/vaca_pausa` afecta a todas las visitas; la
pausa global `/pausar_programas` también impide sus envíos. `/vaca_auto` controla la
conversación, de forma independiente de las visitas. Usar `/vaca_visita` para estas
entregas: el comando genérico `/programar vaca` está deshabilitado.

Cada visita activa conserva el destinatario vinculado en ese momento. Si cambia,
vuelve a borrador para revisarla. Los mensajes vencidos hace más de dos horas caducan
y se avisa al propietario una sola vez. Se reserva cada envío antes de contactar con
Telegram; tras un timeout, error o reinicio ambiguo no se reintenta automáticamente.
Conviene comprobar el chat antes de decidir si hace falta otro mensaje.

Los deseos y la conversación viven en `data.json`, separados del registro privado
`vaca_campaigns`, que contiene regalos, fechas y borradores. No se incorpora ese
registro secreto al contexto de la IA conversacional, al lore general ni al historial
de Patita. Los comandos de gestión se limitan al propietario en chat privado y los
errores no imprimen regalos ni respuestas completas en logs. Los datos permanecen
en el volumen: la separación de contexto no cifra el archivo. Las llamadas a OpenAI
usan `store=False`, sin prometer retención cero por parte del proveedor.

Personalidad: `lore/personajes/vaca-magica.md`. IA y validación de operaciones:
`vaca_service.py`. Conversación y deseos: `vaca.py`. Visitas: `vaca_campaigns.py`.
La respuesta estructurada sigue la documentación de
[Structured Outputs de OpenAI](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses).

Pruebas con servicios simulados, sin mensajes reales ni llamadas a la API:
`python -m unittest discover -s tests -v`. Cubren deseos, permisos, aislamiento de
secretos, fechas Madrid/UTC, borradores, cancelación, reprogramación, caducidad y
resultados de envío inciertos.

### Despliegue general

En Railway, conecta el repositorio de GitHub y configura estas variables:

```env
TOKEN_CASTORI=token_real_de_oficina_castori
TOKEN_MIMOSUGA=token_real_de_mimosuga
TOKEN_CORTE=token_real_de_corte
TOKEN_CENTRALITA=token_real_de_centralita_magica
MI_CHAT_ID=tu_chat_id
CASTORI_CHAT_ID=chat_id_de_sandra
MIMOSUGA_CHAT_ID=chat_id_de_sandra_para_mimosuga
CORTE_CHAT_ID=chat_id_de_sandra_para_corte
LOG_LEVEL=INFO
DATA_FILE=data.json
MAX_HISTORY_PER_ANIMAL=50
APP_TIMEZONE=Europe/Madrid
SCHEDULER_POLL_SECONDS=30
STARTUP_DELAY_SECONDS=8
AUTO_REPLY_IDLE_SECONDS=90
DATABASE_URL=postgresql://...
OPENAI_API_KEY=tu_api_key_openai
OPENAI_MODEL=gpt-5.5
TELEGRAM_ADMIN_ID=tu_chat_id
SANDRA_TELEGRAM_ID=chat_id_de_sandra
PENDING_STORIES_DIR=/app/data/lore/historias/pendientes
RECENT_STORY_MEMORY_PATH=/app/data/lore/historias/memoria-reciente.md
```

Si `CASTORI_CHAT_ID` esta configurado, el bot lo usara directamente aunque `data.json` no exista todavia en Railway.

Para persistencia en Railway, crea un Volume montado en `/app/data` y configura:

```env
DATA_FILE=/app/data/data.json
```

Si Railway expone `RAILWAY_VOLUME_MOUNT_PATH`, el bot tambien puede usar automaticamente `data.json` dentro del volumen.

Railway usara el `Procfile`:

```Procfile
worker: python main.py
```

Al arrancar, el bot crea automaticamente las tablas necesarias si `DATABASE_URL` esta configurada:

- `users`
- `stories`
- `daily_limits`
- `story_offers`
- `auto_reply_drafts`
- `court_cases`
- `court_messages`

## Nota de seguridad

No subas nunca el archivo `.env` ni `data.json` al repositorio. Ya estan incluidos en `.gitignore`.

## Interfaz web opcional

`web_bridge.py` añade un transporte autenticado dentro del proceso existente. Se activa sólo al configurar `CASTORI_WEB_TOKEN`; sin esa variable Telegram sigue funcionando como antes. `CASTORI_WEB_HOST` por defecto escucha sólo en loopback y `PORT` por defecto es 8080. En Railway usar `0.0.0.0` y un endpoint HTTPS dirigido a ese puerto.

`CASTORI_PORTAL_ORIGIN` habilita una sola entrada HTTPS para Sandra y Miguel, con usuario y contraseña. Las cuentas e invitaciones guardan su rol (`sandra` u `owner`) en PostgreSQL; sólo existen esas dos identidades configuradas. Las cuentas anteriores conservan el rol Sandra. La cuenta del propietario permite solicitar acceso al **Despacho del Castor**; la de Sandra nunca lo permite. Para abrirlo Miguel vuelve a introducir la misma contraseña de su cuenta. La autorización adicional pertenece sólo a esa sesión y dura como máximo 30 minutos; al salir del Despacho se revoca sin cerrar la sesión de la casa. Las rutas administrativas, sus recibos y las acciones en espera verifican este permiso en el servidor. Cerrar sesión o recuperar la contraseña también lo invalida. La vista normal de Miguel lee los datos de Sandra pero rechaza todos los POST de conversación, deseos y consultas. Los envíos administrativos conservan la identidad de Miguel y usan los mismos handlers de Centralita. `account_service.py` conserva Argon2id, invitaciones de un uso con 48 horas y sesiones revocables de siete días. `/admin-invitation` gestiona el acceso de Sandra y `/admin-owner-invitation` el de Miguel; ambos exigen propietario autenticado. La primera llave de Miguel se prepara desde el Site privado y su bloqueo existente. La recuperación exige el usuario original, cambia la contraseña e invalida las sesiones anteriores. No hay registro abierto ni rol elegido por el navegador.

Los archivos públicos se sincronizan desde el Site con `node sites/oficina-castori/scripts/prepare-portal.mjs` antes del despliegue. No copiar fuentes del bot, configuración ni datos a `portal_web/`.

El proxy privado de Sites valida la cuenta de ChatGPT y envía el rol `owner` o `sandra`; `resolve_web_actor` lo vincula con la identidad ya configurada. Nunca se admiten IDs de usuario/chat enviados por el navegador. El token es servidor a servidor y debe ser aleatorio, independiente de los tokens de Telegram.

Los handlers, base de datos, historial, revisiones de Centralita, colas y scheduler se reutilizan. Las salidas exitosas de Telegram aparecen en la web con sus teclados; la web admite los comandos y callbacks correspondientes. Salchicher usa las rutas propias del consultorio descritas abajo: sus botones antiguos de consentimiento de Telegram no pueden abrir consultas web. El espejo conserva hasta 200 eventos por conversación; el archivo duradero conserva los mensajes nuevos fuera de ese límite. Los últimos 1000 recibos evitan reejecutar una misma solicitud. Los envíos inciertos no se reintentan automáticamente.

`history_service.py` inicializa una instantánea del historial legado antes de arrancar el polling. Recupera sólo los mensajes aún conservados cuya identidad se pueda atribuir a la sesión y las respuestas de Mimosuga confirmadas como enviadas. La biblioteca consulta el texto completo de los cuentos de Mimosuga con destinatario y entrega confirmados, independientemente de su estado editorial. Las rutas autenticadas `/history`, `/stories` y `/story` admiten paginación y sólo leen la identidad resuelta en servidor. No existe una importación general del historial de Telegram: los mensajes ya descartados requieren una fuente adicional.

Los eventos nuevos, salvo Salchicher, se encolan en `data.json` antes de recortar el espejo y se archivan de forma idempotente en PostgreSQL. Una caída de la base de datos conserva la cola para reintentar sin reenviar mensajes a Telegram. `/olvidar` de la Vaca incrementa una época persistente, limpia el historial local y borra el archivo anterior cuando la base vuelve a estar disponible; la época impide que los mensajes olvidados reaparezcan. Sus deseos siguen en su almacenamiento propio.

Salchicher sólo guarda texto de usuario después del consentimiento de historial. Su espejo temporal caduca en un máximo de 48 horas y se purga al cerrar, borrar o caducar el episodio o usar `/olvidar`. El historial consentido del consultorio vive aparte en `data.json`; no entra en el archivo general de PostgreSQL. Por elección explícita del propietario, las consultas de Sandra y sus respuestas se comparten con Miguel, incluidas las consultas conservadas. Miguel sólo puede leerlas en la vista normal; el Despacho permite escribir como Salchicher. Las respuestas manuales y programadas realmente entregadas se incorporan al episodio que seguía activo, sin arrastrarlas a una consulta nueva.

### API del consultorio web

Estas rutas usan el prefijo interno `/castori-web/` o el prefijo del portal `/api/bridge/`. La cookie del portal identifica el rol guardado en la cuenta; las solicitudes servidor a servidor resuelven el actor en el servidor. Los GET de la casa proyectan siempre la conversación de Sandra; recibos y operaciones administrativas mantienen el actor autenticado. Ninguna ruta acepta `actor`, `chat_id` o un destinatario en su cuerpo o parámetros. Los POST del portal exigen el origen HTTPS configurado y JSON, y sólo Sandra puede usar los POST normales.

| Ruta | Entrada | Resultado |
| --- | --- | --- |
| `GET consultations` | Sin parámetros | Resúmenes propios y `active_id`; no incluye mensajes |
| `GET consultation` | `?id=ID` | Detalle y mensajes del episodio propio, o 404 |
| `POST consultation-action` | `{"action":"start","retain_history":true}`; booleano obligatorio | Consulta compartida con saludo inicial; 409 si ya hay una activa |
| `POST consultation-action` | `{"action":"close","consultation_id":"ID"}` | Cierra por declaración de mejoría; elimina si era temporal |
| `POST consultation-action` | `{"action":"delete","consultation_id":"ID"}` | Borra sólo el episodio propio seleccionado |
| `POST consultation-message` | `{"consultation_id":"ID","text":"…","request_id":"…"}` | Recibo idempotente; 409 si no corresponde a la consulta activa |

El mensaje se comprueba otra vez al ejecutarlo para impedir que una petición en espera entre en una consulta posterior. Las respuestas tardías tampoco se reflejan en otro episodio. Las consultas cerradas son de lectura; para escribir se inicia otra. La ruta genérica `message` de Salchicher admite únicamente `/ayuda` y `/olvidar`; el texto de consulta pasa por `consultation-message` y requiere un episodio iniciado explícitamente.

Si el filtro urgente cierra la consulta, su recibo devuelve `notice: "urgent_help"` al consultar `GET request?request_id=…` o repetir la misma solicitud. Es un código fijo, sin síntomas, para mostrar el aviso en la web aunque la consulta temporal ya se haya borrado o el envío a Telegram haya fallado. Un resultado `uncertain` también puede llevar este aviso.

La Vaca conserva sus deseos propios en `state.wishes` y sus mensajes ya recibidos en `history?animal=vaca`. Las acciones `/pedir`, `/favorito` y `/quitar` utilizan los mismos handlers del bot. La vista de Sandra nunca recibe planes privados de regalos, fechas futuras de visitas ni acceso administrativo. Dulcimiel todavía no tiene servicio implementado.

### Centralita en la web

`admin_service.py` proporciona una vista explícita del estado administrativo, sin secretos ni consultas privadas de Salchicher. Las rutas `/admin-state`, `/admin-events`, `/admin-action` y `/admin-callback` requieren el rol propietario y su identidad Telegram resuelta en servidor. Las acciones pasan por los handlers de la Centralita existente, en el mismo proceso y con los mismos datos. `TELEGRAM_ADMIN_ID` no se suplanta: si difiere de `MI_CHAT_ID`, las funciones de revisión reservadas a ese administrador quedan deshabilitadas en la web.

El bot de Centralita refleja mensajes, teclados y resultados en un registro separado en RAM (200 eventos, 48 horas). No se archiva en PostgreSQL ni en el historial de Sandra. El cursor incluye una identidad de arranque para que el navegador descarte datos tras un reinicio. Los recibos persistentes evitan repetir acciones y permiten consultar resultados inciertos sin reenviar. `/mimosuga_pendientes [ID]` vuelve a mostrar propuestas pendientes y sus controles originales; consultar el estado del panel nunca envía mensajes.

Pruebas offline: `python -m unittest discover -s tests -q`. Los tests de web utilizan HTTP local y Telegram/OpenAI simulados. Pasar estas pruebas no acredita un despliegue en producción; su versión y funcionamiento deben comprobarse por separado.

### Contexto privado de los personajes

`private_context.py` permite aportar hechos fechados y felicitaciones aprobadas por destinatario en `PRIVATE_CONTEXT_JSON` (versión 1, mapa `profiles` por ID exacto, con `as_of`, `facts` y `greetings`). El contenido se configura sólo en el servidor y no forma parte del repositorio ni del estado público. Si la variable existe, es autoritativa: un valor vacío o inválido desactiva el contexto sin restaurar archivos antiguos. Si no existe, se lee `PRIVATE_CONTEXT_FILE` o `private-context.json` junto a `DATA_FILE`; estos archivos están excluidos de Git.

Mimosuga, Vaca y Corte reciben únicamente el contexto de la conversación actual y descartan respuestas en vuelo si cambia. Salchicher usa sólo una felicitación aprobada ante un saludo sencillo, conservando sus filtros y su prioridad para consultas urgentes. Castori continúa con respuesta manual y Dulcimiel aún no tiene servicio automático. Configurar el contexto no envía mensajes ni inicia conversaciones.

### Veredicto navideño y nueva correspondencia

La portada publica el **5,1/10**, primer aprobado de Casa Tosico, desde el cierre del plazo del 1 de diciembre de 2026. La Vaca lo celebra y el termómetro marca el 51 %. La previsión del radar conserva su pico del 80 % el 1 de diciembre y su ventana de días próximos.

`seasonal_mystery.json` sustituye la campaña anterior por siete sobres que se abren los días **5, 8, 11, 14, 17, 19 y 21 de diciembre de 2026**, a medianoche de Madrid. El 21 cierra las pistas, sin prometer ni confirmar una entrega. El servidor filtra sobres futuros y soluciones; el navegador recibe sólo las cartas ya abiertas. La serie se retira el 11 de enero de 2027.

## Avisos de mensajes sin leer

Con el portal configurado, las conversaciones de Sandra se entregan en la web.
En este modo, la Vaca usa la identidad de Sandra en la oficina tanto para los
mensajes del Despacho como para sus visitas; no necesita un vínculo propio de
Telegram ni que Sandra haya enviado `/start` al bot. El requisito de `/start`
se conserva cuando la entrega por Telegram está habilitada.
El bot de Oficina Castori queda como canal de avisos: cada día a las **07:00 y
19:00 de Europe/Madrid** comprueba si hay mensajes nuevos sin leer y, solo en ese
caso, envía un aviso genérico con el botón «Abrir Oficina Castori». El enlace usa
el origen HTTPS configurado del portal y nunca incluye una invitación o sesión.

La lectura se confirma desde la sesión de Sandra cuando abre el chat visible y
llega a los mensajes nuevos; las lecturas de Miguel no cambian sus pendientes.
Salchicher distingue cada consulta y la Vaca confirma las cartas al abrirlas.
Los cursores y reservas de aviso se guardan en el volumen persistente, sin copiar
el contenido a Telegram. El aviso no crea un nuevo mensaje pendiente.

La primera activación considera visto el historial anterior, porque no existía
registro de lectura. A partir de entonces se controlan los mensajes nuevos.
Cada franja se revisa una sola vez, incluso sin pendientes; hay hasta 15 minutos
de margen tras una caída, y los envíos inciertos no se repiten. La pausa global
de programaciones también pausa estos avisos.

`CASTORI_UNREAD_REMINDERS_ENABLED=false` desactiva los avisos. Para volver al canal
anterior de entrega, `CASTORI_WEB_ONLY_DELIVERY=false` conserva el espejo web y
habilita también el envío de las conversaciones a Telegram. Ambas opciones son
`true` de forma predeterminada cuando el portal está configurado. Centralita y
los chats de prueba del propietario mantienen su funcionamiento.
