# Carioca de Luz

Juego de malabares con carioca (poi) para **Meta Quest 3** en realidad mixta (passthrough). Es una sola página web con WebXR y three.js r160.

![Carioca de Luz](capturas/version-unida.png)

## Qué tiene

- Cariocas con física de cuerda (Verlet). La cuerda mide entre 0,35 y 1,4 m y se ajusta con el joystick.
- Bolas brillantes en varias formas (esfera, estrella, diamante, anillo y cubo), con su estela de luz.
- Efectos de estela: arcoíris, fuego, hielo, neón, cinta y **LED**. En modo LED, la cuerda dibuja emoticonos por persistencia de la vista.
- Modo aprendizaje con orbes para practicar giros, cruces y weaves.
- Entorno: objetos de neón, reflejos en el suelo y las paredes, agua de vóxeles con peces koi, aviones en bandada y modo «Fiesta» al hacer trucos.
- Música: un tema propio o radios de laut.fm.

## Controles

| Quest 3 | PC (modo de prueba) | Acción |
|---|---|---|
| Mover los mandos | Ratón | Girar la carioca |
| A / X | 1 | Forma de la bola (o dibujo en modo LED) |
| B / Y | 2 | Efecto de la estela |
| Pulsar el joystick | 3 | Modo aprendizaje |
| Agarre lateral | 4 | Música |
| Joystick izquierda / derecha | 5 | Reflejos / koi |
| Gatillo | Espacio | Chispas |
| Joystick arriba / abajo | Rueda | Largo de la cuerda |

## Probarlo en local

```bash
python -m http.server 8080
```

En el PC, abre http://localhost:8080/index.html.

Las Quest solo activan la realidad mixta si la página es segura (HTTPS). En la red local puedes usar `servidor_https.py` con un certificado propio:

```bash
openssl req -x509 -newkey rsa:2048 -nodes -days 825 -keyout clave.pem -out cert.pem \
  -subj "/CN=carioca-local" -addext "subjectAltName=IP:<IP-DE-TU-PC>"
python servidor_https.py
```

En el navegador de las Quest, abre `https://<IP-DE-TU-PC>:8443/index.html` y acepta el aviso del certificado.

## Capturas

| | |
|---|---|
| ![LED](capturas/led-dibujos.png) | ![Koi](capturas/koi-natacion.png) |
| ![Agua](capturas/agua-voxeles.png) | ![Aviones](capturas/bandada.png) |
