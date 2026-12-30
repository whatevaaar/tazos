// Las miniaturas del Club (la forma, en src/ui/minis.js): la regla de cada
// examinador. Papeles: `mia` y `otra`, de tu pila (ámbar); `suya`, de la
// roja. Los colores y el retrato, en ficha-css.js.
export const minis = {
  // Se lleva la dorada a su pila; de un golpe la traes de vuelta.
  coleccionista: {
    clave: 0.42,
    piezas: [
      { ...{ chapa: "mia", r: 19, clase: "ambar" }, pasos: [[0, 54, 82]] },
      { ...{ chapa: "suya", r: 19, clase: "roja" }, pasos: [[0, 146, 82]] },
      {
        ...{ chapa: "otra", r: 19, clase: "oro" },
        pasos: [
          [0, 54, 73],
          [0.14, 54, 73],
          [0.28, 100, 26, { s: 1.15 }],
          [0.4, 146, 73],
          [0.64, 146, 73],
          [0.76, 100, 26, { s: 1.15 }],
          [0.88, 54, 73],
        ],
      },
      {
        ...{ caja: "examina", w: 40, h: 50 },
        pasos: [
          [0, 146, -40],
          [0.04, 146, -40],
          [0.14, 80, 38, { rz: -8 }],
          [0.18, 80, 38, { rz: -8 }],
          [0.38, 172, 34, { rz: 5 }],
          [0.6, 172, 34, { rz: 5 }],
          [0.72, 172, -40, { rz: 5 }],
        ],
      },
    ],
  },
  // La moneda cobra; arriesgar suma una holográfica.
  fortuna: {
    clave: 0.6,
    piezas: [
      {
        ...{ dibujo: "moneda", r: 22 },
        pasos: [
          [0, 50, 50],
          [0.1, 50, 50, { s: 1.15 }],
          [0.2, 50, 50],
        ],
      },
      { ...{ texto: "COBRA", clase: "nota" }, pasos: [[0, 50, 96]] },
      { ...{ texto: "ARRIESGA", clase: "nota" }, pasos: [[0, 148, 96]] },
      { ...{ chapa: "suya", r: 19, clase: "ambar" }, pasos: [[0, 148, 58]] },
      {
        ...{ chapa: "otra", r: 19, clase: "holo" },
        pasos: [
          [0, 148, -30],
          [0.3, 148, -30],
          [0.45, 148, 49],
          [0.5, 148, 46],
          [0.55, 148, 49],
        ],
      },
    ],
  },
  // Uno, dos, tres golpes en el mismo lugar y se abre el hueco.
  quebranto: {
    clave: 0.61,
    piezas: [
      {
        ...{ caja: "hueco", w: 74, h: 58 },
        pasos: [
          [0, 110, 62, { s: 0.1, o: 0 }],
          [0.54, 110, 62, { s: 0.1, o: 0 }],
          [0.58, 110, 62],
        ],
      },
      {
        ...{ dibujo: "grietas", r: 16 },
        pasos: [
          [0, 110, 62, { o: 0 }],
          [0.14, 110, 62, { o: 0 }],
          [0.16, 110, 62],
          [0.56, 110, 62],
          [0.58, 110, 62, { o: 0 }],
        ],
      },
      {
        ...{ dibujo: "grietas", r: 28 },
        pasos: [
          [0, 110, 62, { rz: 50, o: 0 }],
          [0.32, 110, 62, { rz: 50, o: 0 }],
          [0.34, 110, 62, { rz: 50 }],
          [0.56, 110, 62, { rz: 50 }],
          [0.58, 110, 62, { rz: 50, o: 0 }],
        ],
      },
      {
        ...{ chapa: "suya", r: 18, clase: "roja" },
        pasos: [
          [0, 120, 56],
          [0.56, 120, 56],
          [0.68, 110, 66, { s: 0.35, rz: 90 }],
          [0.74, 110, 66, { s: 0, rz: 120 }],
        ],
      },
      {
        ...{ texto: "1", clase: "cuenta" },
        pasos: [
          [0, 44, 55, { o: 0 }],
          [0.14, 44, 55, { o: 0 }],
          [0.17, 44, 55, { s: 1.4 }],
          [0.22, 44, 55],
          [0.31, 44, 55],
          [0.32, 44, 55, { o: 0 }],
        ],
      },
      {
        ...{ texto: "2", clase: "cuenta" },
        pasos: [
          [0, 44, 55, { o: 0 }],
          [0.32, 44, 55, { o: 0 }],
          [0.35, 44, 55, { s: 1.4 }],
          [0.4, 44, 55],
          [0.49, 44, 55],
          [0.5, 44, 55, { o: 0 }],
        ],
      },
      {
        ...{ texto: "3", clase: "cuenta" },
        pasos: [
          [0, 44, 55, { o: 0 }],
          [0.5, 44, 55, { o: 0 }],
          [0.53, 44, 55, { s: 1.5 }],
          [0.6, 44, 55],
        ],
      },
    ],
  },
  // De un empujón, la roja se va por la orilla.
  cero: {
    clave: 0.5,
    piezas: [
      { ...{ caja: "disco", w: 130, h: 92 }, pasos: [[0, 86, 55]] },
      {
        ...{ chapa: "suya", r: 17, clase: "roja" },
        pasos: [
          [0, 116, 52],
          [0.34, 116, 52],
          [0.52, 164, 46],
          [0.64, 182, 62, { s: 0.3, rz: 60 }],
          [0.68, 184, 66, { s: 0 }],
        ],
      },
      {
        ...{ chapa: "mia", r: 17, clase: "ambar" },
        pasos: [
          [0, 50, 68],
          [0.14, 50, 68],
          [0.34, 88, 58],
          [0.44, 100, 55],
        ],
      },
    ],
  },
};
