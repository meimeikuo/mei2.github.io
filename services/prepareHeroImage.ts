const MAX_EDGE = 2400;
const COMPRESS_ABOVE_BYTES = 2 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export async function prepareHeroImage(file: File): Promise<Blob> {
  if (file.type === 'image/gif') {
    if (file.size > MAX_UPLOAD_BYTES) throw new Error('GIF exceeds upload size limit');
    return file;
  }

  const bitmap = await createImageBitmap(file);
  try {
    const longestEdge = Math.max(bitmap.width, bitmap.height);
    if (longestEdge <= MAX_EDGE && file.size <= COMPRESS_ABOVE_BYTES) return file;

    const scale = Math.min(1, MAX_EDGE / longestEdge);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas rendering is unavailable');
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const compressed = await new Promise<Blob | null>(resolve => {
      canvas.toBlob(resolve, 'image/webp', 0.85);
    });
    if (compressed && compressed.size <= MAX_UPLOAD_BYTES && compressed.size < file.size) {
      return compressed;
    }
    if (file.size <= MAX_UPLOAD_BYTES) return file;
    throw new Error('Image exceeds upload size limit after compression');
  } finally {
    bitmap.close();
  }
}
