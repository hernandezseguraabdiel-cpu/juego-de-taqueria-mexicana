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

## Historia

La primera vez que se abre, el juego cuenta la historia de Nico y doña Lucha en seis viñetas y pasa directo al primer pedido. Se repite desde Ajustes, “Ver la historia”. Nada suena hasta que el jugador toca “Activar sonido”.

Los textos están en `GUION` (`js/historia.js`). Las ilustraciones están en `img/h1.webp` a `h6b.webp` (las que terminan en `f` son el primer plano recortado, para dar profundidad) y `js/vinetas.js` define su cámara y sus luces. Las voces son sintéticas, con acento mexicano. Para poner voces reales, reemplaza `musica/historia/*.mp3` y corre `python3 musica/voces_historia.py --juntar`.

## Poderes de taquero

Se desbloquean del día 2 al 7. Eliges tres antes de cada jornada. La barra del chile sube con cada pedido correcto y más con combos. Solo hay un poder activo a la vez, cada uno tiene recarga y sirve hasta tres veces por jornada.

| Poder | Día | Efecto |
|---|---|---|
| ¡Tortilla turbo! | 2 | 10 s: tortillas al doble de velocidad y dos complementos por toque |
| ¡Ahorita sale, jefe! | 3 | Todos recuperan 35% de su paciencia, sin pasar del máximo |
| El pastor legendario | 4 | 8 s: porciones de pastor sin espera |
| Salsa de la buena | 5 | 15 s: 60% más propina en pedidos correctos |
| Paro de la banda | 6 | 12 s: un ayudante repone los ingredientes, que se cobran igual |
| Manos de taquero | 7 | Arma solos los siguientes tres tacos si hay ingredientes listos |

## Eventos

- **Del barrio:** Salió el Metro (día 3), El cliente de siempre (4), Pedido de la oficina (5), Hora pico (6), Hora de la cena (7) y Se soltó la lluvia (8). Se anuncian antes de empezar y nunca hay dos activos.
- **Ya te la sabes, carnal:** desde el día 3, máximo una vez por jornada. Si fallas, el Mapache se lleva hasta 10% de lo ganado ese día (6% o 3% con la caja de seguridad). Se apaga en Ajustes, Accesibilidad.

## Qué hay en cada archivo

Para itch.io, sube ese mismo archivo con el nombre `index.html`.

| Archivo | Contenido |
|---|---|
| `js/datos.js` | Balance: precios, tiempos, días, mejoras, poderes (`PODERES`) y eventos (`EVENTOS`, `ROBO`). Empieza aquí para ajustar la dificultad. |
| `js/motor.js` | Reglas de la jornada, sin interfaz. |
| `js/dibujos.js` | Todos los gráficos SVG. |
| `js/sonido.js` | Mezcla de música y efectos. |
| `musica/componer.py` | Partituras. Genera `js/musica-*.js` (requiere fluidsynth, fluid-soundfont-gm, ffmpeg y mido). |
| `img/` | Portada, retrato del taquero y logo de AB Studio. |
| `js/juego.js` | Pantallas, controles, tutorial, tienda y guardado. |
| `empaquetar.js` | Vuelve a generar `sale-con-todo.html` después de un cambio. |

## Pruebas (requieren Node)

- `node pruebas/reglas.js` revisa recetas, correcciones, cobro, quemado, derrota, poderes, robo y eventos.
- `node pruebas/bot.js 1.2` juega 60 jornadas por día a 1.2 s por acción y muestra qué tan difícil es cada una, con y sin poderes. Agrega primer y último día para revisar solo una parte: `node pruebas/bot.js 1.2 7 10`.

## Tráiler

Video vertical de 1080×1920 con jugadas reales, cumbia y salsa originales. Frases y tiempos están en el guion `G` de `trailer/trailer.html`. Requiere Playwright y lo mismo que `musica/componer.py`.

```
mkdir tomas
python3 trailer/musica.py tomas
python3 trailer/voces.py tomas
node trailer/grabar.js tomas
node trailer/armar.js tomas img/portada.webp trailer.mp4
```
