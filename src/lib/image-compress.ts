/** Browser-only helpers that shrink photos before they are uploaded. */

export interface CompressedImage {
  blob: Blob;
  base64: string;
  extension: "webp" | "jpg";
  width: number;
  height: number;
}

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This file couldn't be read as an image."));
    };
    img.src = url;
  });
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result);
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.onerror = () => reject(new Error("Couldn't prepare the photo for upload."));
    reader.readAsDataURL(blob);
  });
}

/** Resizes to at most `maxWidth` px wide and re-encodes as WebP (JPEG fallback) at the given quality. */
export async function compressImage(file: File, maxWidth = 1200, quality = 0.8): Promise<CompressedImage> {
  if (!file.type.startsWith("image/")) throw new Error(`${file.name} is not an image.`);
  const img = await loadImage(file);
  const scale = Math.min(1, maxWidth / img.naturalWidth);
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser can't process images.");
  ctx.drawImage(img, 0, 0, width, height);

  let blob = await toBlob(canvas, "image/webp", quality);
  let extension: "webp" | "jpg" = "webp";
  if (!blob || blob.type !== "image/webp") {
    blob = await toBlob(canvas, "image/jpeg", quality);
    extension = "jpg";
  }
  if (!blob) throw new Error("Couldn't compress this photo.");
  return { blob, base64: await blobToBase64(blob), extension, width, height };
}
