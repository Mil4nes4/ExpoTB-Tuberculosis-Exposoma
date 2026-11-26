import { readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";

const reference = resolve(
  process.argv[2] ?? "../../figuras/referencia_streamlit",
);
const output = resolve(process.argv[3] ?? "../../figuras/paridad_web");
const results = [];
for (const file of (await readdir(output))
  .filter((name) => name.endsWith("-web.png"))
  .sort()) {
  const name = file.slice(0, -8);
  const before = PNG.sync.read(
    await readFile(resolve(reference, name + ".png")),
  );
  const after = PNG.sync.read(await readFile(resolve(output, file)));
  const width = Math.max(before.width, after.width);
  const height = Math.max(before.height, after.height);
  const pad = (image) => {
    const canvas = new PNG({ width, height, fill: true });
    canvas.data.fill(255);
    PNG.bitblt(image, canvas, 0, 0, image.width, image.height, 0, 0);
    return canvas;
  };
  const left = pad(before);
  const right = pad(after);
  const pair = new PNG({ width: width * 2, height });
  PNG.bitblt(left, pair, 0, 0, width, height, 0, 0);
  PNG.bitblt(right, pair, 0, 0, width, height, width, 0);
  const diff = new PNG({ width, height });
  const changed = pixelmatch(left.data, right.data, diff.data, width, height, {
    threshold: 0.1,
  });
  await writeFile(
    resolve(output, name + "-lado-a-lado.png"),
    PNG.sync.write(pair),
  );
  await writeFile(
    resolve(output, name + "-diferencia.png"),
    PNG.sync.write(diff),
  );
  results.push({
    vista: name,
    altoStreamlit: before.height,
    altoWeb: after.height,
    pixelesDiferentes: changed,
    porcentaje: Number(((changed * 100) / (width * height)).toFixed(2)),
  });
}
await writeFile(
  resolve(output, "mediciones.json"),
  JSON.stringify(results, null, 2) + "\n",
);
console.table(results);
