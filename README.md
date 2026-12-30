# ¡Sale con todo!

Videojuego de taquería callejera para celular. HTML, CSS y JavaScript puros: sin instalación, sin servicios externos y sin internet.

## Cómo jugarlo

- **En computadora:** abre `index.html` con doble clic.
- **En celular, un solo archivo:** genera `sale-con-todo.html` con `node empaquetar.js` (no se guarda en el repositorio). Pásalo al teléfono y ábrelo con el navegador. En iPhone, la vista previa de Archivos no ejecuta juegos: usa la opción de abajo o súbelo a cualquier hosting estático.
- **En celular por Wi-Fi:** en esta carpeta corre `python3 -m http.server 8000` y entra desde el teléfono a `http://IP-DE-TU-COMPUTADORA:8000`.

El progreso se guarda en el navegador (`localStorage`). Si borras sus datos, se borra la partida.

## Controles

Todo se puede **tocar** o **arrastrar**.

1. Toca la nota de un cliente para ver su pedido con texto.
2. Pon tortilla y carne en el comal. Anillo amarillo: le falta; verde: listo; rojo: se está quemando.
3. Toca lo que ya está listo para pasarlo a la tabla. Lo que agregues cae en **todos los platillos iluminados**.
4. Agrega los complementos. “Con todo” son todos los que hay en la barra.
5. Toca **Entregar**. Para corregir: Deshacer, volver a tocar un complemento para quitarlo, o Tirar.

## Qué hay en cada archivo

Para itch.io, sube ese mismo archivo con el nombre `index.html`.

| Archivo | Contenido |
|---|---|
| `js/datos.js` | Balance: precios, tiempos, días, mejoras. Empieza aquí para ajustar la dificultad. |
| `js/motor.js` | Reglas de la jornada, sin interfaz. |
| `js/dibujos.js` | Todos los gráficos SVG. |
| `js/sonido.js` | Mezcla de música y efectos. |
| `musica/componer.py` | Partituras. Genera `js/musica-*.js` (requiere fluidsynth, fluid-soundfont-gm, ffmpeg y mido). |
| `img/` | Portada y retrato del taquero. |
| `js/juego.js` | Pantallas, controles, tutorial, tienda y guardado. |
| `empaquetar.js` | Vuelve a generar `sale-con-todo.html` después de un cambio. |

## Pruebas (requieren Node)

- `node pruebas/reglas.js` revisa recetas, correcciones, cobro, quemado y derrota.
- `node pruebas/bot.js 1.2` juega 60 jornadas por día a 1.2 s por acción y muestra qué tan difícil es cada una.

## Tráiler

Video vertical de 1080×1920 con jugadas reales, cumbia y salsa originales. Frases y tiempos están en el guion `G` de `trailer/trailer.html`. Requiere Playwright y lo mismo que `musica/componer.py`.

```
mkdir tomas
python3 trailer/musica.py tomas
python3 trailer/voces.py tomas
node trailer/grabar.js tomas
node trailer/armar.js tomas img/portada.webp trailer.mp4
```
