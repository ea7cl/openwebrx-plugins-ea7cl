# oyentes (EA7CL) · lista de todos los clientes conectados para el plugin LST.
# Añade "openwebrx.oyentes" a /metrics.json: perfil, frecuencia, modo, filtro y país de
# cada cliente que cuenta OpenWebRX. Nunca la IP.
import logging
import threading
import time
import weakref
from ipaddress import ip_address

logger = logging.getLogger("owrx_oyentes")

BASE_PAISES = "/var/lib/openwebrx/geoip/dbip-country-lite.mmdb"

_cerrojo = threading.Lock()
_paises = weakref.WeakKeyDictionary()      # cliente -> código de país
_sintonias = weakref.WeakKeyDictionary()   # cliente -> (datos de la última sintonía, desde cuándo)
_ultima = {"lista": None, "en": 0.0}       # la misma lista vale CADUCA segundos para todos
CADUCA = 2
_lector = None
_lector_abierto = False


class Lista(list):
    """Lista que en /metrics (Prometheus, solo números) sale como su longitud."""
    def __format__(self, spec):
        return str(len(self))


def _pais(ip):
    global _lector, _lector_abierto
    if not _lector_abierto:
        _lector_abierto = True
        try:
            import maxminddb
            _lector = maxminddb.open_database(BASE_PAISES)
        except Exception as e:
            logger.warning("sin base de países: %s", e)
    try:
        ip = ip_address(ip.split("%")[0].strip())
        ip = getattr(ip, "ipv4_mapped", None) or ip
        if _lector is None or ip.is_private:
            return ""
        return ((_lector.get(str(ip)) or {}).get("country") or {}).get("iso_code") or ""
    except Exception:
        return ""


def _leer(c):
    """Sintonía del cliente, o None si OpenWebRX está creando o cerrando su receptor ahora mismo.
    Con el cerrojo cogido nadie puede cerrarlo mientras se lee, y nunca se espera por él."""
    if not c.dspLock.acquire(blocking=False):
        return None
    try:
        return _sintonia(c)
    except Exception as e:
        logger.debug("sintonía no disponible: %s", e)
        return None
    finally:
        c.dspLock.release()


def _sintonia(c):
    from owrx.modes import Modes
    sdr, dsp = c.sdr, c.dsp
    r = {}
    if sdr is None:
        return r
    r["perfil"] = "{}|{}".format(sdr.getId(), sdr.getProfileId())
    r["nombre"] = sdr.getProfileName()
    p = dsp.props if dsp is not None else sdr.getProps()

    def v(clave):
        return p[clave] if clave in p else None

    centro = v("center_freq")
    if v("offset_freq") is not None and centro is not None:
        r["frec"] = int(centro + v("offset_freq"))
    else:
        # aún no ha sintonizado nada: está en la frecuencia inicial del perfil
        f = v("start_freq") or centro
        r["frec"] = int(f) if f else None
    if v("mod"):
        r["base"] = v("mod")
        r["modo"] = v("secondary_mod") or v("mod")
    else:
        r["modo"] = v("start_mod") or ""
        m = Modes.findByModulation(r["modo"])
        r["base"] = m.get_modulation() if m else r["modo"]
    r["corte"] = [v("low_cut"), v("high_cut")]
    return r


def lista():
    from owrx.client import ClientRegistry
    reg = ClientRegistry.getSharedInstance()
    with _cerrojo:
        ahora = time.monotonic()
        if _ultima["lista"] is not None and ahora - _ultima["en"] < CADUCA:
            return _ultima["lista"]
        salida = Lista()
        for c in list(reg.clients):
            datos, desde = _sintonias.get(c, ({}, ahora))
            nuevos = _leer(c)
            if nuevos is not None and nuevos != datos:
                if any(nuevos.get(k) != datos.get(k) for k in ("perfil", "frec", "modo")):
                    desde = ahora
                datos = nuevos
            _sintonias[c] = (datos, desde)
            if c not in _paises:
                _paises[c] = _pais(reg.getIp(c.conn.handler))
            salida.append(dict(datos, pais=_paises[c], segundos=int(ahora - desde)))
        _ultima.update(lista=salida, en=ahora)
        return salida


def _segura():
    try:
        return lista()
    except Exception:
        logger.exception("no se pudo hacer la lista de oyentes")
        return None


def aplicar(g):
    """Al final de owrx/metrics.py."""
    M, DirectMetric = g["Metrics"], g["DirectMetric"]
    orig = M.__init__

    def __init__(self):
        orig(self)
        self.addMetric("openwebrx.oyentes", DirectMetric(_segura))
    M.__init__ = __init__
