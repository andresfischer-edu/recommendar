/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Compresses and rescales an uploaded image File using client-side Canvas.
 * Produces an optimized JPEG data URL suitable for profile avatars and localStorage persistence.
 */
export async function compressAvatarImage(
  file: File,
  size = 360,
  quality = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      return reject(new Error('El archivo seleccionado no es una imagen válida.'));
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Error al leer el archivo.'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        return reject(new Error('Formato de imagen inválido.'));
      }

      const img = new Image();
      img.onerror = () => reject(new Error('No se pudo decodificar la imagen.'));
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            return reject(new Error('No se pudo inicializar el contexto de imagen.'));
          }

          // Center crop calculation for square avatar
          const { width, height } = img;
          const minDim = Math.min(width, height);
          const sx = (width - minDim) / 2;
          const sy = (height - minDim) / 2;

          // Fill background white in case of transparent PNG
          ctx.fillStyle = '#131726';
          ctx.fillRect(0, 0, size, size);

          // Draw cropped & scaled image
          ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

          const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(compressedDataUrl);
        } catch (err) {
          reject(err);
        }
      };

      img.src = reader.result;
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Compresses and rescales an image File to both a binary JPEG Blob (for Storage upload)
 * and a fallback data URL (for local preview / offline mode).
 */
export async function compressAvatarToBlob(
  file: File,
  size = 360,
  quality = 0.85
): Promise<{ blob: Blob; dataUrl: string }> {
  const dataUrl = await compressAvatarImage(file, size, quality);
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return { blob, dataUrl };
}
