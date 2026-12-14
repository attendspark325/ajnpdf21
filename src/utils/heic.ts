/**
 * iPhone photos (HEIC/HEIF) -> JPEG, entirely in the browser.
 * Safari can decode HEIC natively; other browsers use a WebAssembly decoder
 * that is downloaded only when a HEIC file is actually opened.
 */
export const HEIC_ACCEPT = 'image/heic,image/heif,.heic,.heif';

export function looksLikeHeic(file: File): boolean {
  const name = file.name.toLowerCase();
  return /image\/hei[cf]/.test(file.type) || name.endsWith('.heic') || name.endsWith('.heif');
}

async function nativeDecode(file: File): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
    bitmap.close();
    const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
    canvas.width = 0;
    canvas.height = 0;
    return blob;
  } catch {
    return null;
  }
}

export async function convertHeicToJpeg(file: File): Promise<File> {
  let blob = await nativeDecode(file);
  if (!blob) {
    const { default: heic2any } = await import('heic2any');
    const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.92 });
    blob = Array.isArray(converted) ? converted[0] : converted;
  }
  const name = file.name.replace(/\.(heic|heif)$/i, '') + '.jpg';
  return new File([blob], name, { type: 'image/jpeg', lastModified: file.lastModified });
}
