import { createRoot } from 'react-dom/client'
import { Face } from '@/components/Face/Face'
import { Orb } from '@/components/Orb/Orb'
import { FACE_PRESETS, type FaceEmotion } from '@/faces/facePresets'
import { useMaraStore } from '@/store/maraStore'
import type { MaraState } from '@/types/mara'
import '@/index.css'

const EMOTIONS = Object.keys(FACE_PRESETS) as FaceEmotion[]

const STATES: { id: MaraState; label: string }[] = [
  { id: 'idle', label: 'Idle' },
  { id: 'listening', label: 'Escuchando' },
  { id: 'thinking', label: 'Pensando' },
  { id: 'speaking', label: 'Hablando' },
  { id: 'seeing', label: 'Viendo' },
  { id: 'error', label: 'Error' },
  { id: 'offline', label: 'Sin conexión' },
]

const initialParam = new URLSearchParams(window.location.search).get('state')
if (initialParam && STATES.some((item) => item.id === initialParam)) {
  useMaraStore.setState({ state: initialParam as MaraState })
}

function Lab() {
  const state = useMaraStore((s) => s.state)
  const params = new URLSearchParams(window.location.search)
  const onlyOrb = params.get('only') === 'orb'
  const orbSize = Math.min(460, Math.max(220, Number(params.get('size')) || 300))

  if (onlyOrb) {
    return (
      <div className="flex h-full items-center justify-center bg-abyss">
        <Orb size={orbSize} />
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto bg-abyss px-6 py-8 text-ink">
      <header className="mx-auto mb-6 flex max-w-6xl items-end justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.24em] text-faint uppercase">
            Mara · solo desarrollo
          </p>
          <h1 className="mt-1 text-2xl font-medium">Laboratorio de caras</h1>
        </div>
        <p className="max-w-md text-right text-xs leading-relaxed text-dim">
          Los ojos son paramétricos: cada emoción es un puñado de números que se
          interpola. Esta página permite comparar presets y estados sin el
          dispositivo.
        </p>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[340px_1fr]">
        <section className="rounded-3xl border border-line bg-panel/60 p-6">
          <div className="flex h-[320px] items-center justify-center">
            <Orb size={300} />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {STATES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => useMaraStore.setState({ state: item.id })}
                className={`rounded-full border px-3 py-1.5 text-[11px] tracking-[0.12em] uppercase transition-colors ${
                  state === item.id
                    ? 'border-accent/60 bg-accent/10 text-ink'
                    : 'border-line/70 text-dim hover:border-accent/40 hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <p className="mt-4 text-[11px] leading-relaxed text-faint">
            Estado actual: <span className="text-dim">{state}</span>
          </p>
        </section>

        <section>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {EMOTIONS.map((emotion) => (
              <div
                key={emotion}
                className="flex flex-col items-center gap-3 rounded-2xl border border-line/70 bg-panel/40 px-3 py-6"
              >
                <Face width={160} emotion={emotion} ambient={false} />
                <span className="text-[11px] tracking-[0.16em] text-dim uppercase">
                  {emotion}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 grid gap-3 rounded-2xl border border-line/70 bg-panel/40 p-4 text-[11px] leading-relaxed text-faint sm:grid-cols-2">
            <p>
              <span className="text-dim">Base:</span> 10 emociones, pero solo 7
              se usan como estado. `skeptic` y `annoyed` quedan para
              confirmaciones y mute.
            </p>
            <p>
              <span className="text-dim">Ambiente:</span> parpadeo irregular,
              doble parpadeo ocasional, mirada errante y respiración. La mirada
              se fija al usuario al escuchar.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<Lab />)
