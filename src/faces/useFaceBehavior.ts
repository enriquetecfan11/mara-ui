import { useEffect, useState } from 'react'

export interface FaceLook {
  x: number
  y: number
}

const FRONT: FaceLook = { x: 0, y: 0 }

/**
 * Objetivos de mirada errante. El centro aparece repetido a propósito:
 * una cara que mira a un lado todo el rato resulta inquietante.
 */
const LOOK_TARGETS: FaceLook[] = [
  FRONT,
  FRONT,
  FRONT,
  { x: -1, y: 0.05 },
  { x: 1, y: -0.05 },
  { x: -0.7, y: -0.4 },
  { x: 0.7, y: -0.35 },
  { x: -0.45, y: 0.45 },
  { x: 0.5, y: 0.4 },
]

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min)

/**
 * Comportamiento ambiental de la cara: parpadeo con intervalos irregulares
 * (y doble parpadeo ocasional) y mirada errante. Es lo que hace que el
 * dispositivo parezca vivo cuando nadie interactúa con él.
 */
export function useFaceBehavior(enabled: boolean, front: boolean) {
  const [blinking, setBlinking] = useState(false)
  const [look, setLook] = useState<FaceLook>(FRONT)

  useEffect(() => {
    if (!enabled) {
      setBlinking(false)
      return
    }

    let timer = 0
    let inner = 0

    const schedule = () => {
      timer = window.setTimeout(() => {
        setBlinking(true)
        inner = window.setTimeout(() => {
          setBlinking(false)
          if (Math.random() < 0.16) {
            inner = window.setTimeout(() => {
              setBlinking(true)
              inner = window.setTimeout(() => {
                setBlinking(false)
                schedule()
              }, 85)
            }, 115)
          } else {
            schedule()
          }
        }, 95)
      }, randomBetween(2600, 5800))
    }

    schedule()
    return () => {
      window.clearTimeout(timer)
      window.clearTimeout(inner)
    }
  }, [enabled])

  useEffect(() => {
    if (!enabled || front) {
      setLook(FRONT)
      return
    }

    let timer = 0

    const schedule = () => {
      timer = window.setTimeout(() => {
        setLook(LOOK_TARGETS[Math.floor(Math.random() * LOOK_TARGETS.length)])
        schedule()
      }, randomBetween(2200, 5600))
    }

    schedule()
    return () => window.clearTimeout(timer)
  }, [enabled, front])

  return { blinking, look }
}
