#!/bin/bash
# csdr-arreglo 1.0 (EA7CL) · espera con límite en csdr, para que parar una cadena no se cuelgue
# y no deje oyentes fantasma. No toca los archivos del paquete libcsdr0.
#   sudo bash csdr-arreglo.sh aplicar LIBRERIA   pone la librería arreglada (no reinicia)
#   sudo csdr-arreglo quitar                     vuelve a la del paquete (no reinicia)
#   csdr-arreglo estado
# Al arrancar OpenWebRX, «preparar» solo la activa si la librería del paquete es la misma con la
# que se comprobó; si csdr se actualiza, OpenWebRX usa la del paquete.
set -e
D=/usr/local/lib/csdr-arreglo
PROG=/usr/local/sbin/csdr-arreglo
U=/etc/systemd/system/openwebrx.service.d/csdr-arreglo.conf
ENTORNO=/run/csdr-arreglo.env
PAQ="$(ls /usr/lib/*-linux-gnu/libcsdr++.so.0.18 2>/dev/null | head -1)"
huella() { sha256sum "$(readlink -f "$1")" | cut -d' ' -f1; }
raiz() { [ "$(id -u)" = 0 ] || { echo "Hay que usar sudo"; exit 1; }; }
case "${1:-estado}" in
  aplicar)
    raiz; [ -f "$2" ] && [ -n "$PAQ" ] || { echo "Falta la librería"; exit 1; }
    a="$(nm -D --defined-only "$PAQ" | awk '{print $3}' | sort | sha256sum)"
    b="$(nm -D --defined-only "$2" | awk '{print $3}' | sort | sha256sum)"
    [ "$a" = "$b" ] || { echo "La librería no es de la misma versión que la instalada: no se pone"; exit 1; }
    mkdir -p "$D"; install -m 644 "$2" "$D/nueva"; mv -f "$D/nueva" "$D/libcsdr++.so.0.18"
    huella "$PAQ" > "$D/original.sha256"
    [ "$(readlink -f "$0")" = "$PROG" ] || install -m 755 "$0" "$PROG"
    mkdir -p "$(dirname "$U")"
    printf '%s\n' "# EA7CL: csdr con la parada arreglada. Quitar: sudo csdr-arreglo quitar" "[Service]" \
      "ExecStartPre=+-$PROG preparar" "EnvironmentFile=-$ENTORNO" > "$U"
    systemctl daemon-reload; echo "Puesto. Se usa al reiniciar OpenWebRX." ;;
  preparar)
    raiz; rm -f "$ENTORNO"
    if [ -f "$D/libcsdr++.so.0.18" ] && [ "$(huella "$PAQ")" = "$(cat "$D/original.sha256")" ]; then
      echo "LD_LIBRARY_PATH=$D" > "$ENTORNO"; echo "csdr-arreglo: librería arreglada"
    else echo "csdr-arreglo: csdr ha cambiado, se usa la del paquete"; fi ;;
  quitar)
    raiz; rm -f "$U" "$ENTORNO"; rm -rf "$D"; systemctl daemon-reload; rm -f "$PROG"
    echo "Quitado. Reinicia OpenWebRX para volver a la del paquete." ;;
  estado)
    [ -f "$U" ] && echo "puesto" || echo "sin poner"
    P="$(systemctl show -p MainPID --value openwebrx)"
    [ "$(id -u)" = 0 ] && [ "$P" != 0 ] && awk '/libcsdr\+\+/{print "en uso: "$6}' "/proc/$P/maps" | sort -u ;;
  *) echo "Uso: csdr-arreglo aplicar LIBRERIA | quitar | estado"; exit 1 ;;
esac
