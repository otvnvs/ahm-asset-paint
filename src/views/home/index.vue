<template>
  <div class="app-viewport">
    
    <!-- Top Configuration Header -->
    <header class="app-header">
      <div class="indicator-group">
        <h1 class="app-title">Paint</h1>
        <div 
          class="preview-dot"
          :class="{ 'eraser-active-dot': isEraser }"
          :style="{ backgroundColor: isEraser ? 'transparent' : activeColor }"
        ></div>
      </div>
      
      <div class="button-group">
        <button 
          @click="toggleEraser" 
          class="ui-button button-eraser"
          :class="{ 'active-eraser-mode': isEraser }"
        >
          {{ isEraser ? 'Eraser ON' : 'Use Eraser' }}
        </button>
        <button @click="handleClear" class="ui-button button-clear">
          Clear
        </button>
      </div>
    </header>

    <!-- Canvas Sandbox Board -->
    <main class="canvas-wrapper">
      <canvas 
        ref="canvasRef"
        @touchstart.prevent="handleTouchStart"
        @touchmove.prevent="handleTouchMove"
        @touchend.prevent="handleTouchEnd"
      ></canvas>
    </main>

    <!-- Bottom Configuration Control Deck -->
    <footer class="app-footer">
      <!-- Stroke Weight Controller -->
      <div class="slider-container">
        <span class="slider-readout">Size: {{ strokeWidth }}px</span>
        <input 
          type="range" 
          v-model.number="strokeWidth" 
          min="2" 
          max="40" 
          class="stroke-range-slider"
        />
      </div>

      <!-- Color Swatch Swiper Row -->
      <div class="palette-swiper">
        <button
          v-for="color in palette"
          :key="color"
          @click="selectColor(color)"
          class="swatch-circle"
          :style="{ backgroundColor: color }"
          :aria-label="'Choose color ' + color"
        >
          <div 
            v-if="activeColor === color && !isEraser" 
            class="swatch-selection-indicator"
          ></div>
        </button>
      </div>
    </footer>

  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { saveCanvasState, loadCanvasState, clearStorageState } from '../../lib/storage.js'

const canvasRef = ref(null)
let ctx = null

const isDrawing = ref(false)
const isEraser = ref(false)
const strokeWidth = ref(8)
const activeColor = ref('#3b82f6')

const palette = [
  '#ffffff', '#ef4444', '#f97316', '#eab308', 
  '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899'
]

let lastX = 0
let lastY = 0

const resizeAndSyncCanvas = () => {
  const canvas = canvasRef.value
  if (!canvas) return

  // Temporarily backup the old canvas content before resizing destroys it
  const backupCanvas = document.createElement('canvas')
  backupCanvas.width = canvas.width
  backupCanvas.height = canvas.height
  const backupCtx = backupCanvas.getContext('2d')
  if (backupCtx) {
    backupCtx.drawImage(canvas, 0, 0)
  }

  const dpr = window.devicePixelRatio || 1
  const parentElement = canvas.parentElement
  const width = parentElement.clientWidth
  const height = parentElement.clientHeight

  canvas.style.width = width + 'px'
  canvas.style.height = height + 'px'
  canvas.width = width * dpr
  canvas.height = height * dpr

  ctx = canvas.getContext('2d')
  ctx.scale(dpr, dpr)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // Restore the backed-up drawings onto the newly scaled canvas plane
  if (backupCanvas.width > 0 && backupCanvas.height > 0) {
    ctx.drawImage(backupCanvas, 0, 0, backupCanvas.width / dpr, backupCanvas.height / dpr)
  }
}

onMounted(async () => {
  await nextTick()
  resizeAndSyncCanvas()
  
  // Restore canvas drawing history layout configuration from storage
  loadCanvasState(canvasRef.value, ctx)

  window.addEventListener('resize', resizeAndSyncCanvas)
  window.addEventListener('orientationchange', resizeAndSyncCanvas)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeAndSyncCanvas)
  window.removeEventListener('orientationchange', resizeAndSyncCanvas)
})

const handleTouchStart = (event) => {
  isDrawing.value = true
  const touchInstance = event.touches[0]
  const boundaryRect = canvasRef.value.getBoundingClientRect()
  lastX = touchInstance.clientX - boundaryRect.left
  lastY = touchInstance.clientY - boundaryRect.top
}

const handleTouchMove = (event) => {
  if (!isDrawing.value || !ctx) return

  const touchInstance = event.touches[0]
  const boundaryRect = canvasRef.value.getBoundingClientRect()
  const currentX = touchInstance.clientX - boundaryRect.left
  const currentY = touchInstance.clientY - boundaryRect.top

  ctx.beginPath()
  ctx.moveTo(lastX, lastY)
  ctx.lineTo(currentX, currentY)

  ctx.lineWidth = strokeWidth.value
  
  if (isEraser.value) {
    ctx.globalCompositeOperation = 'destination-out'
  } else {
    ctx.globalCompositeOperation = 'source-over'
    ctx.strokeStyle = activeColor.value
  }

  ctx.stroke()
  lastX = currentX
  lastY = currentY
}

const handleTouchEnd = () => {
  isDrawing.value = false
  // Compress and stream state changes directly to the persistent storage layer
  saveCanvasState(canvasRef.value)
}

const selectColor = (color) => {
  activeColor.value = color
  isEraser.value = false
}

const toggleEraser = () => {
  isEraser.value = !isEraser.value
}

const handleClear = () => {
  if (!ctx || !canvasRef.value) return
  const canvas = canvasRef.value
  const dpr = window.devicePixelRatio || 1
  ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr)
  clearStorageState()
}
</script>

<style scoped>
/* ==========================================================================
   1. GLOBAL NATIVE FONTS & VIEWPORT SETUP
   ========================================================================== */
.app-viewport,
.app-title,
.ui-button,
.slider-readout {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.app-viewport {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #09090b;
  color: #f4f4f5;
  overflow: hidden;
  box-sizing: border-box;
}

/* Force mobile browser full dynamic screen limits */
@supports (-webkit-touch-callout: none) {
  .app-viewport {
    height: -webkit-fill-available;
  }
}

.app-viewport *,
.app-viewport *::before,
.app-viewport *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}

/* ==========================================================================
   2. HEADER & FOOTER UI DECKS
   ========================================================================== */
.app-header {
  height: 56px;
  background-color: #18181b;
  border-bottom: 1px solid #27272a;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  flex-shrink: 0;
}

.app-footer {
  background-color: #18181b;
  border-top: 1px solid #27272a;
  padding: 16px 16px calc(16px + env(safe-area-inset-bottom, 0px)) 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  flex-shrink: 0;
}

.canvas-wrapper {
  flex: 1;
  position: relative;
  background-color: #0c0c0e;
  width: 100%;
}

canvas {
  display: block;
  touch-action: none;
  -webkit-touch-callout: none;
}

/* ==========================================================================
   3. INTERNAL INTERFACE COMPONENTS
   ========================================================================== */
.indicator-group,
.button-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.app-title {
  font-size: 14px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: #a1a1aa;
}

.preview-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 1px solid #3f3f46;
}

.preview-dot.eraser-active-dot {
  border-style: dashed;
  background-color: #27272a;
}

/* UI Action Buttons */
.ui-button {
  padding: 8px 14px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  border: 1px solid transparent;
  background-color: #27272a;
  color: #e4e4e7;
  cursor: pointer;
}

.ui-button:active {
  background-color: #3f3f46;
}

.button-eraser.active-eraser-mode {
  background-color: rgba(239, 68, 68, 0.15);
  color: #f87171;
  border-color: rgba(239, 68, 68, 0.3);
}

.button-clear:active {
  color: #f87171;
}

/* Brush Sizing Input Slider Row */
.slider-container {
  display: flex;
  align-items: center;
  gap: 16px;
}

.slider-readout {
  font-size: 12px;
  font-weight: 600;
  color: #a1a1aa;
  width: 70px;
}

.stroke-range-slider {
  flex: 1;
  height: 6px;
  border-radius: 3px;
  background-color: #27272a;
  outline: none;
  -webkit-appearance: none;
}

.stroke-range-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background-color: #3b82f6;
  cursor: pointer;
  border: none;
}

/* Horizontal Color Picker Array */
.palette-swiper {
  display: flex;
  gap: 14px;
  overflow-x: auto;
  padding: 4px 2px;
  scrollbar-width: none;
  -ms-overflow-style: none;
  -webkit-overflow-scrolling: touch;
}

.palette-swiper::-webkit-scrollbar {
  display: none;
}

.swatch-circle {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border: none;
  flex-shrink: 0;
  position: relative;
  cursor: pointer;
}

.swatch-circle:active {
  transform: scale(0.92);
}

.swatch-selection-indicator {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  border-radius: 50%;
  border: 2px solid #ffffff;
  mix-blend-mode: difference;
}
</style>

