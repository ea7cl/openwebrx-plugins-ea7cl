# csdr_arreglo (csdr-arreglo) 1.0

Evita un cuelgue de csdr 0.18.45 que deja **oyentes fantasma**: al irse el último oyente de un perfil, parar la cascada
podía quedarse esperando para siempre y nadie más podía entrar ni salir de ese perfil.

- **Causa:** un aviso perdido entre hilos. `unblock()` avisa justo antes de que `Ringbuffer::wait()` empiece a esperar.
- **Arreglo:** `espera-con-limite.patch`. La espera dura como mucho 0,5 s y vuelve a mirar.
- **Medido:** csdr original, 2 cuelgues en unas 124.000 paradas; arreglado, 0 en 226.148.

No toca el paquete `libcsdr0`: la librería arreglada va aparte, en `/usr/local/lib/csdr-arreglo`, y OpenWebRX la usa por
`LD_LIBRARY_PATH`. Si csdr se actualiza, el arreglo se desactiva solo y hay que volver a compilar.

## Compilar e instalar

La librería no está en el repositorio, porque depende del equipo. Se compila desde el commit `2684a5c` de `luarvique/csdr`, que es el
que lleva el paquete 0.18.45 (la etiqueta 0.18.45 no coincide), con el parche puesto:

```bash
sudo bash csdr-arreglo.sh aplicar /ruta/libcsdr++.so.0.18   # comprueba que es de la misma versión que la instalada
sudo systemctl restart openwebrx
sudo csdr-arreglo estado                                    # debe decir «puesto» y «en uso»
```

Quitarlo: `sudo csdr-arreglo quitar` y reiniciar OpenWebRX.

Puesto en la Raspberry Pi (Debian 12, arm64) y en el Ubuntu 22.04 (amd64) desde el 18-12-2026. `pruebas/` tiene la que provoca el
cuelgue (`prueba_parada.py`), la de oyentes que entran y salen de golpe (`prueba_fantasmas.py`) y la de uso normal (`prueba_uso.py`).
