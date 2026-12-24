// Cover photos are kept at 800px: enough for Claude to read and for every
// screen in the app, and ~150 KB instead of a phone camera's several MB.
const MAX_SIZE = 800
const QUALITY = 0.85

// Decodes a file, blob or public URL (Supabase allows cross-origin reads) off
// the main thread. The browser applies the photo's own rotation.
async function decode(source) {
  const local = source instanceof Blob
  const url = local ? URL.createObjectURL(source) : source
  try {
    const img = new Image()
    if (!local) img.crossOrigin = 'anonymous'
    img.src = url
    await img.decode()
    return img
  } finally {
    // The decoded image no longer needs its address.
    if (local) URL.revokeObjectURL(url)
  }
}

// Draws the image to fit MAX_SIZE, optionally turned 90° clockwise, as a JPEG.
async function toJpeg(img, { turn = false } = {}) {
  const scale = Math.min(1, MAX_SIZE / Math.max(img.naturalWidth, img.naturalHeight))
  const w = Math.round(img.naturalWidth * scale)
  const h = Math.round(img.naturalHeight * scale)
  const canvas = document.createElement('canvas')
  canvas.width = turn ? h : w
  canvas.height = turn ? w : h
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  if (turn) {
    ctx.translate(h, 0)
    ctx.rotate(Math.PI / 2)
  }
  ctx.drawImage(img, 0, 0, w, h)
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', QUALITY))
  if (!blob) throw new Error('This browser couldn’t save the photo.')
  return blob
}

// A photo from the camera or library, ready to identify and store.
export async function prepareCover(file) {
  return toJpeg(await decode(file))
}

// The same photo turned 90° clockwise. source: a Blob or a public URL.
export async function rotateImage(source) {
  let img
  try {
    img = await decode(source)
  } catch {
    throw new Error('Couldn’t load the photo.')
  }
  return toJpeg(img, { turn: true })
}

export function toBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}
