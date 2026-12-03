// Genera public/esquirlas.json: puntos repartidos sobre la superficie de cada país (proporcionales a
// su área) a partir de public/world.geojson. Cada punto es una esquirla del globo del Explorador.
// Red de Fibonacci de 24 000 puntos sobre la esfera; un país sin puntos recibe uno dentro de su polígono mayor.
import { readFileSync, writeFileSync } from "node:fs";

const mundo = JSON.parse(readFileSync(new URL("../public/world.geojson", import.meta.url), "utf8"));
const M = 24000;
const lat = [], lon = [], asig = new Int16Array(M).fill(-1);
for (let i = 0; i < M; i++) {
  const k = i + 0.5;
  lat.push((Math.asin(1 - (2 * k) / M) * 180) / Math.PI);
  lon.push((((Math.PI * (1 + Math.sqrt(5)) * k * 180) / Math.PI) % 360) - 180);
}
function dentro(px, py, anillo) {
  let res = false;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [xi, yi] = anillo[i], [xj, yj] = anillo[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi || 1e-12) + xi) res = !res;
  }
  return res;
}
let semilla = 1;
const az = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const isos = mundo.features.map((f) => f.properties.iso3);
const xl = [], xa = [], xp = [];
mundo.features.forEach((f, fi) => {
  const g = f.geometry, polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  let n = 0, mayor = null;
  for (const pl of polys) {
    const ext = pl[0];
    const xs = ext.map((q) => q[0]), ys = ext.map((q) => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const area = (x1 - x0) * (y1 - y0);
    if (!mayor || area > mayor.area) mayor = { area, pl, x0, x1, y0, y1 };
    for (let i = 0; i < M; i++) {
      if (asig[i] >= 0 || lon[i] < x0 || lon[i] > x1 || lat[i] < y0 || lat[i] > y1) continue;
      if (!dentro(lon[i], lat[i], ext)) continue;
      if (pl.slice(1).some((h) => dentro(lon[i], lat[i], h))) continue;
      asig[i] = fi; n++;
    }
  }
  if (n === 0 && mayor) {
    semilla = fi + 1;
    let q = null;
    for (let t = 0; t < 400 && !q; t++) { const x = mayor.x0 + az() * (mayor.x1 - mayor.x0), y = mayor.y0 + az() * (mayor.y1 - mayor.y0); if (dentro(x, y, mayor.pl[0])) q = [x, y]; }
    q ??= [(mayor.x0 + mayor.x1) / 2, (mayor.y0 + mayor.y1) / 2];
    xl.push(q[0]); xa.push(q[1]); xp.push(fi);
  }
});
const r2 = (v) => Math.round(v * 100) / 100;
const sel = [...asig.keys()].filter((i) => asig[i] >= 0);
const out = { isos, lon: [...sel.map((i) => r2(lon[i])), ...xl.map(r2)], lat: [...sel.map((i) => r2(lat[i])), ...xa.map(r2)], p: [...sel.map((i) => asig[i]), ...xp] };
writeFileSync(new URL("../public/esquirlas.json", import.meta.url), JSON.stringify(out));
console.log(isos.length, "países;", out.p.length, "esquirlas");
