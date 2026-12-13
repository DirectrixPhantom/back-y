/**
 * Draw and Erase (Tools panel), after Canva's Draw: pen, marker and highlighter strokes become paths on the page,
 * and the eraser rubs out parts of drawings only (never pictures or text). Erasing uses @erase2d/fabric (MIT).
 */
import { EraserBrush } from '@erase2d/fabric'
import { type Canvas, type FabricObject, type Path, PencilBrush } from 'fabric'
import type { EditorEngine } from '../editor'
import { asDory, ensureId } from '../objects/dory'

export type DrawMode = 'pen' | 'marker' | 'highlighter' | 'eraser'
export interface DrawSettings {
  mode: DrawMode
  color: string
  size: number
  /** 0 to 1. */
  opacity: number
}

const LABEL: Record<DrawMode, string> = { pen: 'Draw', marker: 'Draw', highlighter: 'Highlight', eraser: 'Erase' }

function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

export class DrawApi {
  private settings: DrawSettings | null = null
  private readonly cleanups = new Map<Canvas, () => void>()
  private unsubscribe: (() => void) | null = null

  constructor(private readonly engine: EditorEngine) {}

  get active(): DrawSettings | null {
    return this.settings
  }

  /** Turns drawing on (or changes the brush) on every page. */
  start(settings: DrawSettings): void {
    this.settings = settings
    for (const view of this.engine.allViews()) this.attach(view.pageId, view.canvas)
    this.unsubscribe ??= this.engine.store.subscribe((state, prev) => {
      if (!this.settings || state.activePageId === prev.activePageId) return
      for (const view of this.engine.allViews()) if (!this.cleanups.has(view.canvas)) this.attach(view.pageId, view.canvas)
    })
  }

  stop(): void {
    this.settings = null
    this.unsubscribe?.()
    this.unsubscribe = null
    for (const [canvas, off] of this.cleanups) {
      off()
      canvas.isDrawingMode = false
      canvas.requestRenderAll()
    }
    this.cleanups.clear()
  }

  private attach(pageId: string, canvas: Canvas): void {
    const s = this.settings
    if (!s || this.engine.readOnly) return
    this.cleanups.get(canvas)?.()
    canvas.discardActiveObject()
    if (s.mode === 'eraser') {
      const eraser = new EraserBrush(canvas)
      eraser.width = s.size
      const off = eraser.on('end', async (e) => {
        e.preventDefault()
        const targets = e.detail.targets.filter((o: FabricObject) => (o as FabricObject & { erasable?: boolean }).erasable === true)
        if (targets.length === 0) return
        await eraser.commit({ path: e.detail.path, targets })
        this.engine.commit(pageId, { label: LABEL.eraser })
      })
      canvas.freeDrawingBrush = eraser
      this.cleanups.set(canvas, off)
    } else {
      const brush = new PencilBrush(canvas)
      brush.width = s.size
      brush.color = withAlpha(s.color, s.opacity)
      brush.strokeLineCap = s.mode === 'highlighter' ? 'square' : 'round'
      brush.decimate = 0.4
      canvas.freeDrawingBrush = brush
      const handler = (e: { path: Path }) => {
        const path = e.path
        path.set({ erasable: true, fill: null, strokeUniform: true })
        ensureId(path)
        asDory(path).name = LABEL[s.mode] === 'Highlight' ? 'Highlight' : 'Drawing'
        this.engine.viewOf(pageId)?.configure(path)
        this.engine.commit(pageId, { label: LABEL[s.mode] })
      }
      const off = canvas.on('path:created', handler)
      this.cleanups.set(canvas, off)
    }
    canvas.isDrawingMode = true
  }
}
