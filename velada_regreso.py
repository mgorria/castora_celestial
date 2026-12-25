"""Dated newspaper columns and openings for the corresponding daily conversations."""
from datetime import date


CHRONICLES = {
    date(2026, 12, 25): (
        "Un cuac de más",
        "La Vaca Mágica daba por entregados todos los regalos de Sandra. Al pasar lista, un patito "
        "anunciador levantó el ala. Quedaba uno en la Castora Celestial. A la Vaca se le pusieron "
        "las orejas coloradas. «Ay, mi Patita. Ahora mismito vuelvo a por él».",
        ["v", "¿Y si Sandra piensa que me he olvidado de ella?"],
        ["m", "De ella te acuerdas hasta dormida, que te oigo. Se te ha olvidado el paquete, mujer."],
    ),
    date(2026, 12, 26): (
        "Servicio de remolque",
        "Rumbo al establo de la Castora Celestial, la Vaca ha perdido un remo. Un patito de goma "
        "se ha ofrecido a tirar de la barca. De momento tira hacia arriba y solo cuando pasa una ola.",
        ["c", "En la foto de la curva tenemos que salir todos. Es para que Patita sepa que vamos contigo."],
        ["v", "¡Pues subid al patito, que lleva media hora posando debajo de la barca!"],
    ),
    date(2026, 12, 27): (
        "Ya huele a heno",
        "La expedición ha alcanzado la Castora Celestial. Desde la última cuesta se veía el tejado "
        "del establo. La Vaca ha tomado un atajo por la cocina y ha salido con una croqueta en cada carrillo.",
        ["d", "¿Quién ha dibujado un caminito de migas hasta el establo?"],
        ["m", "La Vaca, al sacudirse el delantal. El dibujo de la pared ya estaba ahí."],
    ),
    date(2026, 12, 28): (
        "Registro del pajar",
        "Buscando el regalo de Patita, la Vaca ha sacado toda la paja del establo, brizna a brizna. "
        "Al volver a meterla ha oído un ronquido. Se ruega a los investigadores que mastiquen bajito.",
        ["v", "Doctor, ¿ha mirado debajo del montón de la izquierda?"],
        ["s", "Ese montón soy yo. Calla un segundo, que vuelve a oírse."],
    ),
    date(2026, 12, 29): (
        "Patrulla de goma",
        "Los anunciadores han registrado el establo en fila india. El último ha encontrado unas huellas "
        "que salen por la puerta, rodean el lago y vuelven a entrar. El primero admite que son suyas.",
        ["c", "Dulcimiel, sácame a los patitos de la rotonda, que seguimos buscando el regalo."],
        ["s", "Les ha hecho un túnel en la pista. ¡Atención a la maniobra!"],
    ),
    date(2026, 12, 30): (
        "Se busca un escondite",
        "«Yo lo guardé donde seguro que me acordaba», insiste la Vaca. Para refrescarle la memoria, "
        "los animales han montado en el establo una obra de teatro sobre el día que hizo la maleta.",
        ["d", "¿Qué tal lo hace la vecina en el papel de paquete de Patita?"],
        ["m", "Lleva toda la tarde escondida. Mira, acaba de salir a hablar con la Vaca."],
    ),
    date(2026, 12, 31): (
        "¡Ha aparecido!",
        "Al descolgar el calendario del establo ha asomado un lazo rojo. Detrás estaba el último regalo "
        "de Sandra, con una nota de la Vaca para sí misma. «Acuérdate de mirar detrás del calendario».",
        ["v", "¡Castori, lo tengo! ¿Me prestas ese segundo que te sobra?"],
        ["m", "Para abrazar el paquete ya has gastado cuarenta y seis. ¿Qué hacemos con este?"],
    ),
    date(2027, 1, 1): (
        "Dos billetes de vuelta",
        "La Vaca ha salido de la Castora Celestial rumbo a Casa Tosico. Ha pedido ventanilla para "
        "el paquete del lazo rojo. «Que aprenda el camino. Si me despisto otra vez, que tire él de mí».",
        ["m", "La Vaca manda una postal desde el tren. Pregunta si ha florecido ya la peonía."],
        ["c", "Voy a acercarle el teléfono para que escuche cómo se abre."],
    ),
    date(2027, 1, 2): (
        "Una boya con pico",
        "Hay tanta niebla en la travesía de vuelta que el capitán ha perdido de vista el puerto. "
        "El patito anunciador ha saltado al agua. Cada vez que hay que girar a la derecha, hace cuac.",
        ["d", "¿Cómo sabremos si el paquete de Sandra ha subido al barco?"],
        ["c", "La Vaca lo lleva atado al cencerro. Oigo el clin, pero ¿de quién es ese bigote?"],
    ),
    date(2027, 1, 3): (
        "Arreglos en ruta",
        "En la primera parada en tierra firme, la Vaca ha encargado un bolsillo para llevar el regalo "
        "bien sujeto. El bolsillo ocupa toda la barriga. El sastre se ha reservado el derecho a firmarlo.",
        ["v", "Mimosuga, elige tú los botones del bolsillo de Patita."],
        ["c", "¿Cuántos quieres? Ayer dijiste dos y hoy me traes un plano con terraza."],
    ),
    date(2027, 1, 4): (
        "La escolta de Donetito",
        "Donetito ha salido al encuentro de la Vaca por el sendero de las jaras. Cada diez pasos vuelve "
        "a comprobar que el lazo rojo sigue en su sitio. La Vaca ya le ofrece la barriga sin que se lo pida.",
        ["c", "Aquí están las huellas de la Vaca y las de Donetito dando la vuelta al regalo."],
        ["v", "¿Y quién viene detrás de nosotros con esos pies tan chiquitines?"],
    ),
    date(2027, 1, 5): (
        "Vigilancia de barrio",
        "Cerca de Casa Tosico hay una farola con cuernos. Cuando pasa alguien, la farola silba y "
        "se cambia de acera. Un patito anunciador le ha metido el lazo rojo por dentro del abrigo.",
        ["d", "¿Los peces han visto a la Vaca desde aquí?"],
        ["c", "Han escrito algo en el cristal. Doctor, ¿qué pone?"],
    ),
    date(2027, 1, 6): (
        "El cuac más bajito",
        "A la vuelta de la esquina de Casa Tosico, la Vaca ensaya cómo decir «esto es para ti, Patita». "
        "Siempre se le quiebra un poquito la voz al llegar a «ti». El patito que se chivó le aprieta la pezuña.",
        ["m", "Dice la Vaca que está cerquita, con el lazo rojo. Y que le guardemos el secreto."],
        ["c", "De acuerdo. Pero a los que están cuchicheando en el zapato habrá que avisarlos también."],
    ),
}


def with_chronicle(issue, day):
    """Keep the original front page, cast, invitation and both ending slots."""
    title, text, first, second = CHRONICLES[day]
    lines = list(issue["lines"])
    choices = issue["choices"]
    # Avoid accidental clues in the original dialogue of these two editions.
    if day == date(2026, 12, 27):
        lines[-2] = ["s", "¿Y esos dos redondeles tan grandes?"]
    if day == date(2026, 12, 29):
        lines[1] = ["s", "He visto la suela a dos dedos de mi nariz."]
        prompt, voice, _ = choices[0]
        choices = [[prompt, voice, "Agárrate a mi cintura. ¡Desde arriba parece que estamos patinando en dos rosquillas!"],
                   choices[1]]
    return issue | {"column": [title, text], "lines": [first, second, *lines], "choices": choices}
