import type { AppConfig, BackgroundRemovalModel, ElementItem, ElementPack, ElementQuery, Page } from '@/types/api'
import { DEFAULT_CONFIG } from '@/lib/api/config'

/** Built for a static host (GitHub Pages): no server, every design lives in this browser. */
export const STATIC_SITE = import.meta.env.VITE_STATIC === '1'

/** U²-Net small (Apache-2.0), served from this site: background removal runs in the visitor's browser. */
const U2NETP = {
  id: 'u2netp',
  name: 'U²-Net (small)',
  url: `${import.meta.env.BASE_URL}models/u2netp.onnx`,
  bytes: 4574861,
  sha256: '309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8',
  input: { name: 'input.1', size: 320, mean: [0.485, 0.456, 0.406], std: [0.229, 0.224, 0.225], rescale: 'max' },
  output: '1959',
}

export const STATIC_CONFIG: AppConfig = {
  ...DEFAULT_CONFIG,
  features: { ...DEFAULT_CONFIG.features, signup: false, guest_access: true, background_removal: true },
  assets: { background_removal_model: U2NETP as BackgroundRemovalModel },
}

let stickers: Promise<{ packs: ElementPack[]; items: ElementItem[] }> | null = null
function loadStickers() {
  stickers ??= fetch(`${import.meta.env.BASE_URL}stickers/stickers.json`).then((r) => r.json()).then((d: { packs: ElementPack[]; items: ElementItem[] }) => ({
    packs: d.packs,
    items: d.items.map((i) => ({ ...i, svg_url: `${import.meta.env.BASE_URL}${i.svg_url}` })),
  }))
  return stickers
}

/** Shapes & Stickers on the static site: Doory's own CC0 sets in public/stickers (scripts/stickers/buildStickers.py). */
export const STATIC_ELEMENTS = {
  packs: async (): Promise<ElementPack[]> => (await loadStickers()).packs,
  list: async (query: ElementQuery): Promise<Page<ElementItem>> => {
    const q = query.q?.trim().toLowerCase()
    const all = (await loadStickers()).items.filter(
      (i) => (!query.pack || i.pack.slug === query.pack) && (!query.kind || i.kind === query.kind) && (!q || i.name.toLowerCase().includes(q) || i.tags.some((tag) => tag.includes(q))),
    )
    const size = query.page_size ?? 36
    const page = query.page ?? 1
    return { count: all.length, next: page * size < all.length ? String(page + 1) : null, previous: page > 1 ? String(page - 1) : null, results: all.slice((page - 1) * size, page * size) }
  },
}
