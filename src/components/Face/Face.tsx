import { useEffect, useId, useMemo, useRef } from 'react'
import { animate, cubicBezier, useReducedMotion } from 'framer-motion'
import { buildEyePath, lerpEye, type EyePair } from '@/faces/eyeGeometry'
import { resolveFace, type FaceEmotion } from '@/faces/facePresets'
import { useFaceBehavior } from '@/faces/useFaceBehavior'
import './face.css'

interface FaceProps {
  /** Ancho total del rostro en píxeles. */
  width: number
  emotion: FaceEmotion
  /** 0 = neutro, 1 = emoción plena. */
  intensity?: number
  /** `front` fija la mirada; `auto` la deja vagar. */
  gaze?: 'auto' | 'front'
  /** Parpadeo y respiración. */
  ambient?: boolean
  biasX?: number
  biasY?: number
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

const EASE = cubicBezier(0.22, 0.61, 0.36, 1)

/**
 * Dos ojos paramétricos dentro del orb. La forma se genera como path SVG y
 * se interpola entre emociones; el parpadeo y la mirada son transformaciones
 * CSS para no re-renderizar React en cada fotograma.
 */
export function Face({
  width,
  emotion,
  intensity = 1,
  gaze = 'auto',
  ambient = true,
  biasX = 0,
  biasY = 0,
}: FaceProps) {
  const reduced = useReducedMotion() ?? false
  const { blinking, look } = useFaceBehavior(ambient && !reduced, gaze === 'front')
  const uid = useId().replace(/:/g, '')
  const eyeFill = `url(#${uid}-eye)`

  const leftRef = useRef<SVGPathElement>(null)
  const rightRef = useRef<SVGPathElement>(null)
  const controls = useRef<{ stop: () => void } | null>(null)

  const target = useMemo(() => resolveFace(emotion, intensity), [emotion, intensity])
  const current = useRef<EyePair>(target)
  const initial = useRef({
    left: buildEyePath(target.left),
    right: buildEyePath(target.right),
  })

  useEffect(() => {
    controls.current?.stop()

    const from = current.current
    const apply = (pair: EyePair) => {
      leftRef.current?.setAttribute('d', buildEyePath(pair.left))
      rightRef.current?.setAttribute('d', buildEyePath(pair.right))
    }

    if (reduced) {
      apply(target)
      current.current = target
      return
    }

    const animation = animate(0, 1, {
      duration: 0.55,
      ease: EASE,
      onUpdate: (t) => {
        const pair: EyePair = {
          left: lerpEye(from.left, target.left, t),
          right: lerpEye(from.right, target.right, t),
        }
        apply(pair)
        current.current = pair
      },
    })

    controls.current = animation
    return () => animation.stop()
  }, [target, reduced])

  const shiftX = clamp(look.x + biasX, -1, 1) * width * 0.032
  const shiftY = clamp(look.y + biasY, -1, 1) * width * 0.018
  const height = width * 0.56

  return (
    <div className="face" style={{ width, height }}>
      <div className="face-backdrop" />
      <div className="face-breathe">
        <div
          className="face-look"
          style={{ transform: `translate3d(${shiftX}px, ${shiftY}px, 0)` }}
        >
          <div className={`face-blink${blinking ? ' is-blinking' : ''}`}>
            <svg
              className="face-svg"
              viewBox="-50 -28 100 56"
              style={{ width, height }}
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={`${uid}-eye`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgba(255, 255, 255, 0.55)" />
                  <stop offset="26%" stopColor="var(--c1, #bfe9ff)" />
                  <stop offset="72%" stopColor="var(--c1, #bfe9ff)" />
                  <stop offset="100%" stopColor="var(--c2, #2f5f96)" />
                </linearGradient>
              </defs>
              <g transform="translate(-25 0) scale(-1 1)">
                <path
                  ref={leftRef}
                  className="face-eye"
                  d={initial.current.left}
                  fill={eyeFill}
                />
              </g>
              <g transform="translate(25 0)">
                <path
                  ref={rightRef}
                  className="face-eye"
                  d={initial.current.right}
                  fill={eyeFill}
                />
              </g>
            </svg>
          </div>
        </div>
      </div>
    </div>
  )
}
