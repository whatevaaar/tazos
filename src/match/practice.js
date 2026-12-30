// En Calentar, reiniciar cambia la pregunta sin cambiar las cinco piezas.
// sabe: cuántas técnicas te han presentado ya (src/ayuda.js); lo que nadie te
// ha explicado no se pregunta. pide: la técnica de la que habla cada una.
const tasks = [
  {
    label: "Torre · Pégale al borde de la de arriba",
    maestro: "Torre · Agarra arriba y remata al centro",
    spots: undefined,
  },
  {
    pide: 2,
    label: "Fila · Agarra debajo de la chapa y barre",
    spots: [
      [0, 2.5],
      [0, 0],
      [0, -2.2],
      [-2.6, 0],
      [2.6, 0],
    ],
  },
  {
    label: "Precisión · Apunta al borde",
    spots: [
      [-3.6, 1.6],
      [0, 0],
      [3.6, 1.6],
      [-2, -1.6],
      [2, -1.6],
    ],
  },
];
export function drill(index, sabe = 0) {
  const mias = tasks.filter(({ pide = 0 }) => pide <= sabe),
    task = mias[index % mias.length];
  return {
    label: (sabe && task.maestro) || task.label,
    mods: [
      {
        id: "practice",
        world: () => ({
          spots: task.spots?.map(([x, z]) => ({ x, z, level: 0 })),
        }),
      },
    ],
  };
}
