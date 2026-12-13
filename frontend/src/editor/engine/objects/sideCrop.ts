/**
 * Canva's photo side handles: dragging a side handle trims the picture from that side (a crop, nothing is lost),
 * and holding Shift stretches it instead (Canva Help, "Resize and crop elements precisely").
 * The maths runs in the image's own axes, so rotation and flips are honoured; the opposite edge stays put.
 */
import { controlsUtils, type FabricImage, Point, type TransformActionHandler, util } from 'fabric'

type Side = 'ml' | 'mr' | 'mt' | 'mb'

export function sideCropHandler(side: Side): TransformActionHandler {
  const horizontal = side === 'ml' || side === 'mr'
  return (eventData, transform, x, y) => {
    if (eventData.shiftKey) return horizontal ? controlsUtils.scalingX(eventData, transform, x, y) : controlsUtils.scalingY(eventData, transform, x, y)
    const img = transform.target as FabricImage
    const natural = img.getOriginalSize()
    const matrix = img.calcTransformMatrix()
    const local = util.transformPoint(new Point(x, y), util.invertTransform(matrix))
    let shift = 0
    if (side === 'mr' || side === 'ml') {
      const edge = side === 'mr' ? local.x - img.width / 2 : -img.width / 2 - local.x
      const grow = side === 'mr' ? Math.min(edge, natural.width - img.cropX - img.width) : Math.min(edge, img.cropX)
      const delta = Math.max(1 - img.width, grow)
      if (delta === 0) return false
      if (side === 'ml') img.cropX -= delta
      img.width += delta
      shift = side === 'mr' ? delta / 2 : -delta / 2
    } else {
      const edge = side === 'mb' ? local.y - img.height / 2 : -img.height / 2 - local.y
      const grow = side === 'mb' ? Math.min(edge, natural.height - img.cropY - img.height) : Math.min(edge, img.cropY)
      const delta = Math.max(1 - img.height, grow)
      if (delta === 0) return false
      if (side === 'mt') img.cropY -= delta
      img.height += delta
      shift = side === 'mb' ? delta / 2 : -delta / 2
    }
    const center = util.transformPoint(horizontal ? new Point(shift, 0) : new Point(0, shift), matrix)
    img.setPositionByOrigin(center, 'center', 'center')
    img.setCoords()
    img.dirty = true
    return true
  }
}
