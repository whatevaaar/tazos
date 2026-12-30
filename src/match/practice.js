// En Calentar, reiniciar cambia la pregunta sin cambiar las cinco piezas.
const tasks = [
  { label: "Torre · Agarra arriba y remata al centro", spots: undefined },
  {
    label: "Fila · Agarra abajo y barre de frente",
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
      [0, 0],
      [-2.5, 1.5],
      [2.5, 1.5],
      [-2.5, -1.5],
      [2.5, -1.5],
    ],
  },
];
export function drill(index) {
  const task = tasks[index % tasks.length];
  return {
    label: task.label,
    mods: [
      {
        world: () => ({
          spots: task.spots?.map(([x, z]) => ({ x, z, level: 0 })),
        }),
      },
    ],
  };
}
