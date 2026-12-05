/**
 * Geometría de un ojo de Mara.
 *
 * Cada ojo es un rectángulo redondeado definido por un puñado de números,
 * igual que en ESP32_Faces: así las expresiones se pueden interpolar y
 * escalar sin bitmaps. Las unidades son las del diseño original (ojo neutro
 * de 40×40); el componente se encarga de escalarlas a píxeles.
 *
 * Convención: `slopeTop`/`slopeBottom` positivos bajan el borde derecho del
 * ojo canónico (el ojo derecho de la cara). El ojo izquierdo se dibuja
 * espejado, de modo que las expresiones simétricas usan el mismo preset.
 */
export interface EyeConfig {
  width: number
  height: number
  offsetX: number
  offsetY: number
  /** Pendiente del párpado superior (fracción de la altura). */
  slopeTop: number
  /** Pendiente del párpado inferior (fracción de la altura). */
  slopeBottom: number
  radiusTop: number
  radiusBottom: number
  /** Radio inverso: muesca hacia dentro en el borde superior. */
  inverseRadiusTop: number
  /** Radio inverso: muesca hacia dentro en el borde inferior (media luna). */
  inverseRadiusBottom: number
}

export interface EyePair {
  left: EyeConfig
  right: EyeConfig
}

export const NEUTRAL_EYE: EyeConfig = {
  width: 40,
  height: 34,
  offsetX: 0,
  offsetY: 0,
  slopeTop: 0,
  slopeBottom: 0,
  radiusTop: 12,
  radiusBottom: 12,
  inverseRadiusTop: 0,
  inverseRadiusBottom: 0,
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

const round = (value: number) => Math.round(value * 100) / 100

const point = (x: number, y: number) => `${round(x)} ${round(y)}`

interface Vec {
  x: number
  y: number
}

const direction = (from: Vec, to: Vec): Vec => {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy) || 1
  return { x: dx / length, y: dy / length }
}

const along = (origin: Vec, dir: Vec, distance: number): Vec => ({
  x: origin.x + dir.x * distance,
  y: origin.y + dir.y * distance,
})

/**
 * Convierte un `EyeConfig` en el atributo `d` de un `<path>` SVG.
 *
 * El contorno se compone de cuatro esquinas redondeadas y dos bordes con
 * pendiente. Los radios inversos sustituyen el borde recto por una curva
 * cuadrática hacia dentro, que es lo que produce la media luna de `glee`.
 */
export function buildEyePath(config: EyeConfig): string {
  const halfWidth = config.width / 2
  const halfHeight = config.height / 2
  const xLeft = -halfWidth + config.offsetX
  const xRight = halfWidth + config.offsetX

  const topAt = (x: number) =>
    -halfHeight +
    config.offsetY +
    config.slopeTop * config.height * ((x - config.offsetX) / config.width)
  const bottomAt = (x: number) =>
    halfHeight +
    config.offsetY +
    config.slopeBottom * config.height * ((x - config.offsetX) / config.width)

  const topLeft: Vec = { x: xLeft, y: topAt(xLeft) }
  const topRight: Vec = { x: xRight, y: topAt(xRight) }
  const bottomRight: Vec = { x: xRight, y: bottomAt(xRight) }
  const bottomLeft: Vec = { x: xLeft, y: bottomAt(xLeft) }

  const limit = Math.min(halfWidth, halfHeight)
  let radiusTop = clamp(config.radiusTop, 0, limit)
  let radiusBottom = clamp(config.radiusBottom, 0, limit)
  if (radiusTop + radiusBottom > config.height) {
    const scale = config.height / (radiusTop + radiusBottom)
    radiusTop *= scale
    radiusBottom *= scale
  }

  const inverseTop = clamp(config.inverseRadiusTop, 0, halfHeight)
  const inverseBottom = clamp(config.inverseRadiusBottom, 0, halfHeight)

  const topDir = direction(topLeft, topRight)
  const rightDir = direction(topRight, bottomRight)
  const bottomDir = direction(bottomRight, bottomLeft)
  const leftDir = direction(bottomLeft, topLeft)

  const p1 = along(topLeft, topDir, radiusTop)
  const p2 = along(topRight, topDir, -radiusTop)
  const p3 = along(topRight, rightDir, radiusTop)
  const p4 = along(bottomRight, rightDir, -radiusBottom)
  const p5 = along(bottomRight, bottomDir, radiusBottom)
  const p6 = along(bottomLeft, bottomDir, -radiusBottom)
  const p7 = along(bottomLeft, leftDir, radiusBottom)
  const p8 = along(topLeft, leftDir, -radiusTop)

  let d = `M ${point(p1.x, p1.y)}`

  if (inverseTop > 0) {
    const control: Vec = {
      x: (p1.x + p2.x) / 2,
      y: (p1.y + p2.y) / 2 + inverseTop * 2,
    }
    d += ` Q ${point(control.x, control.y)} ${point(p2.x, p2.y)}`
  } else {
    d += ` L ${point(p2.x, p2.y)}`
  }

  d += ` Q ${point(topRight.x, topRight.y)} ${point(p3.x, p3.y)}`
  d += ` L ${point(p4.x, p4.y)}`
  d += ` Q ${point(bottomRight.x, bottomRight.y)} ${point(p5.x, p5.y)}`

  if (inverseBottom > 0) {
    const control: Vec = {
      x: (p5.x + p6.x) / 2,
      y: (p5.y + p6.y) / 2 - inverseBottom * 2,
    }
    d += ` Q ${point(control.x, control.y)} ${point(p6.x, p6.y)}`
  } else {
    d += ` L ${point(p6.x, p6.y)}`
  }

  d += ` Q ${point(bottomLeft.x, bottomLeft.y)} ${point(p7.x, p7.y)}`
  d += ` L ${point(p8.x, p8.y)}`
  d += ` Q ${point(topLeft.x, topLeft.y)} ${point(p1.x, p1.y)}`
  d += ' Z'

  return d
}

/** Interpola todos los parámetros entre dos ojos (transición de emoción). */
export function lerpEye(from: EyeConfig, to: EyeConfig, t: number): EyeConfig {
  const k = clamp(t, 0, 1)
  const mix = (a: number, b: number) => a + (b - a) * k
  return {
    width: mix(from.width, to.width),
    height: mix(from.height, to.height),
    offsetX: mix(from.offsetX, to.offsetX),
    offsetY: mix(from.offsetY, to.offsetY),
    slopeTop: mix(from.slopeTop, to.slopeTop),
    slopeBottom: mix(from.slopeBottom, to.slopeBottom),
    radiusTop: mix(from.radiusTop, to.radiusTop),
    radiusBottom: mix(from.radiusBottom, to.radiusBottom),
    inverseRadiusTop: mix(from.inverseRadiusTop, to.inverseRadiusTop),
    inverseRadiusBottom: mix(from.inverseRadiusBottom, to.inverseRadiusBottom),
  }
}
