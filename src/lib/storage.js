// ./src/lib/paintStorage.js

const STORAGE_KEY = 'mini_paint_canvas_state'

/**
 * Compresses and saves canvas pixels to LocalStorage as a low-overhead JPEG
 * @param {HTMLCanvasElement} canvas 
 */
export function saveCanvasState(canvas) {
  if (!canvas) return
  try {
    // 1. Convert to jpeg instead of png
    // 2. 0.3 quality drastically cuts string length while keeping sketches readable
    const compressedData = canvas.toDataURL('image/jpeg', 0.3)
    localStorage.setItem(STORAGE_KEY, compressedData)
  } catch (error) {
    console.error('Storage full or unavailable:', error)
  }
}

/**
 * Restores saved data back onto the active canvas context
 * @param {HTMLCanvasElement} canvas 
 * @param {CanvasRenderingContext2D} ctx 
 */
export function loadCanvasState(canvas, ctx) {
  if (!canvas || !ctx) return
  
  const savedData = localStorage.getItem(STORAGE_KEY)
  if (!savedData) return

  const img = new Image()
  img.onload = () => {
    // Clear current canvas state completely first
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    
    // Scale image back onto the resolution-independent canvas surface
    const dpr = window.devicePixelRatio || 1
    ctx.drawImage(img, 0, 0, canvas.width / dpr, canvas.height / dpr)
  }
  img.src = savedData
}

/**
 * Destroys cache state key
 */
export function clearStorageState() {
  localStorage.removeItem(STORAGE_KEY)
}

