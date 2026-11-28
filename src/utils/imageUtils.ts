export async function encodePickedImageFileToDataUri(file: File): Promise<string | null> {
  if (!file.type.startsWith('image/')) return null;
  try {
    const objectUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to load image'));
      image.src = objectUrl;
    });
    URL.revokeObjectURL(objectUrl);

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const edgeLimits = [512, 360];
    const qualitySteps = [0.78, 0.62, 0.46, 0.32];

    for (const edgeLimit of edgeLimits) {
      const longest = Math.max(img.width, img.height);
      const scale = longest > edgeLimit && longest > 0 ? edgeLimit / longest : 1;
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      for (const quality of qualitySteps) {
        const dataUri = canvas.toDataURL('image/jpeg', quality);
        if (dataUri.length <= 320_000) {
          return dataUri;
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}
