/**
 * Auto adjust: one click picks brightness, contrast and saturation for a picture from its own pixels.
 * No model and no server: a percentile stretch on the brightness histogram plus a small saturation lift.
 *
 * Ported from Canvix's AutoAdjustButton (src/components/editor/ImageAI.tsx, v0.26),
 * Copyright (c) 2026 Ashiq Hussain Mir, MIT License (https://github.com/mir-ashiq/canvix).
 * Canvix writes -100..100 values for Konva's filters; they are converted here to Fabric's -1..1 filters.
 */
import type { ImageFilterSpec } from '@/types/document'

const SAMPLE_EDGE = 200

/** Fabric's Contrast value that scales contrast by `factor`, the way Konva's Contrast filter does. */
function fabricContrast(factor: number): number {
  return (259 * (factor - 1)) / (259 + 255 * factor)
}

export function autoAdjustSpecs(source: CanvasImageSource, naturalWidth: number, naturalHeight: number): ImageFilterSpec[] {
  const scale = Math.min(1, SAMPLE_EDGE / Math.max(naturalWidth, naturalHeight))
  const w = Math.max(2, Math.round(naturalWidth * scale))
  const h = Math.max(2, Math.round(naturalHeight * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas is unavailable')
  ctx.drawImage(source, 0, 0, w, h)
  const data = ctx.getImageData(0, 0, w, h).data

  const hist = new Array<number>(256).fill(0)
  let satSum = 0
  let n = 0
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) continue // see-through pixels say nothing about the picture
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    hist[Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b)]++
    const mx = Math.max(r, g, b)
    const mn = Math.min(r, g, b)
    if (mx > 0) satSum += (mx - mn) / mx
    n++
  }
  if (n === 0) return []

  // 0.5% clipped at each end, like photo editors.
  const loTarget = n * 0.005
  const hiTarget = n * 0.995
  let acc = 0
  let lo = 0
  let hi = 255
  for (let v = 0; v < 256; v++) {
    acc += hist[v]
    if (acc <= loTarget) lo = v
    if (acc <= hiTarget) hi = v
  }
  const mid = (lo + hi) / 2
  const brightness = Math.max(-100, Math.min(100, ((128 - mid) / 128) * 60))
  const span = Math.max(16, hi - lo)
  const contrast = Math.max(-100, Math.min(100, ((255 / span - 1) * 100) / 1.6))
  const avgSat = satSum / n
  // Ink and pencil art is near-grey on purpose: lifting its saturation only tints the paper, so it is left alone.
  const saturation = avgSat < 0.1 ? 0 : Math.max(0, Math.min(100, (0.32 - avgSat) * 160))

  const round = (v: number) => Math.round(v * 100) / 100
  return [
    { type: 'brightness', value: round(brightness / 100) },
    { type: 'contrast', value: round(fabricContrast(Math.pow((contrast + 100) / 100, 2))) },
    { type: 'saturation', value: round(saturation / 100) },
  ]
}
