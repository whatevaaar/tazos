// CRC-32 de un texto, en hexadecimal: detecta un guardado a medias o un código
// mal copiado. No es seguridad: quien quiera editar su partida, puede.
const POLY = 0xedb88320,
  BITS = 8,
  HEX = 16;
export function suma(texto) {
  let c = -1;
  for (const byte of new TextEncoder().encode(texto)) {
    c ^= byte;
    for (let i = 0; i < BITS; i++) c = (c >>> 1) ^ (c & 1 ? POLY : 0);
  }
  return ((c ^ -1) >>> 0).toString(HEX).padStart(BITS, "0");
}
