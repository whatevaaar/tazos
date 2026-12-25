# Integración de arte · Canal 99

Referencia: [GUIA-ESTETICA.md](GUIA-ESTETICA.md). Solo assets; no se cambia lógica, física, premios ni balance.

## Pisos
PNG 1024 × 1024, cenitales, repetibles. Asociar a `m.canal.ep` de canal.js; no usar los dibujos como geometría ni colisiones. Mantener el área de juego legible y las marcas de reglas existentes encima del piso.

| ep | archivo |
|---|---|
| pancho | [pancho](escenarios/pancho.png) |
| mugre | [mugre](escenarios/mugre.png) |
| chicas | [chicas](escenarios/chicas.png) |
| mandibula | [mandibula](escenarios/mandibula.png) |
| rocco | [rocco](escenarios/rocco.png) |
| profesor | [profesor](escenarios/profesor.png) |
| tito | [tito](escenarios/tito.png) |
| gallo | Pendiente: el blob recibido estaba truncado; mantener el piso actual hasta recibir PNG válido. |

## Marcas ficticias
PNG RGBA 512 × 512. Usar contain, conservar proporciones y transparencia. No modificar mecánicas.
- [lentes-rayos-x.png](marcas/lentes-rayos-x.png)
- [chicles-pegatodo.png](marcas/chicles-pegatodo.png)
- [cereales-dinamita.png](marcas/cereales-dinamita.png)
- [refresco-relampago.png](marcas/refresco-relampago.png)
- [videoclub-rebobin.png](marcas/videoclub-rebobin.png)

## Identidad Canal 99
Usar directamente [la toma A del tazo conmemorativo](conmemorativo/canal-99-A.png) como logo del canal. No duplicar ni redibujar. La toma B queda reservada al efecto lenticular.

## QA para Claude
- Comprobar carga y ausencia de costuras visibles con repetición 2×2.
- Verificar contraste de tazos y controles en móvil; Pancho y Chicas tienen marcas centrales destacadas.
- Revisar halos de recorte en marcas sobre fondo claro y oscuro.
- Mantener fallback actual para assets ausentes; ejecutar npm test y revisar el recorrido móvil tras integrar.
