/* global document, createImageBitmap */

// Shrinks a picture in the browser before it is uploaded, so photos straight
// from a phone or camera (often 4–12 MB) stay well under the server's upload
// limit (2 MB on some hosting) and the website loads them quickly.
// Pictures already small enough, and GIFs (may be animated), are left as they are.

const MAX_SIDE = 2400
const SMALL_ENOUGH = 1.5 * 1024 * 1024

export async function shrinkImage(file) {
  if (file.type === 'image/gif' || typeof createImageBitmap !== 'function') return file

  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    return file // not readable here; the server will check it
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  if (scale === 1 && file.size <= SMALL_ENOUGH) {
    bitmap.close?.()
    return file
  }

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close?.()

  // PNGs may have see-through parts, so they become WebP (keeps them); others JPG.
  const type = file.type === 'image/png' ? 'image/webp' : 'image/jpeg'
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.86))
  if (!blob || blob.size >= file.size) return file

  const name = file.name.replace(/\.[^.]+$/, '') + (type === 'image/webp' ? '.webp' : '.jpg')
  return new File([blob], name, { type })
}
