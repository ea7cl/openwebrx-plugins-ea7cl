#!/usr/bin/env python3
# EA7CL: cada minuto lee en la Raspberry el pie de foto que ya genera weewx
# (piedefoto.txt, el mismo que se pone en la foto de la camara), saca los
# valores y los deja en la carpeta del plugin meteo_letrero de OpenWebRX+.
# De la página principal de weewx (index.html) saca la lluvia del año y todo lo
# demás («mas»), que enseña el icono del mapa (plugin de mapa weewx_mapa_ea7cl).
# En la Raspberry no se toca nada: solo se leen esas páginas por la red local.
import html, json, os, re, time, urllib.request

ORIGENES = ['http://192.168.1.128/piedefoto.txt',
            'http://192.168.1.128/weewx/piedefoto.txt']
PORTADA = 'http://192.168.1.128/'
DESTINO = '/usr/lib/python3/dist-packages/htdocs/plugins/receiver/meteo_letrero/datos.json'


def leer(origenes=ORIGENES):
    for url in origenes:
        try:
            with urllib.request.urlopen(url + '?t=%d' % time.time(), timeout=10) as r:
                b = r.read()
            try:
                return b.decode('utf-8')
            except UnicodeDecodeError:
                return b.decode('latin-1')
        except Exception:
            continue
    return None


def num(rx, t):
    m = re.search(rx, t, re.I)
    return m.group(1).strip() if m else ''


def portada():
    # texto seguido de la tabla de weewx, sin etiquetas
    t = re.sub(r'<[^>]*>', ' ', html.unescape(leer([PORTADA]) or ''))
    return ' '.join(t.split())


N = r'(-?[\d.,]+)'
H = r'a las (\d{1,2}:\d{2})'
MESES = 'ene feb mar abr may jun jul ago sep oct nov dic'.split()


def mas(t):
    # Cada dato es una lista. Lo que no aparezca en la página no se pone, y el
    # mapa no enseña esa línea.
    reglas = {
        'temp': r'Temperatura Exterior ' + N + '°C',
        'sensacion': r'Última Lectura.*?Sensación Térmica ' + N + '°C',
        'calor': r'Última Lectura.*?Índice de Calor ' + N + '°C',
        'rocio': r'Punto de Rocío ' + N + '°C',
        'hum': r'Última Lectura.*?Humedad ' + N + '%',
        'presion': r'Presión ' + N + ' hPa',
        'tendencia': r'Tendencia de la Presión \(3 horas\) ' + N + ' hPa',
        'lluvia_h': r'Intensidad de Lluvia ' + N + ' mm/h',
        'viento': r'Viento \(Vel\. Med\.\) ' + N + r' km/h(?: del (\w+) \((\d+)°\)| del \S+(?: \(\S*\))?)?',
        'racha': r'Racha de viento ' + N + r' km/h(?: del (\w+) \((\d+)°\)| del \S+(?: \(\S*\))?)?',
        'uv': r'Última Lectura.*?Índice UV ' + N,
        'sol': r'Última Lectura.*?Radiación ' + N + ' W/m²',
        'temp_mm': r'Temperatura Máx\. Temperatura Mín\. ' + N + '°C ' + H + ' ' + N + '°C ' + H,
        'hum_mm': r'Humedad Máx\. Humedad Mín\. ' + N + '% ' + H + ' ' + N + '% ' + H,
        'presion_mm': r'Presión Máx\. Presión Mín\. ' + N + ' hPa ' + H + ' ' + N + ' hPa ' + H,
        'racha_max': r'Racha Máx\. del Viento ' + N + r' km/h(?: del (\w+) \((\d+)°\)| del \S+(?: \(\S*\))?)? ' + H,
        'lluvia_hoy': r'Lluvia total de hoy ' + N + ' mm',
        'lluvia_mes': r'Lluvia total este mes ' + N + ' mm',
        'lluvia_ano': r'Lluvia total este año ' + N + ' mm',
        'amanece': r'Amanece a las: (\d{1,2}:\d{2})',
        'atardece': r'Atardece a las: (\d{1,2}:\d{2})',
    }
    d = {}
    for clave, rx in reglas.items():
        m = re.search(rx, t)
        if m:
            d[clave] = [x or '' for x in m.groups()]
    m = re.search(r'Actuales: (\d{1,2})-(\w{3})-(\d{4}) (\d{1,2}):(\d{2})', t)
    if m and m.group(2).lower() in MESES:
        d['medido'] = int(time.mktime((int(m.group(3)), MESES.index(m.group(2).lower()) + 1,
                                       int(m.group(1)), int(m.group(4)), int(m.group(5)), 0, 0, 0, -1)))
    return d


def main():
    t = leer()
    if not t:
        return
    # el texto va entre comillas: text 0, 0 "..."
    m = re.search(r'"(.*)"', t, re.S)
    texto = ' '.join((m.group(1) if m else t).split())
    todo = mas(portada())
    datos = {
        'texto': texto,
        'temp': num(r'Temp\.?:\s*(-?[\d.,]+)', texto),
        'hum': num(r'Hum\.?:\s*([\d.,]+)', texto),
        'viento': num(r'Viento:\s*([\d.,]+)', texto),
        'dir': num(r'Viento:[^,]*?-\s*([A-Za-z]{1,3})\b', texto),
        'lluvia': num(r'Lluvia hoy:\s*([\d.,]+)', texto),
        'lluvia_ano': todo.get('lluvia_ano', [''])[0],
        'uv': num(r'UV:\s*([\d.,]+)', texto),
        'racha': num(r'Racha[^:]*:\s*([\d.,]+)', texto),
        'racha_hora': num(r'Racha[^,]*?(\d{1,2}:\d{2})', texto),
        'hora': num(r'\b(\d{1,2}:\d{2})(?::\d{2})?\b', texto),
        'mas': todo,
        'copiado': int(time.time()),
    }
    tmp = DESTINO + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(datos, f, ensure_ascii=False)
    os.chmod(tmp, 0o644)
    os.replace(tmp, DESTINO)


if __name__ == '__main__':
    main()
