import { S2ImageAdd } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useEditor } from '../context'
import { COMIC_PAGES } from '../kit/comicPages'
import { type Kit, loadKit, partUrl, thumbUrl } from '../kit/kit'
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
          <button key={id} type="button" className={styles.cell} title={part.name} aria-label={part.name} onClick={() => void editor.insert.kitPart({ url: partUrl(id, part), name: part.name, background, rig: { fits: part.fits, joint: part.joint, snaps: part.snaps, scale: part.scale } })}>
            <img src={thumbUrl(id, part)} alt="" loading="lazy" draggable={false} />
          </button>
        )
      })}
    </div>
  )
}

function Chips({ items, active, onPick, label }: { items: { id: string; name: string }[]; active: string; onPick: (id: string) => void; label: string }) {
  return (
    <div className={styles.chips} role="group" aria-label={label}>
      {items.map((c) => (
        <button key={c.id} type="button" className={styles.chip} aria-pressed={active === c.id} onClick={() => onPick(c.id)}>
          {c.name}
        </button>
      ))}
    </div>
  )
}

function State({ failed }: { failed: boolean }) {
  return <div className={styles.state} role={failed ? 'alert' : undefined} aria-busy={!failed}>{failed ? 'The kit could not be loaded.' : null}</div>
}

export function CharactersPanel() {
  const { kit, failed } = useKit()
  const [who, setWho] = useState('')
  if (!kit) return <State failed={failed} />
  const character = kit.characters.find((c) => c.slug === who) ?? kit.characters[0]
  return (
    <div className={styles.panel}>
      <Chips label="Characters" items={kit.characters.map((c) => ({ id: c.slug, name: c.name }))} active={character.slug} onPick={setWho} />
      {character.groups.map((g) => (
        <section key={g.name} className={styles.section}>
          <h3 className={styles.heading}>{g.name}</h3>
          <PartGrid kit={kit} ids={g.parts} />
        </section>
      ))}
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

export function AllPartsPanel() {
  const { kit, failed } = useKit()
  const [query, setQuery] = useState('')
  const [cat, setCat] = useState('all')
  const cats = useMemo(() => (kit ? [...new Set(Object.values(kit.parts).filter((p) => p.cat !== 'Backgrounds').map((p) => p.cat))] : []), [kit])
  if (!kit) return <State failed={failed} />
  const q = query.trim().toLowerCase()
  const ids = Object.keys(kit.parts).filter((id) => {
    const p = kit.parts[id]
    if (p.cat === 'Backgrounds' || (cat !== 'all' && p.cat !== cat)) return false
    return !q || p.name.toLowerCase().includes(q) || p.tags.some((tag) => tag.includes(q))
  })
  return (
    <div className={styles.panel}>
      <LibrarySearch value={query} onChange={setQuery} placeholder="Search Parts" clearLabel="Clear" testId="kit-search" />
      <Chips label="Part Types" items={[{ id: 'all', name: 'All' }, ...cats.map((c) => ({ id: c, name: c }))]} active={cat} onPick={setCat} />
      <PartGrid kit={kit} ids={ids} />
    </div>
  )
}
