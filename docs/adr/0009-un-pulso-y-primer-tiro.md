# ADR 0009 · Un solo pulso y el primer tiro no repite

Estado: aceptada (2026-12-28)

## Contexto

Entre el gesto y la mesa hay un azar: el temblor de la mano (`scatter` en `src/match/rules.js`), que mueve el punto de caída después de soltar. Medido el 28-dic-2026 con el gesto y el motor de verdad, explicaba cerca del 76 % de la varianza en volteos a cualquier nivel de mano. Un jugador casi perfecto acertaba apenas más que uno bueno, así que aprender a tirar dejaba de servir pronto.

En la calle, además, abrir pesaba demasiado: entre dos manos iguales ganaba quien abría cerca del 65 % de las veces, y en una de cada cuatro partidas el segundo perdía sin haber tirado.

## Decisión

Decisiones del dueño (28-dic-2026):

1. **Un solo pulso.** El temblor es el mismo en todos los modos, para el jugador y para los rivales: `PULSE` en `src/match/rules.js`, σ = 0.03 + 0.30 · fuerza⁵ (radios de tazo, por eje). A fuerza media manda la mano; el azar es sobre todo el costo de pegar fuerte. Si un modo queda fácil o difícil, se ajusta su dificultad (puntería, fuerza y apuesta de los rivales), nunca el pulso.
2. **El primer tiro de la partida no repite.** Quien abre tira una vez y pasa el turno, voltee o no; lo que volteó es suyo. Desde el segundo tiro, repetir funciona como siempre. Sin excepciones ni compensaciones.

Cómo se aplica la regla:

- Vive en el formato (`opened` en `src/match/format.js`), no en cada modo. La partida nace con `m.opening` (`round()` y el `init` de `street` y `budget`) y la marca se borra con el primer tiro. El Club cuenta sus propios turnos y llama a la misma función.
- Es el primer tiro **de la partida completa**: ni de cada turno, ni de cada desempate.
- Un tiro que se borra (Vicky, Rebobín) no contó: la marca vuelve con el resto de la mesa.
- Cargar (Gallo) no es tirar: si quien abre carga, el primer tiro de la partida es el del otro lado.
- El «segundo tiro al fallar» del Club no se gasta en el primer tiro: espera al siguiente fallo.
- Tito juega uno y uno: ahí nadie repite y no cambia nada. Calentar no tiene turnos.
- Una partida guardada antes de la regla no tiene la marca y termina con la regla con que empezó. No hay migración.

## Consecuencias

- La habilidad se nota más por tiro, y pegar fuerte sigue siendo una apuesta.
- Nadie pierde sin tirar.
- La ventaja cambia de lado: entre dos manos buenas quien abre gana cerca del 18 % de las veces y entre dos expertas, cerca del 2 %, porque el segundo casi no falla y encuentra la torre con dos tazos menos. Es conocido y aceptado al elegir una regla sin excepciones; el volado reparte quién abre.
- Los rivales de la calle, los anfitriones de Canal 99 y los examinadores del Club se volvieron a ajustar. Los golden de campaña y del Club se regeneraron por este cambio.
- Rayos X vale menos a fuerza media, donde el pulso ya casi no pesa, y conserva su valor en los tiros fuertes.

## Alternativas descartadas

- **Un pulso distinto por modo:** el mismo gesto daría resultados distintos según la pantalla.
- **Repetir en el primer tiro solo si volteas tres:** equilibra mejor abrir (51 % entre iguales), pero es una excepción que explicar.
- **Bajar el pulso sin tocar la apertura:** quien abre vacía la torre todavía más seguido.

## Verificación

- `test/opening.test.js`: la regla en la calle, por turnos, en el Club y con tiros borrados; los guardados de antes; los textos y la forma del pulso.
- `test/e2e/primer-tiro.js`: el gesto real, la recarga en pleno primer tiro y una partida anterior a la regla.
- `npm run balance` y `npm run balance:quick`: cuánto pesa el temblor a fuerza media, el experto por encima del bueno y que el segundo siempre tira.
