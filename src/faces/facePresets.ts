import type { MaraState } from '@/types/mara'
import { lerpEye, NEUTRAL_EYE, type EyeConfig, type EyePair } from './eyeGeometry'

/**
 * Emociones de Mara. Del catálogo de ESP32_Faces se han elegido solo las que
 * encajan con un asistente de hogar: nada de furia ni desprecio, y menos
 * todavía de forma aleatoria. `skeptic` y `annoyed` quedan como acentos
 * puntuales (confirmaciones y mute), no como estados base.
 */
export type FaceEmotion =
  | 'neutral'
  | 'attentive'
  | 'focused'
  | 'curious'
  | 'happy'
  | 'glee'
  | 'worried'
  | 'sleepy'
  | 'skeptic'
  | 'annoyed'

export interface FacePreset extends EyePair {
  /** Separación entre ojos en unidades de diseño (opcional, informativa). */
  gap: number
}

const eye = (overrides: Partial<EyeConfig> = {}): EyeConfig => ({
  ...NEUTRAL_EYE,
  ...overrides,
})

const same = (overrides: Partial<EyeConfig>, gap = 7): FacePreset => ({
  left: eye(overrides),
  right: eye(overrides),
  gap,
})

/**
 * Presets en unidades de diseño (ojo neutro 40×34). El ojo izquierdo se
 * dibuja espejado, así que en las caras simétricas ambos usan el mismo
 * preset; las asimétricas definen cada lado por separado.
 */
export const FACE_PRESETS = {
  neutral: same({}, 7),

  /** Escucha: ojos más abiertos y ligeramente elevados. */
  attentive: same({ height: 40, radiusTop: 15, radiusBottom: 15, offsetY: -1, slopeTop: -0.05 }, 7),

  /** Piensa: mirada estrecha, párpado interior bajo. */
  focused: same({ width: 38, height: 15, radiusTop: 5, radiusBottom: 4, slopeTop: -0.09 }, 6),

  /** Ve algo nuevo: ojos grandes, casi redondos. */
  curious: same({ width: 44, height: 42, radiusTop: 17, radiusBottom: 17, offsetY: -1, slopeTop: 0.06 }, 9),

  /** Sonríe con los ojos: barra fina de bordes redondeados. */
  happy: same({ width: 40, height: 13, radiusTop: 12, radiusBottom: 2, slopeTop: 0.03 }, 8),

  /** Risa: medialuna con el borde inferior curvado hacia dentro. */
  glee: same({ width: 40, height: 9, radiusTop: 8, radiusBottom: 1, inverseRadiusBottom: 5 }, 8),

  /** Preocupación: párpados caídos hacia fuera y asimetría leve. */
  worried: {
    left: eye({ height: 33, radiusTop: 7, radiusBottom: 11, slopeTop: 0.13 }),
    right: eye({ height: 27, radiusTop: 7, radiusBottom: 11, slopeTop: 0.08 }),
    gap: 8,
  },

  /** Sin conexión: párpados muy caídos, casi cerrados. */
  sleepy: {
    left: eye({ height: 8, radiusTop: 4, radiusBottom: 4, slopeTop: -0.3, slopeBottom: -0.3 }),
    right: eye({ height: 11, radiusTop: 4, radiusBottom: 4, slopeTop: -0.3, slopeBottom: -0.3 }),
    gap: 8,
  },

  /** "¿Seguro?": un ojo normal y otro entornado con la ceja levantada. */
  skeptic: {
    left: eye({ height: 22, radiusTop: 3, radiusBottom: 10, offsetY: -4, slopeTop: -0.18 }),
    right: eye({}),
    gap: 8,
  },

  /** Micrófono silenciado: párpado plano y medio cerrado. */
  annoyed: {
    left: eye({ height: 7, radiusTop: 1, radiusBottom: 5, offsetY: -1 }),
    right: eye({ height: 11, radiusTop: 1, radiusBottom: 10 }),
    gap: 8,
  },
} satisfies Record<FaceEmotion, FacePreset>

/**
 * Mezcla el preset con el ojo neutro. `intensity` permite graduar la
 * emoción (0 = neutro, 1 = emoción plena) en vez de tener caras discretas.
 */
export function resolveFace(emotion: FaceEmotion, intensity = 1): EyePair {
  const preset = FACE_PRESETS[emotion]
  return {
    left: lerpEye(FACE_PRESETS.neutral.left, preset.left, intensity),
    right: lerpEye(FACE_PRESETS.neutral.right, preset.right, intensity),
  }
}

export interface FaceDirection {
  emotion: FaceEmotion
  intensity: number
  /** `front` fija la mirada al usuario; `auto` deja que mire alrededor. */
  gaze: 'auto' | 'front'
  /** Parpadeo y respiración. Se desactiva en estados inmóviles. */
  ambient: boolean
  biasX?: number
  biasY?: number
}

/** Traducción de los estados de Mara a una cara y un comportamiento. */
export const STATE_FACE: Record<MaraState, FaceDirection> = {
  idle: { emotion: 'neutral', intensity: 0.85, gaze: 'auto', ambient: true },
  listening: { emotion: 'attentive', intensity: 1, gaze: 'front', ambient: true },
  thinking: {
    emotion: 'focused',
    intensity: 0.9,
    gaze: 'auto',
    ambient: true,
    biasX: -0.35,
    biasY: -0.7,
  },
  speaking: { emotion: 'happy', intensity: 0.95, gaze: 'auto', ambient: true },
  seeing: { emotion: 'curious', intensity: 1, gaze: 'auto', ambient: true, biasY: -0.2 },
  error: { emotion: 'worried', intensity: 1, gaze: 'front', ambient: false },
  offline: { emotion: 'sleepy', intensity: 1, gaze: 'front', ambient: false },
}
