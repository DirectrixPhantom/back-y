import { ChevronLeft, S2ImageAdd, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useEditor } from '../context'
import { COMIC_PAGES } from '../kit/comicPages'
import { type Kit, type KitExample, kitFileUrl, kitGroupOf, kitPieceId, loadKit, partUrl, thumbUrl } from '../kit/kit'
import { PopoverTool } from '../toolbar/parts'
import { removeFigure, useFigures } from '../kit/figures'
import ed from '../chrome/ed.module.css'
import { LibrarySearch } from './library'
import styles from './Kit.module.css'

function useKit(): { kit: Kit | null; failed: boolean } {
  const [kit, setKit] = useState<Kit | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    loadKit().then(
      (k) => live && setKit(k),
      () => live && setFailed(true),
    )
    return () => {
      live = false
    }
  }, [])
  return { kit, failed }
}

function PartGrid({ kit, ids, background }: { kit: Kit; ids: string[]; background?: boolean }) {
  const editor = useEditor()
  return (
    <div className={background ? styles.wide : styles.grid}>
      {ids.map((id) => {
        const part = kit.parts[id]
        return (
          <button key={id} type="button" className={styles.cell} title={part.name} aria-label={part.name} onClick={() => void editor.insert.kitPart({ url: partUrl(id, part), name: part.name, background, scale: part.scale })}>
            <img src={thumbUrl(id, part)} alt="" loading="lazy" draggable={false} />
          </button>
        )
      })}
    </div>
  )
}

function State({ failed }: { failed: boolean }) {
  return <div className={styles.state} role={failed ? 'alert' : undefined} aria-busy={!failed}>{failed ? 'The kit could not be loaded.' : null}</div>
}

/** A character's pieces in body-part order (heads, bodies, arms, legs...), the groups set apart by space alone. */
function Pieces({ kit, groups }: { kit: Kit; groups: { name: string; parts: string[] }[] }) {
  return (
    <div className={styles.groups}>
      {groups.map((g) =>
        g.parts.length ? (
          <section key={g.name} aria-label={g.name}>
            <PartGrid kit={kit} ids={g.parts} />
          </section>
        ) : null,
      )}
    </div>
  )
}

/** One of Yacermino's example pages, large, over everything (fixed, so nothing behind it moves). */
function ExampleView({ example, onClose }: { example: KitExample; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return createPortal(
    <div className={styles.viewer} role="dialog" aria-modal="true" aria-label={example.name} onClick={onClose}>
      <img src={kitFileUrl(example.file)} alt={example.name} width={example.w} height={example.h} onClick={(e) => e.stopPropagation()} />
      <button type="button" className={styles.viewerClose} aria-label="Close" onClick={onClose} autoFocus>
        <X size={20} aria-hidden="true" />
      </button>
    </div>,
    document.body,
  )
}

/** Figures the user saved with Save as figure: a click drops one on the page; the corner button lets one go. */
function MyFigures() {
  const editor = useEditor()
  const figures = useFigures()
  if (!figures.length) return null
  return (
    <section className={styles.section}>
      <h3 className={styles.heading}>My Figures</h3>
      <div className={styles.grid}>
        {figures.map((f) => (
          <div key={f.id} className={styles.figure}>
            <button type="button" className={styles.cell} aria-label={f.name} title={f.name} onClick={() => void editor.clipboard.placeFigure(f.payload)}>
              <img src={f.thumb} alt="" draggable={false} />
            </button>
            <button type="button" className={styles.figureRemove} aria-label={`Remove ${f.name}`} title={`Remove ${f.name}`} onClick={() => removeFigure(f.id)}>
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}

export function CharactersPanel() {
  const { kit, failed } = useKit()
  const [who, setWho] = useState<string | null>(null)
  const [example, setExample] = useState<KitExample | null>(null)
  if (!kit) return <State failed={failed} />
  const character = kit.characters.find((c) => c.slug === who)
  if (character) {
    return (
      <div className={styles.panel}>
        <button type="button" className={styles.back} onClick={() => setWho(null)}>
          <ChevronLeft size={20} aria-hidden="true" />
          {character.name}
        </button>
        <Pieces kit={kit} groups={character.groups} />
      </div>
    )
  }
  return (
    <div className={styles.panel}>
      <div className={styles.cards}>
        {kit.characters.map((c) => (
          <button key={c.slug} type="button" className={styles.card} onClick={() => setWho(c.slug)}>
            <span className={styles.cardArt}>
              <img src={thumbUrl(c.cover, kit.parts[c.cover])} alt="" draggable={false} />
            </span>
            <span className={styles.cardName}>{c.name}</span>
          </button>
        ))}
      </div>
      <MyFigures />
      {kit.examples.length ? (
        <section className={styles.section}>
          <h3 className={styles.heading}>Yacermino's Examples</h3>
          <div className={styles.wide}>
            {kit.examples.map((e) => (
              <button key={e.file} type="button" className={styles.cell} title={e.name} aria-label={e.name} onClick={() => setExample(e)}>
                <img src={kitFileUrl(e.thumb)} alt="" loading="lazy" draggable={false} />
              </button>
            ))}
          </div>
        </section>
      ) : null}
      {example ? <ExampleView example={example} onClose={() => setExample(null)} /> : null}
    </div>
  )
}

export function ThemesPanel() {
  const editor = useEditor()
  const { kit, failed } = useKit()
  if (!kit) return <State failed={failed} />
  return (
    <div className={styles.panel}>
      <button type="button" className={styles.add} onClick={() => void editor.insert.pickAndAddBackground()}>
        <S2ImageAdd size={20} aria-hidden="true" />
        Add Your Own
      </button>
      <section className={styles.section}>
        <h3 className={styles.heading}>Comic Pages</h3>
        <div className={styles.pages}>
          {COMIC_PAGES.map((page) => (
            <button key={page.id} type="button" className={styles.pageCell} title={page.name} onClick={() => void editor.insert.comicLayout(page.panels)}>
              <svg viewBox="0 0 100 141.42" aria-hidden="true">
                {page.panels.map(([x, y, w, h], i) => (
                  <rect key={i} x={x * 100} y={y * 141.42} width={w * 100} height={h * 141.42} />
                ))}
              </svg>
              <span>{page.name}</span>
            </button>
          ))}
        </div>
      </section>
      {kit.themes.map((theme) => (
        <section key={theme.slug} className={styles.section}>
          <h3 className={styles.heading}>{theme.name}</h3>
          <PartGrid kit={kit} ids={theme.parts} background />
        </section>
      ))}
    </div>
  )
}

/** Every piece, in each character's body-part order; search by name. */
export function AllPartsPanel() {
  const { kit, failed } = useKit()
  const [query, setQuery] = useState('')
  if (!kit) return <State failed={failed} />
  const q = query.trim().toLowerCase()
  const groups = kit.characters.flatMap((c) =>
    c.groups.map((g) => ({
      name: `${c.name} ${g.name}`,
      parts: g.parts.filter((id) => !q || kit.parts[id].name.toLowerCase().includes(q) || g.name.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)),
    })),
  )
  return (
    <div className={styles.panel}>
      <LibrarySearch value={query} onChange={setQuery} placeholder="Search Parts" clearLabel="Clear" testId="kit-search" />
      <Pieces kit={kit} groups={groups} />
    </div>
  )
}

/** Toolbar button for a selected kit piece: "Swap Head" opens that piece's group to pick another in its place. */
export function KitSwapTool({ src }: { src: unknown }) {
  const editor = useEditor()
  const { kit } = useKit()
  const id = kitPieceId(src)
  const group = kit && id ? kitGroupOf(kit, id) : null
  if (!kit || !id || !group || !group.kind) return null
  const label = `Swap ${group.kind}`
  return (
    <PopoverTool label={label} trigger={<span className={ed.textButton}>{label}</span>} width={336} testId="ed-kit-swap">
      {(close) => (
        <div className={`${styles.grid} ${styles.swapGrid}`}>
          {group.parts.map((pid) => {
            const part = kit.parts[pid]
            return (
              <button
                key={pid}
                type="button"
                className={styles.cell}
                aria-label={part.name}
                aria-current={pid === id || undefined}
                onClick={() => {
                  close()
                  void editor.insert.swapKitPart({ url: partUrl(pid, part), name: part.name, scale: part.scale })
                }}
              >
                <img src={thumbUrl(pid, part)} alt="" loading="lazy" draggable={false} />
              </button>
            )
          })}
        </div>
      )}
    </PopoverTool>
  )
}
