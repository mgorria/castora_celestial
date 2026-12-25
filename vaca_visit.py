"""Confirmed visit to Casa Tosico. This is separate from private gift plans."""
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

MADRID = ZoneInfo("Europe/Madrid")
ARRIVAL = datetime(2026, 12, 19, 8, 21, tzinfo=MADRID)
SEASON_END = datetime(2027, 1, 11, tzinfo=MADRID)
ANOMALY_START = datetime(2026, 12, 23, 21, tzinfo=MADRID)
ANOMALY_END = datetime(2026, 12, 25, tzinfo=MADRID)
RETURN_START = ANOMALY_END
LETTER_SENT = datetime(2026, 12, 19, 8, 22, 25, tzinfo=MADRID)
LETTER = "¡Patita, que ya he veniiiiido! 🐮🔔\n\nTú sacando al perro y yo entrando en Casa Tosico de puntillas. ¿Tú sabes lo difícil que es eso con cuatro pezuñas y un cencerro?\n\nCuando vuelvas, echa un ojito por casa. Y si el perro se pone a olisquear… dile de mi parte que no me chive. 🤫\n\nUn muuuubesito de la Vaca Mágica 💛"


def visit_arrived(now=None):
    return ARRIVAL <= (now or datetime.now(timezone.utc)) < SEASON_END


def public_visit(now):
    if not visit_arrived(now):
        return None
    return {"arrived": True, "today": now.astimezone(MADRID).date() == ARRIVAL.date()}


def radar_anomaly(now=None):
    """Public weather only. Never infer a new visit or reveal a private plan."""
    local = (now or datetime.now(timezone.utc)).astimezone(MADRID)
    if ANOMALY_START <= local < ANOMALY_END:
        return {"day": local.date().isoformat()}
    return None


# The calendar stays on the server. Only today's postcard travels to the browser.
_POSTCARDS = (
    ("forgot", 88, "¡Me he dejado uno!",
     "Patita, yo tan contenta porque ya te había traído todos tus regalos… y va un patito y me suelta «¿Y el de la Castora?». ¡Muuuuadre mía! Doy la vuelta y voy a por él.",
     "Media vuelta", "Un cuac ha hecho girar la aguja del radar."),
    ("outbound", 86, "Remando con la cola",
     "Voy camino de la Castora, Patita. Se me ha caído un remo y ahora, cada vez que estornudo, la barca da una vuelta entera. ¡Achís! Otra.",
     "Rumbo a la Castora", "La barquita dibuja círculos en el agua."),
    ("outbound", 91, "¡Tierra a la viiiista!",
     "Ya estoy en la Castora Celestial. He venido derechita al establo. Bueno, por la cocina. Bueno, he parado un poquitín en la cocina.",
     "Muelle de la Castora", "Dos miguitas de croqueta delatan el desembarco."),
    ("search", 89, "Hay algo en la paja",
     "Estoy buscando tu regalo en el pajar. Algo ronca debajo de mi pezuña. Patita, dime que no le enseñé a roncar a tu paquete.",
     "Pajar de la Castora", "Un ronquido corta la señal cada tres segundos."),
    ("search", 92, "Doce patitos y una pista",
     "Hemos seguido unas huellas misteriosas hasta el lago y de vuelta al establo. El jefe de la patrulla acaba de pedir que le midamos las patas.",
     "Lago de la Castora", "Doce puntitos amarillos persiguen al primero."),
    ("search", 94, "Yo hacía de mí",
     "Hoy hemos repetido el día en que hice la maleta. Yo hacía de mí, un patito hacía de maleta y a la que hacía de regalo tampoco la encontramos.",
     "Teatro del establo", "Se oye a alguien reír detrás del telón."),
    ("homebound", 96, "¡Lo tengoooo!",
     "Al quitar el calendario he visto una puntita de lazo rojo. ¡Tu regalo, Patita! Le había puesto una nota para acordarme. Por detrás del calendario, claro.",
     "Salida de la Castora", "El lazo rojo y el cencerro emiten juntos."),
    ("homebound", 93, "Billete para dos",
     "¡Vuelvo a Casa Tosico! Le he dejado la ventanilla del tren a tu paquete. Cada vez que pasamos por un túnel me pide la pezuña.",
     "Expreso de las nubes", "Dos billetes picados y un solo cencerro."),
    ("homebound", 90, "Gira donde diga cuac",
     "En el barco de vuelta hay tanta niebla que navegamos de oído. Menos mal que el patito sabe el camino. Bueno, eso dice él.",
     "Canal de la niebla", "Una boya amarilla acaba de pedir pan."),
    ("homebound", 95, "Bolsillo con huésped",
     "Me han cosido un bolsillo a la medida de tu regalo. Ya no se me escapa. Ahora tengo que aprender a subir escaleras sin darle con la barriga a cada peldaño.",
     "Escalera de las estrellas", "Un botón hace eco al compás de las pezuñas."),
    ("homebound", 97, "Escolta de cuatro patas",
     "Donetito ha salido a buscarme. Cada diez pasos me para, me olisquea el lazo y me deja seguir. Creo que se ha tomado muy en serio lo de que no se me olvide.",
     "Sendero de las jaras", "Ocho patitas avanzan hacia Casa Tosico."),
    ("near", 98, "Soy una farola",
     "Si ves una farola con cuernos cerca de casa, tú disimula. A mí me está saliendo fenomenal. Solo he mugido dos veces.",
     "Barrio de Casa Tosico", "Una farola se ha cambiado de acera."),
    ("near", 99, "Un cuac al oído",
     "Ya estoy cerquita, Patita. Llevo todo el camino ensayando «esto es para ti». Y ahora que casi puedo decírtelo me sale un muuu chiquitito.",
     "A un suspiro de casa", "El patito le aprieta la pezuña a la Vaca."),
    ("near", 98, "Guardia de puntillas",
     "Aquí sigo, cuidando de tu regalo. El patito se ha quedado dormido encima del lazo y tengo una pezuña que me hace cosquillas.",
     "Junto a Casa Tosico", "Guardia compartida con un patito dormido."),
    ("near", 99, "Cencerro de lana",
     "Para que no se me oiga tan cerca de casa le he puesto un calcetín al cencerro. Ahora cada vez que ando hace un clin de peluche.",
     "Junto a Casa Tosico", "Un calcetín amortigua la señal."),
    ("near", 98, "El nudo más seguro",
     "El patito me ha atado el lazo a la cola por si acaso. Muy buena idea hasta que me ha picado una oreja.",
     "Junto a Casa Tosico", "El lazo rojo sigue bien sujeto."),
    ("near", 99, "Te guardo un abrazo",
     "Tengo tu regalo a buen recaudo, Patita. Y en el otro bolsillo llevo un abrazo tan grande que ya no me abrocha el abrigo.",
     "Junto a Casa Tosico", "La señal se mantiene muy cerca."),
)
_DELIVERED = ("delivered", 100, "Ahora sí, Patita",
              "Ya tienes el último regalo. ¿Sabes qué me ha dicho el patito? Que si no me lo hubiera dejado en la Castora, me habría perdido la alegría de volver a verte. Y tiene razón.",
              "Casa Tosico", "Un último clin y dos huellas juntas en casa.")


def return_trip(now, delivered_at=None):
    """Only a confirmed handover can close the story, even on a saved page."""
    if not RETURN_START <= now < SEASON_END:
        return None
    day = now.astimezone(MADRID).date()
    chapter = _POSTCARDS[(day - RETURN_START.date()).days]
    if isinstance(delivered_at, str):
        try:
            stamp = datetime.fromisoformat(delivered_at)
        except ValueError:
            stamp = None
        if stamp and stamp.tzinfo and RETURN_START <= stamp <= now:
            chapter = _DELIVERED
    phase, signal, title, line, route, log = chapter
    return dict(day=day.isoformat(), phase=phase, signal=signal, title=title,
                line=line, route=route, log=log)


delivery_reader = lambda: None


def current_trip():
    return return_trip(datetime.now(timezone.utc), delivery_reader())
