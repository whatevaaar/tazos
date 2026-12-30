// El ícono de Android (lo dibuja tools/icons.js): medidas de las capas y el
// Yeti de un solo color. Medidas, de la documentación oficial (29-dic-2026):
//
//   Capas: 108×108 dp; el dibujo, dentro de los 66 dp del centro, que ninguna
//   máscara corta. Sin máscara ni sombra propias.
//   https://developer.android.com/develop/ui/views/launch/icon_design_adaptive
//   Ficha de Play: 512×512, PNG de 32 bits, hasta 1024 KB, cuadro completo:
//   Google pone las esquinas (30 %) y la sombra.
//   https://developer.android.com/distribute/google-play/resources/icon-design-specifications
export const DIR = "assets/marca/android/";
export const LAYER = 108,
  SAFE = 66,
  // Radio de lo dibujado, en dp: un pelo menos que la zona segura.
  RADIUS = 32.5,
  PLAY = { size: 512, bytes: 1048576, corner: 0.3 };
// Lado de una capa por densidad: 108 dp a 1, 1.5, 2, 3 y 4 px por dp.
export const DENSITIES = {
  ...{ mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 },
};
// Los íconos temáticos (Android 13) solo miran la transparencia y ponen su
// color. El arte por luminosidad se vuelve ruido a 48 dp, así que está
// redibujado: hombros peludos, cara despejada y la garra al frente.
//
// `circle`: el círculo del arte (en un lado de 760) que llena RADIUS; recorta
// el busto por abajo. Cada paso pinta (o borra, `cut`) un polígono; `line` es
// el grosor del trazo que lo separa de lo de atrás.
export const YETI = {
  circle: { x: 386, y: 344, r: 250 },
  steps: [
    {
      // Hombros y cabeza
      points:
        "110,600 96,520 118,500 84,470 112,440 86,408 122,392 108,356 146,348 140,312 182,310 184,276 224,284 236,248 266,262 270,222 296,232 290,192 318,198 318,160 346,170 352,134 378,146 392,110 414,130 434,98 452,124 482,104 492,134 524,124 524,156 554,156 546,188 578,192 564,222 594,242 574,262 606,282 598,304 634,310 622,334 660,348 642,372 680,394 658,414 692,446 666,462 692,502 662,518 678,600",
    },
    {
      // La cara
      cut: true,
      points:
        "360,180 402,201 446,229 490,201 538,185 550,233 534,275 545,330 531,390 485,427 427,429 379,401 363,341 374,291 351,252 344,210",
    },
    // Ojos, nariz y boca
    { points: "370,199 434,233 427,255 392,252 374,232" },
    { points: "532,206 467,238 474,256 506,254 524,236" },
    { points: "431,267 470,267 461,289 440,289" },
    {
      points:
        "390,318 422,302 450,309 480,302 515,313 519,353 506,391 469,408 432,408 400,389 386,353",
    },
    // Colmillos
    { cut: true, points: "394,304 430,290 419,348" },
    { cut: true, points: "478,290 514,302 495,350" },
    { cut: true, points: "398,398 430,418 421,362" },
    { cut: true, points: "476,418 508,400 487,364" },
    {
      // La mano, separada del cuerpo
      line: 30,
      points:
        "86,610 92,520 124,456 168,410 216,380 262,370 304,384 350,404 400,428 446,448 472,480 476,526 460,570 430,610",
    },
    // Uñas
    {
      cut: true,
      points: "146,474 186,454 210,484 218,534 208,586 174,542 150,508",
    },
    {
      cut: true,
      points: "232,424 270,412 294,448 296,504 278,556 248,504 232,464",
    },
    {
      cut: true,
      points: "316,440 350,434 372,466 372,510 348,554 326,508 312,472",
    },
    {
      cut: true,
      points: "396,464 428,462 448,490 446,526 426,562 406,526 392,492",
    },
  ],
};
