/** Yacermino's construction kit as shipped in public/kit (built by scripts/kit/buildKit.py). */
export interface KitPart {
  name: string
  w: number
  h: number
  cat: string
  tags: string[]
  joint?: [number, number]
  fits?: string
  /** File name in public/kit when it is not `<id>.png` (Yacermino's background pictures keep their own format). */
  file?: string
  /** A small preview in public/kit for the pickers (the page gets `file`). */
  thumb?: string
}
export interface KitGroup {
  name: string
  parts: string[]
}
export interface Kit {
  characters: { slug: string; name: string; groups: KitGroup[] }[]
  themes: { slug: string; name: string; parts: string[] }[]
  parts: Record<string, KitPart>
}

let loading: Promise<Kit> | null = null

export function loadKit(): Promise<Kit> {
  loading ??= fetch(`${import.meta.env.BASE_URL}kit/kit.json`).then((r) => {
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
