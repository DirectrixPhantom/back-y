import { useState } from 'react'
import { ShapesDrawer } from '../drawers/ShapesDrawer'
import kit from './Kit.module.css'
import type { PanelProps } from './registry'
import { StickerPanel } from './StickerPanel'

/** Shapes & Stickers in one rail entry: Doory's Shapes drawer and its sticker library, one at a time. */
export function ShapesStickersPanel(props: PanelProps) {
  const [tab, setTab] = useState<'shapes' | 'stickers'>('stickers')
  return (
    <div className={kit.panel}>
      <div className={kit.chips} role="group" aria-label="Shapes & Stickers">
        <button type="button" className={kit.chip} aria-pressed={tab === 'stickers'} onClick={() => setTab('stickers')}>
          Stickers
        </button>
        <button type="button" className={kit.chip} aria-pressed={tab === 'shapes'} onClick={() => setTab('shapes')}>
          Shapes
        </button>
      </div>
      {tab === 'shapes' ? <ShapesDrawer {...props} /> : <StickerPanel />}
    </div>
  )
}
