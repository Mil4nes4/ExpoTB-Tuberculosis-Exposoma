import type { Photo } from "@/lib/photos";

// Crédito de una fotografía con licencia libre.
export function PhotoCredit({ photo }: { photo: Photo }) {
  return (
    <>
      Foto:{" "}
      <a href={photo.source} target="_blank" rel="noopener noreferrer">
        {photo.author}
      </a>{" "}
      ·{" "}
      <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">
        {photo.license}
      </a>{" "}
      · Wikimedia Commons{photo.place ? " · " + photo.place : ""}
    </>
  );
}
