import { S2Brush, S2Draw, S2Erase, S2Select, S2TextHighlight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useEditor } from '../context'
import type { DrawMode, DrawSettings } from '../engine/api/draw'
import styles from './Tools.module.css'

const MODES: { id: DrawMode; label: string; Icon: typeof S2Draw; size: number; opacity: number }[] = [
  { id: 'pen', label: 'Pen', Icon: S2Draw, size: 4, opacity: 1 },
  { id: 'marker', label: 'Marker', Icon: S2Brush, size: 14, opacity: 1 },
  { id: 'highlighter', label: 'Highlighter', Icon: S2TextHighlight, size: 26, opacity: 0.4 },
  { id: 'eraser', label: 'Eraser', Icon: S2Erase, size: 26, opacity: 1 },
]
const COLORS = ['#000000', '#ffffff', '#8b1a1a', '#1f3f8f', '#2f6b2f', '#c99a2e']

/** Draw and Erase, after Canva's Draw panel: Select leaves drawing; the brush settings are weight and transparency. */
export function ToolsPanel() {
  const editor = useEditor()
  const [s, setS] = useState<DrawSettings | null>({ mode: 'pen', color: '#000000', size: 4, opacity: 1 })

  useEffect(() => {
    if (s) editor.draw.start(s)
    else editor.draw.stop()
  }, [editor, s])
  useEffect(() => () => editor.draw.stop(), [editor])

  const pick = (id: DrawMode) => {
    const m = MODES.find((x) => x.id === id)!
    setS((prev) => ({ mode: id, color: prev?.color ?? '#000000', size: m.size, opacity: m.opacity }))
  }

  return (
    <div className={styles.panel}>
      <div className={styles.modes} role="group" aria-label="Draw">
        <button type="button" className={styles.mode} aria-pressed={s === null} onClick={() => setS(null)}>
          <S2Select size={24} />
          <span>Select</span>
        </button>
        {MODES.map(({ id, label, Icon }) => (
          <button key={id} type="button" className={styles.mode} aria-pressed={s?.mode === id} onClick={() => pick(id)}>
            <Icon size={24} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {s && s.mode !== 'eraser' ? (
        <section className={styles.section}>
          <h3 className={styles.heading}>Color</h3>
          <div className={styles.swatches}>
            {COLORS.map((c) => (
              <button key={c} type="button" className={styles.swatch} style={{ background: c }} aria-label={c} aria-pressed={s.color === c} onClick={() => setS({ ...s, color: c })} />
            ))}
            <input type="color" className={styles.swatch} aria-label="Other Color" value={s.color} onChange={(e) => setS({ ...s, color: e.target.value })} />
          </div>
        </section>
      ) : null}

      {s ? (
        <section className={styles.section}>
          <h3 className={styles.heading}>Settings</h3>
          <label className={styles.field}>
            <span>Weight</span>
            <input type="range" min={1} max={80} value={s.size} onChange={(e) => setS({ ...s, size: Number(e.target.value) })} />
            <output>{s.size}</output>
          </label>
          {s.mode !== 'eraser' ? (
            <label className={styles.field}>
              <span>Transparency</span>
              <input type="range" min={0} max={90} value={Math.round((1 - s.opacity) * 100)} onChange={(e) => setS({ ...s, opacity: 1 - Number(e.target.value) / 100 })} />
              <output>{Math.round((1 - s.opacity) * 100)}</output>
            </label>
          ) : null}
        </section>
      ) : null}
    </div>
  )
}
