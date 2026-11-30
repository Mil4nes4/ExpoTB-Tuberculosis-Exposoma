"use client";
import Image from "next/image";
import { photos, type PhotoKey } from "@/lib/photos";
import { photoLoader } from "@/lib/image-loader";

// Foto de fondo del encabezado de una página de análisis. Es un componente de
// cliente porque el cargador de imágenes es una función.
export function HeadingPhoto({
  name,
  position = "50% 50%",
}: {
  name: PhotoKey;
  position?: string;
}) {
  const photo = photos[name];
  return (
    <Image
      className="xhead-img"
      src={"/img/" + photo.file}
      width={photo.width}
      height={photo.height}
      alt=""
      aria-hidden
      sizes="(max-width: 1344px) 100vw, 1344px"
      loader={photoLoader}
      style={{ objectPosition: position }}
    />
  );
}
