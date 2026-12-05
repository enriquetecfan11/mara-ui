import { describe, expect, it } from 'vitest'
import { buildEyePath, lerpEye, NEUTRAL_EYE } from './eyeGeometry'
import { FACE_PRESETS, resolveFace } from './facePresets'

describe('buildEyePath', () => {
  it('genera un contorno cerrado y sin valores inválidos', () => {
    const path = buildEyePath(NEUTRAL_EYE)
    expect(path.startsWith('M ')).toBe(true)
    expect(path.endsWith('Z')).toBe(true)
    expect(path).not.toContain('NaN')
    expect(path).not.toContain('Infinity')
  })

  it('todos los presets producen paths válidos', () => {
    for (const preset of Object.values(FACE_PRESETS)) {
      for (const eye of [preset.left, preset.right]) {
        const path = buildEyePath(eye)
        expect(path.startsWith('M ')).toBe(true)
        expect(path.endsWith('Z')).toBe(true)
        expect(path).not.toContain('NaN')
        expect(path).not.toContain('Infinity')
      }
    }
  })

  it('usa una curva cuando hay radio inverso', () => {
    const glee = FACE_PRESETS.glee.left
    expect(glee.inverseRadiusBottom).toBeGreaterThan(0)
    expect(buildEyePath(glee)).toContain('Q')
  })
})

describe('lerpEye', () => {
  it('devuelve los extremos y el punto medio', () => {
    const from = { ...NEUTRAL_EYE }
    const to = { ...NEUTRAL_EYE, height: 10, slopeTop: 0.4 }

    expect(lerpEye(from, to, 0)).toEqual(from)
    expect(lerpEye(from, to, 1)).toEqual(to)
    expect(lerpEye(from, to, 0.5).height).toBe(22)
    expect(lerpEye(from, to, 0.5).slopeTop).toBe(0.2)
  })

  it('recorta la intensidad fuera de rango', () => {
    const from = { ...NEUTRAL_EYE }
    const to = { ...NEUTRAL_EYE, height: 10 }
    expect(lerpEye(from, to, -1).height).toBe(from.height)
    expect(lerpEye(from, to, 2).height).toBe(to.height)
  })
})

describe('resolveFace', () => {
  it('con intensidad 0 devuelve el ojo neutro', () => {
    const face = resolveFace('glee', 0)
    expect(face.left).toEqual(FACE_PRESETS.neutral.left)
    expect(face.right).toEqual(FACE_PRESETS.neutral.right)
  })

  it('con intensidad 1 devuelve el preset completo', () => {
    const face = resolveFace('skeptic', 1)
    expect(face.left).toEqual(FACE_PRESETS.skeptic.left)
    expect(face.right).toEqual(FACE_PRESETS.skeptic.right)
  })
})
