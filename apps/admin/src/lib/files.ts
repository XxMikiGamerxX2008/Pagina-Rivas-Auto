/** Convierte un archivo de imagen a data URL (demo local, sin Storage). */
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("No se pudo leer el archivo."));
    reader.readAsDataURL(file);
  });
}

export interface WebPOptions {
  /** Ancho máximo; las fotos más grandes se reducen manteniendo proporción. */
  maxWidth?: number;
  /** Calidad de compresión WebP (0-1). */
  quality?: number;
}

async function loadImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("No se pudo leer la imagen."));
      image.src = url;
    });
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Convierte una imagen a WebP en el navegador antes de subirla. Reduce el peso
 * (máx. 1600 px de ancho y calidad 0.82) para no llenar el bucket ni la página.
 * Los WebP también pasan por aquí: se redimensionan y recomprimen si superan
 * el ancho. Si el navegador no puede convertirla, devuelve el archivo original.
 */
export async function toWebP(
  file: File,
  { maxWidth = 1600, quality = 0.82 }: WebPOptions = {},
): Promise<File> {
  if (typeof document === "undefined") return file;

  let source: ImageBitmap | HTMLImageElement;
  try {
    source =
      typeof createImageBitmap === "function" ? await createImageBitmap(file) : await loadImage(file);
  } catch {
    return file;
  }

  const width = source.width;
  const height = source.height;
  if (!width || !height) return file;

  const scale = Math.min(1, maxWidth / width);
  const targetWidth = Math.max(1, Math.round(width * scale));
  const targetHeight = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const context = canvas.getContext("2d");
  if (!context) {
    if (source instanceof ImageBitmap) source.close();
    return file;
  }

  context.drawImage(source, 0, 0, targetWidth, targetHeight);
  if (source instanceof ImageBitmap) source.close();

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/webp", quality);
  });
  if (!blob) return file;

  const name = file.name.replace(/\.[^.]+$/, "") + ".webp";
  return new File([blob], name, { type: "image/webp", lastModified: Date.now() });
}
