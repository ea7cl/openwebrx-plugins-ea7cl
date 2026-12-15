# Cambios

## 2.0 (15-12-2026)
- Detecta sola los archivos propios, con las mismas reglas que `copia_semanal`: entran los avisos de Telegram, los ganchos y horarios de apt y los módulos SoapySDR propios.
- Si falta algo imprescindible, la copia se da por fallida, dice qué falta y conserva las anteriores.
- Al restaurar rehace también nombre, zona horaria, servicios activados y desactivados, y comprueba el https.
- Ensayada en un Ubuntu 22.04 vacío y aislado, con un repositorio local haciendo de internet, y tras reiniciar. Sin probar con receptores reales.

## 1.0 (04-12-2026)
- Primera versión (no publicada aquí).
