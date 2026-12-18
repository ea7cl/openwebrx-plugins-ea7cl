# Historial de perfil_recordado

## v0.4 — 18-dic-2026
- Al abrir la página, el servidor pone primero su perfil inicial y unos 2,5 s después se salta al recordado.
  Ese rato ya no suena: con el SQL abierto se oía ruido de FM (por ejemplo, si se dejó en TETRA, que no lleva SQL).
- Vale también para los enlaces a otro perfil, las reconexiones y el SUB del doble receptor. Si ya se está en
  el perfil, suena desde el principio. Como mucho calla 8 s (`MAX_CALLADO`).
- Probada e instalada en la Pi y en el servidor el 18-12-2026.

## v0.3 — 21-nov-2026
- Si el enlace pide una frecuencia que no está en el perfil inicial, salta al perfil que la cubre
  (lista de profile_jump) con la frecuencia y el modo del enlace.
- Arreglo: la primera apertura de la página ya no cuenta como reconexión (solo si antes hubo un corte).
  Sin esto, el arreglo de la 0.2 podía no actuar nunca.
- Probada en la Pi (enlace a otro perfil, F5 y corte de conexión) e instalada en el receptor.

## v0.2 — 21-nov-2026
- Al entrar por un enlace con `#freq=` que se diferencia más de 50 Hz de lo recordado, no se vuelve
  al último perfil. Las recargas (F5) y las reconexiones siguen igual.

## v0.1 — 3-nov-2026
- Guardado en el repositorio tal como funciona en el servidor, con instalador y desinstalador.
