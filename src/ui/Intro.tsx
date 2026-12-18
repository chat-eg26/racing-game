import { Suspense } from 'react'
import { useProgress } from '@react-three/drei'
import { useStore } from '../store'
import type { PropsWithChildren } from 'react'

export function Intro({ children }: PropsWithChildren<{}>): JSX.Element {
  const { progress } = useProgress()
  const [ready, set] = useStore((state) => [state.ready, state.set])

  return (
    <>
      <Suspense fallback={null}>{children}</Suspense>
      {!ready && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #e94560 100%)',
            color: '#fff',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            textAlign: 'center',
            padding: 20,
          }}
        >
          <h1 style={{ fontSize: 34, marginBottom: 10, textShadow: '0 4px 15px rgba(0,0,0,0.5)' }}>
            🏎️ Turbo Kart Combat 3D
          </h1>
          <p style={{ fontSize: 16, opacity: 0.9, marginBottom: 30, maxWidth: 320 }}>
            التقط صناديق الأسلحة المتوهجة، أطلق الصواريخ، واستخدم التيربو للفوز!
          </p>

          {progress < 100 ? (
            <div style={{ width: 240 }}>
              <div style={{ marginBottom: 8, fontSize: 15, fontWeight: 'bold' }}>
                جاري تحميل المضمار... {Math.round(progress)}%
              </div>
              <div style={{ width: '100%', height: 10, background: 'rgba(255,255,255,0.2)', borderRadius: 10, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${progress}%`,
                    height: '100%',
                    background: '#ff9800',
                    transition: 'width 0.2s',
                  }}
                />
              </div>
            </div>
          ) : (
            <button
              onClick={() => set({ ready: true })}
              style={{
                padding: '16px 48px',
                fontSize: 22,
                fontWeight: 'bold',
                color: '#fff',
                background: 'linear-gradient(90deg, #ff9800, #ff3d00)',
                border: 'none',
                borderRadius: 50,
                boxShadow: '0 8px 25px rgba(255, 61, 0, 0.5)',
                cursor: 'pointer',
              }}
            >
              ▶ ابدأ السباق الآن
            </button>
          )}
        </div>
      )}
    </>
  )
}
