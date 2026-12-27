# ADR 0004 · Cómo escribimos y hacemos cumplir los ADR

Estado: aceptada (2026-12-26).

## Contexto

Los ADR 0001 y 0002 se escribieron sin plantilla ni estado. El 0002 se amplió fase a fase y no queda claro qué parte sigue vigente. Con el ADR 0003 aparecen reglas que el CI hace cumplir; sin un vínculo explícito, la regla y su justificación pueden separarse.

## Decisión

### Cuándo escribir un ADR

Para una decisión que dura más que una fase y que alguien podría querer revertir sin saber por qué se tomó: arquitectura, formato de datos, dependencias, reglas del repo. El estado del trabajo, las guías y los pendientes van en el HANDOFF.

### Archivo y numeración

- `docs/adr/NNNN-titulo-en-kebab-case.md`: cuatro dígitos, minúsculas, sin acentos.
- El número es el siguiente libre y nunca se reutiliza, aunque el ADR se descarte. Si dos PRs en paralelo toman el mismo número, el que entra segundo renumera.

### Estados

Una línea `Estado:` bajo el título, con uno de:

- `propuesta`: en un PR abierto, todavía en discusión.
- `aceptada`: vigente. Puede llevar la fecha: `aceptada (AAAA-MM-DD)`.
- `reemplazada por NNNN`: la decisión cambió. El ADR nuevo dice qué reemplaza.
- `obsoleta`: ya no aplica (por ejemplo, se quitó el sistema) y nada la reemplaza.

Un ADR aceptado no se reescribe. Se permiten aclaraciones y ampliaciones que no cambian la decisión (como las fases del 0002). Cambiar la decisión es un ADR nuevo, y el viejo pasa a `reemplazada por NNNN`.

### Plantilla

```markdown
# ADR NNNN · Título

Estado: propuesta

## Contexto

Qué problema hay y qué restricciones importan.

## Decisión

Qué se hace. Concreto: archivos, valores, límites.

## Consecuencias

Qué se gana, qué cuesta y qué cambia para las próximas fases.

## Verificación

Qué lo comprueba: una prueba, un paso del CI, una revisión manual.
```

Las secciones se pueden adaptar (el 0001 tiene una lista de pasos), pero Contexto, Decisión y Verificación no faltan en un ADR nuevo.

### Reglas verificables

Si un ADR establece una regla que una máquina puede comprobar, el mismo PR:

1. Agrega la regla a `tools/repo-rules.json` con `"adr": "NNNN"`, o una comprobación en `tools/check-repo.js`, o una prueba.
2. Nombra esa herramienta en la sección «Verificación» del ADR.
3. Dice en el ADR cómo pedir una excepción.

## Consecuencias

- Al adoptar este ADR, el 0001 y el 0002 ganaron la línea `Estado: aceptada.`
- Un ADR mal nombrado, sin título `# ADR NNNN · …` o sin estado pone el CI en rojo.

## Verificación

`tools/check-repo.js` (`npm run check:repo`, regla `adrs`) comprueba:

- el nombre del archivo;
- que el número del título coincida con el del archivo;
- que exista la línea `Estado:` con un valor válido;
- que no se repitan números;
- que cada regla de `tools/repo-rules.json` cite un ADR que existe y que ese ADR nombre a `tools/check-repo.js`.

No comprueba que el texto sea bueno: eso queda para la revisión.
