const DEFAULT_MAX_DIMENSION = 1600;
const DEFAULT_QUALITY = 0.82;
// Files at or below this size are uploaded as-is.
const MIN_BYTES_TO_COMPRESS = 300 * 1024;
const COMPRESSIBLE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

/**
 * Upload attachments travel through a Server Action, which runs as a
 * serverless function. Netlify caps a buffered request at 6MB and Base64
 * encoding of binary bodies adds ~30%, so keep the files of a single
 * request well below that.
 */
export const MAX_UPLOAD_REQUEST_BYTES = 4 * 1024 * 1024;

export interface CompressImageOptions {
  maxDimension?: number;
  quality?: number;
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", quality);
  });
}

function toJpegFileName(fileName: string) {
  const baseName = fileName.replace(/\.[^.]+$/, "") || "image";

  return `${baseName}.jpg`;
}

/**
 * Downscales an image in the browser and re-encodes it as JPEG before upload.
 *
 * Returns the original file if it is already small, if it is not a supported
 * image, if the browser cannot decode it, or if re-encoding would not make it
 * smaller. Call this only from client code.
 */
export async function compressImageForUpload(
  file: File,
  {
    maxDimension = DEFAULT_MAX_DIMENSION,
    quality = DEFAULT_QUALITY,
  }: CompressImageOptions = {},
): Promise<File> {
  if (
    !COMPRESSIBLE_MIME_TYPES.has(file.type) ||
    file.size <= MIN_BYTES_TO_COMPRESS ||
    typeof document === "undefined" ||
    typeof createImageBitmap !== "function"
  ) {
    return file;
  }

  let bitmap: ImageBitmap;

  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file;
  }

  try {
    const scale = Math.min(
      1,
      maxDimension / Math.max(bitmap.width, bitmap.height),
    );
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");

    if (!context) {
      return file;
    }

    // JPEG has no alpha channel; paint transparent areas (PNG/WebP) white.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);

    const blob = await canvasToBlob(canvas, quality);

    if (!blob || blob.size >= file.size) {
      return file;
    }

    return new File([blob], toJpegFileName(file.name), {
      type: "image/jpeg",
      lastModified: file.lastModified,
    });
  } finally {
    bitmap.close();
  }
}
