# Carioca de Luz

Malabares con carioca (poi) para **Meta Quest 3** en realidad mixta. Giras las cariocas en tu salón y la sala empieza a soñar al ritmo de la música. Es una página web con WebXR y three.js r160, sin instalación.

![Carioca de Luz](capturas/sueno-aurora.png)

## El sueño

Mientras giras, crece la luna que flota en la sala. Cada fase despierta algo, y todo reacciona a la música y al movimiento:

| Fase de la luna | Qué aparece | Cómo reacciona |
|---|---|---|
| Nueva | Agua de vóxeles, koi, motas y hojas | Cada golpe de la música suelta un anillo de ondas; el borde del estanque es un ecualizador |
| Creciente | Se abren los lotos de papel | Se encienden con el pulso |
| Cuarto | Suben las medusas del agua | Laten con el ritmo y recogen la onda de luz de cada vuelta |
| Gibosa | Aurora sobre la sala, los koi salen del agua y nadan por el aire | La aurora dibuja el espectro; los koi siguen tus bolas |
| Llena | Pasa la ballena de luz y la lluvia sube | La ballena canta; las gotas suben en cada golpe |

Cada vuelta completa deja una estrella que se une a la anterior, así que tus giros dibujan constelaciones. Si paras, la luna mengua y todo vuelve al agua.

En el menú, **Sueño** tiene tres modos: *Auto* (crece al girar), *Siempre* (todo despierto) y *Apagado*.

## Música

- **Sueño generativo** (por defecto): música propia que se toca sola. Quietas las cariocas, solo un colchón y un latido; al girar entran el bombo, el plato y el arpegio, y cada vuelta toca una campana.
- **Radios de internet**: SomaFM (ambient, chill, trance) y laut.fm (techno, minimal). Si una emisora no responde, vuelve la música generativa.
- **Tu música**: deja un `cancion.mp3` junto a `index.html` o elige un archivo en la portada.

El sonido pasa por un analizador (graves, medios, agudos, pulso y espectro). Si una radio no permite analizarla, suena igual y el mundo sigue un pulso de reserva.

## Atmósferas

Cuatro paletas que cambian a la vez las cariocas, el agua, los lotos, las medusas, la aurora y la luna: **Aurora**, **Ámbar**, **Abisal** y **Jardín**.

| | |
|---|---|
| ![Ámbar](capturas/sueno-ambar.png) | ![Ballena de luz](capturas/ballena-de-luz.png) |

## Lo que ya tenía

- Cariocas con física de cuerda (Verlet), largo ajustable entre 0,35 y 1,4 m.
- Formas de bola y efectos de estela: Sueño (nuevo, por defecto), arcoíris, fuego, hielo, neón, cinta, seda y LED con dibujos por persistencia de la vista.
- Detector de trucos (libre y retos), fiesta de chorros y focos al hacer trucos, aviones de papel en bandada, espejo, y grabación con replay en miniatura.
- Reflejos de luz en el suelo y las paredes reales de la sala.

La versión anterior sigue en [`clasico.html`](clasico.html).

## Controles

| Quest 3 | PC (modo de prueba) | Acción |
|---|---|---|
| Mover los mandos | Ratón (quieto: giran solas) | Girar las cariocas |
| B / Y | M | Menú: forma, efecto, cuerda, música, atmósfera, sueño, trucos… |
| A / X | 1 | Forma de la bola (o dibujo en modo LED) |
| Gatillo | Espacio | Chispas |
| Joystick arriba / abajo | Rueda | Largo de la cuerda |
| Joystick izquierda / derecha | 5 | Reflejos, agua y koi |
| Pulsar el joystick | 3 | Trucos |
| Agarre lateral | 4 | Grabar y replay |
| | 2, 6, 7, 8, 9, 0 | Efecto, aviones, espejo, fiesta, atmósfera, sueño |

## Archivos

- `index.html`: el juego (cariocas, agua, koi, trucos, menú).
- `js/audio.js`: música generativa, radios y análisis del sonido.
- `js/sueno.js`: luna, lotos, medusas, aurora, ballena, estrellas y lluvia.
- `lib/three.module.min.js`: three.js r160 incluido, para no depender de otra web.

## Probarlo en local

```bash
python -m http.server 8080
```

En el PC, abre http://localhost:8080/. Las Quest solo activan la realidad mixta si la página es segura (HTTPS): usa GitHub Pages o, en la red local, `servidor_https.py` con un certificado propio:

```bash
openssl req -x509 -newkey rsa:2048 -nodes -days 825 -keyout clave.pem -out cert.pem \
  -subj "/CN=carioca-local" -addext "subjectAltName=IP:<IP-DE-TU-PC>"
python servidor_https.py
```

## Apoyar el proyecto

Si te ha gustado y te apetece, puedes invitarme a un café ☕. Sin compromiso, ¡gracias!

[![Invítame a un café en Ko-fi](https://img.shields.io/badge/Ko--fi-Inv%C3%ADtame_a_un_caf%C3%A9-FF5E5B?logo=ko-fi&logoColor=white)](https://ko-fi.com/trastorillo)
