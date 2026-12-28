import { campaignRoll } from "../../collection.js";
import { seeded } from "../../rng.js";
import { VERSION_VIDAS } from "./vidas.js";
const FINAL = 3,
  PRECIO_METAL = 3,
  CUPOS = 3;
const catalogo = [
  { nombre: "Seguro", precio: 1, seguro: true },
  { nombre: "Pacto de sangre", precio: 0, pacto: true },
  { nombre: "Mano caliente", precio: 2, racha: true },
  { nombre: "Lanzador jumbo", precio: 2, k: 1 },
  { nombre: "Lanzador metálico", precio: PRECIO_METAL, k: 2 },
  { nombre: "Sobre holográfico", precio: 1, sobre: true },
  { nombre: "Segundo tiro al fallar", precio: 2, repetir: true },
  { nombre: "Pulso firme", precio: 1, firme: true },
];
export const disponible = (r) =>
  r?.revision === VERSION_VIDAS && r.at > 0 && !r.match && !r.done;
export function ofertas(r) {
  if (!disponible(r) || r.compra === r.at) return [];
  const azar = seeded(r.seed + r.at);
  const resto = catalogo
    .filter((o) => o.k == null || o.k !== r.lanzador?.k)
    .filter((o) => !o.racha || r.at === 2)
    .filter(
      (o) => !(o.repetir || o.pacto || o.racha || o.seguro) || r.at !== FINAL,
    );
  const lista = [];
  while (lista.length < CUPOS && resto.length)
    lista.push(...resto.splice(Math.floor(azar() * resto.length), 1));
  return lista;
}
export function comprar(r, index, ids, protegido) {
  const o = ofertas(r)[index];
  if (
    !o ||
    ids.length !== o.precio ||
    new Set(ids).size !== ids.length ||
    r.pool.length <= ids.length
  )
    return false;
  const pago = r.pool.filter((d) => ids.includes(d.tid));
  if (pago.length !== ids.length) return false;
  if (o.seguro) {
    if (ids.includes(protegido) || !r.pool.some((d) => d.tid === protegido))
      return false;
    r.seguro = protegido;
  }
  if (o.racha) r.racha = true;
  if (o.pacto) {
    r.pacto = true;
    r.pool.push({
      ...campaignRoll(2, false, seeded(r.seed ^ r.next)),
      tid: r.next++,
      play: true,
      origen: "Pacto de sangre",
    });
  }
  r.pool = r.pool.filter((d) => !ids.includes(d.tid));
  if (o.k) r.lanzador = { id: pago[0].id, k: o.k };
  if (o.sobre)
    r.pool.push({
      ...campaignRoll(0, true, seeded(r.seed ^ r.next)),
      tid: r.next++,
      play: true,
      origen: "El Cambista",
    });
  if (o.repetir) r.repetir = true;
  if (o.firme) r.firme = true;
  r.compra = r.at;
  delete r.elegidos;
  return true;
}
export function apostar(r, ids) {
  if (
    !disponible(r) ||
    r.pacto ||
    !ids.length ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !r.pool.some((d) => d.tid === id))
  )
    return false;
  if (r.at === FINAL && ids.length !== Math.min(FINAL, r.pool.length))
    return false;
  r.elegidos = ids.slice();
  return true;
}
export function apuesta(r) {
  if (!disponible(r)) return r.pool;
  const jugados =
    r.elegidos?.map((id) => r.pool.find((d) => d.tid === id)) ?? r.pool;
  return r.at === FINAL ? jugados.slice(0, FINAL) : jugados;
}
export function retirarables(r) {
  if (!disponible(r) || r.pacto) return [];
  return r.pool.filter(
    (d) => d.origen && (r.at === FINAL || (!d.k && (r.at === 2 || !d.holo))),
  );
}
