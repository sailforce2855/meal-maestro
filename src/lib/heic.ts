import { IMAGE_COMPRESSION_CONFIG } from "./image-compression-config";

/** For the accept attribute; the extensions help where the type is unknown. */
export const HEIC_ACCEPT = "image/heic,image/heif,.heic,.heif";

const QUALITY = 0.92;

/** Windows and some browsers leave the type of a HEIC file empty. */
export function isHeicFile(file: File): boolean {
  return (
    /^image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name)
  );
}

async function decode(file: File): Promise<ImageBitmap> {
  try {
    // Safari can read these photos itself
    return await createImageBitmap(file);
  } catch {
    // The decoder is large, so it is only downloaded when it is needed
    const { heicTo } = await import("heic-to/next");
    return heicTo({ blob: file, type: "bitmap" });
  }
}

/** Turns an iPhone photo (HEIC/HEIF) into a JPEG; other files stay as they are. */
export async function convertHeicToJpeg(file: File): Promise<File> {
  if (!isHeicFile(file)) return file;

  const bitmap = await decode(file);
  const { MAX_WIDTH, MAX_HEIGHT } = IMAGE_COMPRESSION_CONFIG;
  const scale = Math.min(MAX_WIDTH / bitmap.width, MAX_HEIGHT / bitmap.height, 1);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", QUALITY)
  );
  if (!blob) throw new Error(IMAGE_COMPRESSION_CONFIG.ERROR_MESSAGES.LOAD_FAILED);

  const name = `${file.name.replace(/\.[^.]*$/, "")}.jpg`;
  return new File([blob], name, { type: "image/jpeg" });
}
