#!/bin/bash
# oyentes (EA7CL) · parte de LST que va en el servidor: la lista de todos los clientes.
#   sudo bash oyentes-servidor.sh aplicar    la pone (copia antes owrx/metrics.py) y reinicia OpenWebRX
#   sudo bash oyentes-servidor.sh deshacer   la quita, deja metrics.py como estaba y reinicia
#   bash oyentes-servidor.sh estado
# --sin-reiniciar: no reinicia OpenWebRX. Se reaplica solo tras cada actualización de paquetes.
set -e
A="${1:-estado}"; OPC="$2"
AQUI="$(cd "$(dirname "$(readlink -f "$0")")" && pwd)"
GUARDADO=/usr/local/share/owrx-oyentes
ORIGEN="$AQUI/../servidor/owrx_oyentes"
[ -d "$ORIGEN" ] || ORIGEN="$AQUI/owrx_oyentes"
[ -d "$ORIGEN" ] || ORIGEN="$GUARDADO/owrx_oyentes"
D="${OY_D:-/usr/lib/python3/dist-packages}"
M="$D/owrx/metrics.py"
INI="# >>> oyentes (EA7CL) >>>"; FIN="# <<< oyentes (EA7CL) <<<"
[ -f "$M" ] || { echo "No encuentro $M"; exit 1; }
[ "$A" = estado ] || [ -n "$OY_D" ] || [ "$(id -u)" = 0 ] || { echo "Hay que usar sudo"; exit 1; }
reiniciar() { [ -n "$OPC" ] || [ -n "$OY_D" ] || systemctl restart openwebrx; }
case "$A" in
  aplicar)
    if ! grep -qF "$INI" "$M"; then
      VER="$(dpkg-query -W -f='${Version}' openwebrx 2>/dev/null || echo desconocida)"
      C="/var/backups/owrx-oyentes/$VER"; [ -n "$OY_D" ] && C="$D/copia"
      mkdir -p "$C"; cp -a "$M" "$C/metrics.py"
      printf '%s\n' "$INI" "try:" "    import owrx_oyentes" "    owrx_oyentes.aplicar(globals())" \
        "except Exception as _e:" "    import logging as _l" \
        "    _l.getLogger('owrx_oyentes').warning('lista de oyentes desactivada: %s', _e)" "$FIN" >> "$M"
      echo "Enganche puesto en metrics.py (copia en $C)"
    fi
    rm -rf "$D/owrx_oyentes"; cp -r "$ORIGEN" "$D/owrx_oyentes"; rm -rf "$D/owrx_oyentes/__pycache__"
    chmod 755 "$D/owrx_oyentes"; chmod 644 "$D"/owrx_oyentes/*.py
    python3 -m py_compile "$M" "$D/owrx_oyentes/__init__.py"
    if [ -z "$OY_D" ]; then
      if [ "$(readlink -f "$ORIGEN")" != "$GUARDADO/owrx_oyentes" ]; then
        rm -rf "$GUARDADO"; mkdir -p "$GUARDADO"; cp -r "$ORIGEN" "$GUARDADO/"
        install -m 755 "$AQUI/oyentes-servidor.sh" /usr/local/sbin/oyentes-servidor
      fi
      echo 'DPkg::Post-Invoke { "if [ -x /usr/local/sbin/oyentes-servidor ] && ! grep -q owrx_oyentes /usr/lib/python3/dist-packages/owrx/metrics.py; then /usr/local/sbin/oyentes-servidor aplicar || true; fi"; };' \
        > /etc/apt/apt.conf.d/99owrx-oyentes
    fi
    reiniciar; echo "Puesta." ;;
  deshacer)
    if grep -qF "$INI" "$M"; then sed -i "/^# >>> oyentes (EA7CL) >>>\$/,/^# <<< oyentes (EA7CL) <<<\$/d" "$M"; fi
    rm -rf "$D/owrx_oyentes"
    [ -n "$OY_D" ] || rm -rf /etc/apt/apt.conf.d/99owrx-oyentes "$GUARDADO" /usr/local/sbin/oyentes-servidor
    python3 -m py_compile "$M"
    reiniciar; echo "Quitada." ;;
  estado)
    grep -qF "$INI" "$M" && [ -d "$D/owrx_oyentes" ] && echo "puesta" || echo "sin poner" ;;
  *) echo "Uso: sudo bash $0 aplicar|deshacer|estado"; exit 1 ;;
esac
