/**
 * The kit rig, brought over from the first Yacermino builder (app/src/rig.js): bodies have `snaps` (slot name -> point),
 * heads, arms and legs have `fits` (the slot kind) and `joint` (their point that meets the slot). Points are in a
 * part's own pixels. A part in a slot carries `attachedTo` (the body's id), `rigSlot`, and `slotTurn` (its own turn on
 * top of the body's), and follows the body when it moves, turns or resizes. Legs sit behind the body, heads and arms
 * in front of it.
 */
import { type Canvas, type FabricObject, Point } from 'fabric'
import { asDory } from './dory'

export interface KitRig {
  fits?: string
  joint?: [number, number]
  snaps?: Record<string, [number, number]>
  /** Sheet scale: Livia's sheets are drawn at different sizes, so parts even out by it. */
  scale?: number
}

export type Rigged = FabricObject & { kit?: KitRig; attachedTo?: string; rigSlot?: string; slotTurn?: number; cropX?: number; cropY?: number }

export const kindOf = (slot: string): string => (slot.startsWith('arm') ? 'arm' : slot)
const behind = (slot: string): boolean => kindOf(slot) === 'legs'

/** The step from an object's centre to one of its own points, on the page. */
function offset(o: Rigged, [px, py]: [number, number], s = o.scaleX ?? 1, angle = o.angle ?? 0): { x: number; y: number } {
  const w = o.width ?? 0
  const h = o.height ?? 0
  const x = (px - (o.cropX ?? 0) - w / 2) * (o.flipX ? -1 : 1) * s
  const y = (py - (o.cropY ?? 0) - h / 2) * (o.flipY ? -1 : 1) * s
  const r = (angle * Math.PI) / 180
  return { x: x * Math.cos(r) - y * Math.sin(r), y: x * Math.sin(r) + y * Math.cos(r) }
}

export const isBody = (o: FabricObject): boolean => !!(o as Rigged).kit?.snaps
export const isLimb = (o: FabricObject): boolean => !!((o as Rigged).kit?.fits && (o as Rigged).kit?.joint)

function slotPoint(body: Rigged, slot: string): { x: number; y: number } {
  const c = body.getCenterPoint()
  const o = offset(body, body.kit!.snaps![slot])
  return { x: c.x + o.x, y: c.y + o.y }
}

/** Moves, sizes and turns a part so its joint meets the body's slot. */
export function placeOn(part: Rigged, body: Rigged, slot: string): void {
  const s = ((body.scaleX ?? 1) * (part.kit?.scale ?? 1)) / (body.kit?.scale ?? 1)
  const angle = (body.angle ?? 0) + (part.slotTurn ?? 0)
  const t = slotPoint(body, slot)
  const o = offset(part, part.kit!.joint!, s, angle)
  part.set({ scaleX: s, scaleY: s, angle })
  part.setPositionByOrigin(new Point(t.x - o.x, t.y - o.y), 'center', 'center')
  part.setCoords()
}

const bodyOf = (canvas: Canvas, part: Rigged): Rigged | undefined =>
  part.attachedTo ? (canvas.getObjects().find((o) => asDory(o).id === part.attachedTo) as Rigged | undefined) : undefined

export const occupant = (canvas: Canvas, body: FabricObject, slot: string): Rigged | undefined =>
  canvas.getObjects().find((o) => (o as Rigged).attachedTo === asDory(body).id && (o as Rigged).rigSlot === slot) as Rigged | undefined

/** The slot of `body` a part of this kind should take: a free one first (left arm before right), else the first. */
export function slotFor(body: FabricObject, fits: string, canvas: Canvas): string | undefined {
  const slots = Object.keys((body as Rigged).kit?.snaps ?? {}).filter((s) => kindOf(s) === fits)
  return slots.find((s) => !occupant(canvas, body, s)) ?? slots[0]
}

/** Legs go just behind the body, heads and arms just in front of it. */
export function stackBy(canvas: Canvas, part: FabricObject, body: FabricObject, slot: string): void {
  const objs = canvas.getObjects()
  const bi = objs.indexOf(body)
  const pi = objs.indexOf(part)
  if (bi < 0 || pi < 0) return
  if (behind(slot) && pi > bi) canvas.moveObjectTo(part, bi)
  else if (!behind(slot) && pi < bi) canvas.moveObjectTo(part, bi)
}

/** Every part in this body's slots takes its place again (after the body moved, turned or resized). */
export function follow(canvas: Canvas, body: FabricObject): void {
  const id = asDory(body).id
  if (!id) return
  for (const o of canvas.getObjects() as Rigged[]) if (o.attachedTo === id && o.rigSlot && o.kit?.joint) placeOn(o, body as Rigged, o.rigSlot)
}

/** A part being dragged: it snaps into the nearest slot of its kind within reach, and leaves a slot it is pulled out of. */
export function rigMoving(canvas: Canvas, target: FabricObject, reach: number): void {
  const part = target as Rigged
  if (isBody(part)) follow(canvas, part)
  if (!isLimb(part)) return
  const c = part.getCenterPoint()
  const j = offset(part, part.kit!.joint!)
  const at = { x: c.x + j.x, y: c.y + j.y }
  let best: { body: Rigged; slot: string } | null = null
  let d = reach
  for (const b of canvas.getObjects() as Rigged[]) {
    if (b === part || !b.kit?.snaps || !b.visible) continue
    for (const slot of Object.keys(b.kit.snaps)) {
      if (kindOf(slot) !== part.kit!.fits) continue
      const t = slotPoint(b, slot)
      const dist = Math.hypot(at.x - t.x, at.y - t.y)
      if (dist < d) {
        d = dist
        best = { body: b, slot }
      }
    }
  }
  if (best) {
    const fresh = part.attachedTo !== asDory(best.body).id || part.rigSlot !== best.slot
    if (fresh) {
      // Whatever was in that slot leaves it (it stays where it is).
      const other = occupant(canvas, best.body, best.slot)
      if (other && other !== part) other.set({ attachedTo: undefined, rigSlot: undefined } as Partial<Rigged>)
      part.set({ attachedTo: asDory(best.body).id, rigSlot: best.slot, slotTurn: 0 } as Partial<Rigged>)
      stackBy(canvas, part, best.body, best.slot)
    }
    placeOn(part, best.body, best.slot)
  } else if (part.attachedTo) {
    part.set({ attachedTo: undefined, rigSlot: undefined, slotTurn: undefined } as Partial<Rigged>)
  }
}

/** A body or a part being turned. A part turns about its joint and keeps its turn relative to the body. */
export function rigRotating(canvas: Canvas, target: FabricObject): void {
  const part = target as Rigged
  if (isBody(part)) follow(canvas, part)
  const body = bodyOf(canvas, part)
  if (body && part.rigSlot) {
    part.slotTurn = (part.angle ?? 0) - (body.angle ?? 0)
    placeOn(part, body, part.rigSlot)
  }
}

/** A body being resized brings its parts along; a part resized on its own leaves its slot. */
export function rigScaling(canvas: Canvas, target: FabricObject): void {
  const part = target as Rigged
  if (isBody(part)) follow(canvas, part)
  if (part.attachedTo) part.set({ attachedTo: undefined, rigSlot: undefined, slotTurn: undefined } as Partial<Rigged>)
}
