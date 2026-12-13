/** Figures the user built and saved to reuse (My Figures in Characters), kept in this browser. */
import { useSyncExternalStore } from 'react'
import type { ClipboardPayload } from '../engine/clipboardFormat'

export interface SavedFigure {
  id: string
  name: string
  /** A PNG data URL of the figure. */
  thumb: string
  payload: ClipboardPayload
}

const KEY = 'backy.figures'
const listeners = new Set<() => void>()
let cache: SavedFigure[] | null = null

function read(): SavedFigure[] {
  if (cache) return cache
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? '[]') as SavedFigure[]
  } catch {
    cache = []
  }
  return cache
}

function write(next: SavedFigure[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    return false
  }
  cache = next
  for (const l of listeners) l()
  return true
}

export function saveFigure(fig: Omit<SavedFigure, 'id' | 'name'>): boolean {
  const list = read()
  const n = list.reduce((m, f) => Math.max(m, Number(/^Figure (\d+)$/.exec(f.name)?.[1] ?? 0)), 0) + 1
  return write([...list, { ...fig, id: crypto.randomUUID(), name: `Figure ${n}` }])
}

export function removeFigure(id: string): void {
  write(read().filter((f) => f.id !== id))
}

export function useFigures(): SavedFigure[] {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    read,
    read,
  )
}
