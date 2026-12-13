/**
 * Something Looks Bad: looks over the open page for the usual reasons a comic panel looks off and offers a fix for
 * each, worked out on the device from the page itself. Re-checks after every change.
 */
import { FabricImage, type FabricObject } from 'fabric'
import { useMemo } from 'react'
import { useEditor, useEditorState } from '../context'
import type { EditorEngine } from '../engine/editor'
import { asDory } from '../engine/objects/dory'
import styles from './Coach.module.css'

type Fix = { label: string; run(): void }
interface Problem {
  key: string
  title: string
  /** The part the problem is about, by its layer name. */
  what?: string
  target?: FabricObject
  fix: Fix
}

const isText = (o: FabricObject) => o.type === 'textbox' || o.type === 'i-text' || o.type === 'text'

function check(editor: EditorEngine): Problem[] {
  const pageId = editor.state.activePageId
  const view = editor.viewOf(pageId)
  if (!view) return []
  const page = editor.pageSizeOf(pageId)
  const canvas = view.canvas
  // Panel borders from Comic Pages are page furniture, not parts to coach.
  const objs = canvas.getObjects().filter((o) => o.visible && !asDory(o).isUi && asDory(o).name !== 'Panel Border')
  const commit = (label: string) => {
    canvas.requestRenderAll()
    editor.commit(pageId, { label })
  }
  const name = (o: FabricObject) => asDory(o).name || (isText(o) ? ((o as FabricObject & { text?: string }).text ?? '').slice(0, 40) : o.type)
  // A picture that covers the page is a background: it is meant to run off the edges.
  const covers = (o: FabricObject) => {
    const r = o.getBoundingRect()
    return r.width >= page.width * 0.95 && r.height >= page.height * 0.95
  }
  const out: Problem[] = []

  if (objs.length === 0) {
    out.push({ key: 'empty', title: 'Empty Page', fix: { label: 'Add a Character', run: () => editor.patchUi({ panelId: 'characters' }) } })
    return out
  }

  const bg = editor.state.doc.pages.find((p) => p.id === pageId)?.background
  // Comic panels (empty frames or filled ones) carry their own settings.
  const panelled = objs.some((o) => asDory(o).isPlaceholder || asDory(o).slot)
  if (!panelled && !objs.some(covers) && (!bg || bg.type === 'solid')) {
    out.push({ key: 'nobg', title: 'No Background', fix: { label: 'Pick a Theme', run: () => editor.patchUi({ panelId: 'themes' }) } })
  }

  for (const o of objs) {
    const id = asDory(o).id ?? String(objs.indexOf(o))
    const r = o.getBoundingRect()
    const slack = Math.min(page.width, page.height) * 0.02

    if (!covers(o) && (r.left < -slack || r.top < -slack || r.left + r.width > page.width + slack || r.top + r.height > page.height + slack)) {
      out.push({
        key: `off-${id}`,
        title: 'Off the Page',
        what: name(o),
        target: o,
        fix: {
          label: 'Bring It In',
          run: () => {
            const f = Math.min(1, page.width / r.width, page.height / r.height)
            if (f < 1) {
              const c = o.getCenterPoint()
              o.set({ scaleX: (o.scaleX ?? 1) * f, scaleY: (o.scaleY ?? 1) * f })
              o.setPositionByOrigin(c, 'center', 'center')
              o.setCoords()
            }
            const b = o.getBoundingRect()
            const dx = b.left < 0 ? -b.left : b.left + b.width > page.width ? page.width - (b.left + b.width) : 0
            const dy = b.top < 0 ? -b.top : b.top + b.height > page.height ? page.height - (b.top + b.height) : 0
            o.set({ left: (o.left ?? 0) + dx, top: (o.top ?? 0) + dy })
            o.setCoords()
            commit('Bring It In')
          },
        },
      })
    }

    if (o instanceof FabricImage && (o.scaleX ?? 1) > 1.5) {
      out.push({
        key: `blur-${id}`,
        title: 'Blurry Picture',
        what: name(o),
        target: o,
        fix: {
          label: 'Shrink to Sharp',
          run: () => {
            const c = o.getCenterPoint()
            const f = 1 / Math.max(o.scaleX ?? 1, o.scaleY ?? 1)
            o.set({ scaleX: (o.scaleX ?? 1) * f, scaleY: (o.scaleY ?? 1) * f })
            o.setPositionByOrigin(c, 'center', 'center')
            o.setCoords()
            commit('Shrink to Sharp')
          },
        },
      })
    }

    const minText = page.height / 50
    if (isText(o)) {
      const size = ((o as FabricObject & { fontSize?: number }).fontSize ?? 0) * (o.scaleY ?? 1)
      if (size > 0 && size < minText) {
        out.push({
          key: `small-${id}`,
          title: 'Text Too Small',
          what: name(o),
          target: o,
          fix: {
            label: 'Make Bigger',
            run: () => {
              const c = o.getCenterPoint()
              const f = minText / size
              o.set({ scaleX: (o.scaleX ?? 1) * f, scaleY: (o.scaleY ?? 1) * f })
              o.setPositionByOrigin(c, 'center', 'center')
              o.setCoords()
              commit('Make Bigger')
            },
          },
        })
      }
    }

    if (!covers(o) && !asDory(o).isPlaceholder && !asDory(o).slot) {
      const off = o.getCenterPoint().x - page.width / 2
      if (Math.abs(off) > page.width * 0.004 && Math.abs(off) < page.width * 0.02) {
        out.push({
          key: `center-${id}`,
          title: 'Almost Centered',
          what: name(o),
          target: o,
          fix: {
            label: 'Center It',
            run: () => {
              o.set({ left: (o.left ?? 0) - off })
              o.setCoords()
              commit('Center It')
            },
          },
        })
      }
    }
  }
  return out
}

export function CoachPanel() {
  const editor = useEditor()
  // Any change to the design or the page in view checks again.
  const doc = useEditorState((s) => s.doc)
  const pageId = useEditorState((s) => s.activePageId)
  const problems = useMemo(() => check(editor), [editor, doc, pageId]) // eslint-disable-line react-hooks/exhaustive-deps

  const show = (o: FabricObject) => {
    const canvas = editor.viewOf(editor.state.activePageId)?.canvas
    if (!canvas) return
    canvas.setActiveObject(o)
    canvas.requestRenderAll()
  }

  if (problems.length === 0) {
    return (
      <div className={styles.panel}>
        <h3 className={styles.good}>Looks Good</h3>
      </div>
    )
  }
  return (
    <ul className={styles.panel}>
      {problems.map((p) => (
        <li key={p.key} className={styles.card}>
          <h3 className={styles.title}>{p.title}</h3>
          {p.what ? <p className={styles.what}>{p.what}</p> : null}
          <div className={styles.actions}>
            {p.target ? (
              <button type="button" className={styles.quiet} onClick={() => show(p.target!)}>
                Show Me
              </button>
            ) : null}
            <button type="button" className={styles.fix} onClick={p.fix.run}>
              {p.fix.label}
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}
