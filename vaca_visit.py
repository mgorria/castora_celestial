"""Confirmed visit to Casa Tosico. This is separate from private gift plans."""
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

MADRID = ZoneInfo("Europe/Madrid")
ARRIVAL = datetime(2026, 12, 19, 8, 21, tzinfo=MADRID)
SEASON_END = datetime(2027, 1, 11, tzinfo=MADRID)
ANOMALY_START = datetime(2026, 12, 23, 21, tzinfo=MADRID)
ANOMALY_END = datetime(2026, 12, 25, tzinfo=MADRID)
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
