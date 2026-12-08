#!/usr/bin/env python3
"""Proxy de PRUEBA (solo para probar cabecera_info_ea7cl sin instalarlo).

Muestra la página real de un OpenWebRX+ (por defecto el Ubuntu 192.168.1.115:8073)
y le añade el plugin cabecera_info_ea7cl como si estuviera instalado:
  - /static/plugins/receiver/cabecera_info_ea7cl/* -> archivos locales
  - /static/plugins/receiver/init.js           -> init.js del servidor + Plugins.load('cabecera_info_ea7cl')
  - todo lo demás (incluido el WebSocket)      -> se pasa tal cual al servidor
No escribe nada en el servidor: es un oyente más.

Uso:  python3 proxy_prueba.py [puerto_local] [host:puerto_destino]
"""
import os
import socket
import sys
import threading

LOCAL_PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8092
DEST = sys.argv[2] if len(sys.argv) > 2 else "192.168.1.115:8073"
# opcional: carpeta con un juego de plugins propio (con su init.js) que
# sustituye a los del servidor; lo que no esté ahí se pide al servidor
PLUGDIR = sys.argv[3] if len(sys.argv) > 3 else None
PLUGPREFIX = "/static/plugins/receiver/"
DHOST, DPORT = DEST.split(":")[0], int(DEST.split(":")[1])
BASE = os.path.dirname(os.path.abspath(__file__))
PREFIX = "/static/plugins/receiver/cabecera_info_ea7cl/"
INIT = "/static/plugins/receiver/init.js"
TYPES = {".js": "application/javascript", ".css": "text/css", ".png": "image/png", ".html": "text/html; charset=utf-8"}


def read_head(sock):
    data = b""
    while b"\r\n\r\n" not in data:
        chunk = sock.recv(65536)
        if not chunk:
            return None, b""
        data += chunk
        if len(data) > 1 << 20:
            return None, b""
    head, rest = data.split(b"\r\n\r\n", 1)
    return head, rest


def reply(sock, code, body, ctype="text/plain"):
    sock.sendall(("HTTP/1.1 %s\r\nContent-Type: %s; charset=utf-8\r\nContent-Length: %d\r\n"
                  "Cache-Control: no-store\r\nConnection: close\r\n\r\n" % (code, ctype, len(body))).encode() + body)


def fetch_upstream(path):
    s = socket.create_connection((DHOST, DPORT), timeout=10)
    s.sendall(("GET %s HTTP/1.1\r\nHost: %s\r\nConnection: close\r\nAccept-Encoding: identity\r\n\r\n" % (path, DEST)).encode())
    data = b""
    while True:
        c = s.recv(65536)
        if not c:
            break
        data += c
    s.close()
    head, body = data.split(b"\r\n\r\n", 1)
    if b"chunked" in head.lower():
        out, rest = b"", body
        while rest:
            line, rest = rest.split(b"\r\n", 1)
            n = int(line.split(b";")[0], 16)
            if n == 0:
                break
            out += rest[:n]
            rest = rest[n + 2:]
        body = out
    return body


def pipe(a, b):
    try:
        while True:
            d = a.recv(65536)
            if not d:
                break
            b.sendall(d)
    except OSError:
        pass
    finally:
        for s in (a, b):
            try:
                s.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass


def handle(client):
    try:
        head, rest = read_head(client)
        if head is None:
            client.close()
            return
        lines = head.decode("latin-1").split("\r\n")
        method, path, _ = (lines[0].split(" ") + ["", "", ""])[:3]
        clean = path.split("?")[0]
        if method == "GET" and PLUGDIR and clean.startswith(PLUGPREFIX) and ".." not in clean:
            f = os.path.join(PLUGDIR, clean[len(PLUGPREFIX):])
            if os.path.isfile(f):
                with open(f, "rb") as fh:
                    reply(client, "200 OK", fh.read(), TYPES.get(os.path.splitext(f)[1], "application/octet-stream"))
                client.close()
                return
        if method == "GET" and clean.startswith(PREFIX):
            name = os.path.basename(clean)
            f = os.path.join(BASE, "cabecera_info_ea7cl", name)
            if os.path.isfile(f):
                with open(f, "rb") as fh:
                    reply(client, "200 OK", fh.read(), TYPES.get(os.path.splitext(f)[1], "application/octet-stream"))
            else:
                reply(client, "404 Not Found", b"no")
            client.close()
            return
        # imágenes que el Ubuntu tiene y la Pi no (iconos de los botones de paso +/-)
        if method == "GET" and PLUGDIR and clean.startswith("/static/gfx/") and ".." not in clean:
            f = os.path.join(PLUGDIR, "gfx-ubuntu", os.path.basename(clean))
            if os.path.isfile(f):
                with open(f, "rb") as fh:
                    reply(client, "200 OK", fh.read(), TYPES.get(os.path.splitext(f)[1], "application/octet-stream"))
                client.close()
                return
        # página principal: con un juego de plugins propio (banco de la Pi) se le añade el bloque
        # de botones de paso +/- que el Ubuntu tiene en su index.html (pasos-ubuntu.html), para
        # que la página se vea como la del Ubuntu
        pasos = os.path.join(PLUGDIR, "pasos-ubuntu.html") if PLUGDIR else None
        if method == "GET" and clean in ("/", "/index.html") and pasos and os.path.isfile(pasos):
            body = fetch_upstream(path)
            ancla = b'<div class="openwebrx-panel-line">\n                        <select id="openwebrx-sdr-profiles-listbox"'
            if b'id="id-step-freq"' not in body and ancla in body:
                with open(pasos, "rb") as fh:
                    body = body.replace(ancla, fh.read() + b"\n" + ancla, 1)
            reply(client, "200 OK", body, "text/html; charset=utf-8")
            client.close()
            return
        if method == "GET" and clean == INIT:
            body = fetch_upstream(path)
            if b"cabecera_info_ea7cl" not in body:
                body += b"\n// PRUEBA (proxy)\nPlugins.load('cabecera_info_ea7cl');\n"
            reply(client, "200 OK", body, "application/javascript")
            client.close()
            return
        upgrade = any(l.lower().startswith("upgrade:") for l in lines[1:])
        out = [lines[0]]
        for l in lines[1:]:
            k = l.split(":", 1)[0].strip().lower()
            if k == "host":
                out.append("Host: " + DEST)
            elif k in ("connection", "keep-alive") and not upgrade:
                continue
            elif k == "accept-encoding":
                continue
            else:
                out.append(l)
        if not upgrade:
            out.append("Connection: close")
        up = socket.create_connection((DHOST, DPORT), timeout=15)
        up.settimeout(None)
        up.sendall(("\r\n".join(out) + "\r\n\r\n").encode("latin-1") + rest)
        t = threading.Thread(target=pipe, args=(up, client), daemon=True)
        t.start()
        pipe(client, up)
        t.join()
    except Exception as e:
        try:
            reply(client, "502 Bad Gateway", str(e).encode())
        except OSError:
            pass
    finally:
        try:
            client.close()
        except OSError:
            pass


def main():
    srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    srv.bind(("0.0.0.0", LOCAL_PORT))
    srv.listen(64)
    print("proxy de prueba en :%d -> %s" % (LOCAL_PORT, DEST), flush=True)
    while True:
        c, _ = srv.accept()
        threading.Thread(target=handle, args=(c,), daemon=True).start()


if __name__ == "__main__":
    main()
