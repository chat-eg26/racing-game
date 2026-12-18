import { useEffect, useRef, useState } from 'react'
import { mutation, useStore } from './store'

const weaponLabels: Record<string, { name: string; color: string; icon: string }> = {
  MISSILE: { name: 'صاروخ موجه', color: '#ff1744', icon: '🚀' },
  NITRO: { name: 'تيربو خارق', color: '#00b0ff', icon: '🔥' },
  SHIELD: { name: 'درع طاقة', color: '#00e676', icon: '🛡️' },
  MINE: { name: 'لغم متفجر', color: '#ff9100', icon: '💣' },
}

export function MobileHud() {
  const [currentWeapon, coins, shieldActive, nitroActive, actions, ready] = useStore((s) => [
    s.currentWeapon,
    s.coins,
    s.shieldActive,
    s.nitroActive,
    s.actions,
    s.ready,
  ])

  const [dragOffset, setDragOffset] = useState(0)
  const [isTouching, setIsTouching] = useState(false)
  const startXRef = useRef(0)

  // دعم اختصار لوحة المفاتيح لإطلاق السلاح (زر F أو Enter)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'f' || e.key === 'Enter') {
        actions.useWeapon()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [actions])

  if (!ready) return null

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0]
    startXRef.current = touch.clientX
    setIsTouching(true)
    mutation.touchThrottle = 1 // تسريع تلقائي بمجرد لمس منطقة القيادة
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isTouching) return
    const touch = e.touches[0]
    const diff = touch.clientX - startXRef.current
    const maxDrag = 90
    const clamped = Math.max(-maxDrag, Math.min(maxDrag, diff))
    setDragOffset(clamped)
    mutation.touchSteer = clamped / maxDrag
    mutation.touchThrottle = 1
  }

  const handleTouchEnd = () => {
    setIsTouching(false)
    setDragOffset(0)
    mutation.touchSteer = 0
    mutation.touchThrottle = 0
  }

  const weaponInfo = currentWeapon ? weaponLabels[currentWeapon] : null

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 50,
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      {/* شريط العملات والحالات النشطة في الأعلى */}
      <div
        style={{
          position: 'absolute',
          top: 14,
          right: 14,
          display: 'flex',
          gap: 8,
          alignItems: 'center',
        }}
      >
        {shieldActive && (
          <div style={{ background: 'rgba(0, 230, 118, 0.9)', color: '#000', padding: '6px 12px', borderRadius: 20, fontWeight: 'bold', fontSize: 13 }}>
            🛡️ درع نشط
          </div>
        )}
        {nitroActive && (
          <div style={{ background: 'rgba(0, 176, 255, 0.9)', color: '#fff', padding: '6px 12px', borderRadius: 20, fontWeight: 'bold', fontSize: 13 }}>
            🔥 تيربو!
          </div>
        )}
        <div
          style={{
            background: 'rgba(0, 0, 0, 0.65)',
            color: '#ffd54f',
            padding: '6px 14px',
            borderRadius: 20,
            fontWeight: 'bold',
            fontSize: 15,
            border: '1px solid rgba(255, 213, 79, 0.4)',
          }}
        >
          🪙 {coins}
        </div>
      </div>

      {/* زر السلاح الملتقط من الصندوق */}
      <div
        style={{
          position: 'absolute',
          bottom: 135,
          right: 20,
          pointerEvents: 'auto',
        }}
      >
        <button
          onClick={() => actions.useWeapon()}
          disabled={!weaponInfo}
          style={{
            width: 82,
            height: 82,
            borderRadius: '50%',
            border: weaponInfo ? `3px solid #fff` : '2px dashed rgba(255,255,255,0.35)',
            background: weaponInfo ? weaponInfo.color : 'rgba(0,0,0,0.45)',
            color: '#fff',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: weaponInfo ? `0 0 20px ${weaponInfo.color}` : 'none',
            cursor: weaponInfo ? 'pointer' : 'default',
            transition: 'transform 0.1s',
          }}
        >
          <span style={{ fontSize: 28 }}>{weaponInfo ? weaponInfo.icon : '❓'}</span>
          <span style={{ fontSize: 10, fontWeight: 'bold', marginTop: 2 }}>{weaponInfo ? 'إطلاق' : 'صندوق'}</span>
        </button>
      </div>

      {/* زر الفرامل والرجوع للخلف على اليسار */}
      <button
        onTouchStart={() => (mutation.touchThrottle = -1)}
        onTouchEnd={() => (mutation.touchThrottle = 0)}
        style={{
          position: 'absolute',
          bottom: 145,
          left: 20,
          width: 64,
          height: 64,
          borderRadius: '50%',
          background: 'rgba(211, 47, 47, 0.75)',
          border: '2px solid rgba(255,255,255,0.5)',
          color: '#fff',
          fontWeight: 'bold',
          fontSize: 12,
          pointerEvents: 'auto',
        }}
      >
        فرامل
      </button>

      {/* شريط السحب واللمس للقيادة والتوجيه في الأسفل */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          position: 'absolute',
          bottom: 24,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 240,
          height: 76,
          borderRadius: 40,
          background: 'rgba(15, 23, 42, 0.55)',
          border: '2px solid rgba(255, 255, 255, 0.35)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'auto',
          touchAction: 'none',
        }}
      >
        <div
          style={{
            width: 58,
            height: 58,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #ff9800, #ff3d00)',
            boxShadow: '0 4px 15px rgba(255, 61, 0, 0.6)',
            transform: `translateX(${dragOffset}px)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontSize: 18,
            fontWeight: 'bold',
          }}
        >
          ◀ ▶
        </div>
      </div>
    </div>
  )
}
