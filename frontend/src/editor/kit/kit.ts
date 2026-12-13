/** Yacermino's construction kit as shipped in public/kit (built by scripts/kit/buildKit.py). */
export interface KitPart {
  name: string
  w: number
  h: number
  cat: string
  tags: string[]
  joint?: [number, number]
  fits?: string
  /** Bodies: slot name -> point where a head, arm or legs join. */
  snaps?: Record<string, [number, number]>
  /** Sheet scale (Livia's sheets are drawn at different sizes). */
  scale?: number
  /** File name in public/kit when it is not `<id>.png` (background pictures keep their own format; Barbarian Lord is WebP). */
  file?: string
  /** A small preview in public/kit for the pickers (the page gets `file`). */
  thumb?: string
}
export interface KitGroup {
  name: string
  /** One of the group, for labels: "Head" for Heads. */
  kind?: string
  parts: string[]
}
export interface KitExample {
  name: string
  file: string
  thumb: string
  w: number
  h: number
}
export interface Kit {
  /** `cover` is the piece shown on the character's card; groups are body parts in order (heads, bodies, arms, legs...). */
  characters: { slug: string; name: string; cover: string; groups: KitGroup[] }[]
  themes: { slug: string; name: string; parts: string[] }[]
  /** Yacermino's own pages made with the kit. */
  examples: KitExample[]
  parts: Record<string, KitPart>
}

let loading: Promise<Kit> | null = null

export function loadKit(): Promise<Kit> {
  // no-cache: GitHub Pages lets browsers keep files 10 minutes; this asks again (cheap when unchanged) so a new kit shows at once.
  loading ??= fetch(`${import.meta.env.BASE_URL}kit/kit.json`, { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error(`kit.json ${r.status}`)
    return r.json() as Promise<Kit>
  })
  loading.catch(() => {
    loading = null
  })
  return loading
}

export const partUrl = (id: string, part?: KitPart): string => `${import.meta.env.BASE_URL}kit/${part?.file ?? `${id}.png`}`
export const thumbUrl = (id: string, part?: KitPart): string => (part?.thumb ? `${import.meta.env.BASE_URL}kit/${part.thumb}` : partUrl(id, part))

export const kitFileUrl = (file: string): string => `${import.meta.env.BASE_URL}kit/${file}`

/** The kit piece id a picture on the page was made from (its `src`), or null for any other picture or a theme. */
export function kitPieceId(src: unknown): string | null {
  if (typeof src !== 'string') return null
  const base = `${import.meta.env.BASE_URL}kit/`
  const at = src.indexOf(base)
  if (at === -1) return null
  const rest = src.slice(at + base.length)
  const m = /^([a-z0-9-]+)\.(png|webp)$/.exec(rest)
  return m ? m[1] : null
}

/** The character group (Heads, Legs...) a piece sits in. */
export function kitGroupOf(kit: Kit, id: string): KitGroup | null {
  for (const c of kit.characters) for (const g of c.groups) if (g.parts.includes(id)) return g
  return null
}
