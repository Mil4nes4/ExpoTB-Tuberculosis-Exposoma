import { readFile, writeFile } from "node:fs/promises";
const source = JSON.parse(await readFile(process.argv[2], "utf8"));
const regions = {
  Africa: "África",
  Asia: "Asia",
  Europe: "Europa",
  Oceania: "Oceanía",
  "North America": "América",
  "South America": "América",
};
const trim = (value) =>
  Array.isArray(value) ? value.map(trim) : Number(value.toFixed(3));
const features = [];
const metadata = {};
for (const { properties, geometry } of source.features) {
  const iso3 = [
    properties.ISO_A3_EH,
    properties.ISO_A3,
    properties.ADM0_A3,
  ].find((code) => /^[A-Z]{3}$/.test(code));
  if (!iso3 || iso3 === "ATA") continue;
  const name = properties.NAME_ES ?? properties.ADMIN;
  metadata[iso3] = { name, region: regions[properties.CONTINENT] ?? "" };
  features.push({
    type: "Feature",
    properties: { iso3, name },
    geometry: { type: geometry.type, coordinates: trim(geometry.coordinates) },
  });
}
await writeFile(
  new URL("../public/world.geojson", import.meta.url),
  JSON.stringify({ type: "FeatureCollection", features }),
);
await writeFile(
  new URL("../public/world-countries.json", import.meta.url),
  JSON.stringify(metadata),
);
