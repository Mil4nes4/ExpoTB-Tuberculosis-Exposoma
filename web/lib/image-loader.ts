// Las fotos se sirven como WebP en tres anchos (480, 960 y 1440 px) generados
// a partir de public/img/*.jpg, sin depender del optimizador de Next.js.
const widths = [480, 960, 1440];
export function photoLoader({ src, width }: { src: string; width: number }) {
  const target = widths.find((item) => item >= width) ?? widths.at(-1);
  return src.replace(/\.jpg$/, `-${target}.webp`);
}
