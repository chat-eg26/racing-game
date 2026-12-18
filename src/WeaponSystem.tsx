import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Vector3, Quaternion } from 'three'
import type { Group, Mesh } from 'three'
import { getState, mutation, useStore } from './store'

interface BoxItem {
  id: number
  pos: [number, number, number]
  respawnAt: number
}

interface Projectile {
  id: number
  type: 'MISSILE' | 'MINE'
  pos: Vector3
  dir: Vector3
  life: number
}

const initialBoxes: BoxItem[] = [
  { id: 1, pos: [-85, 1.2, 205], respawnAt: 0 },
  { id: 2, pos: [-55, 1.2, 190], respawnAt: 0 },
  { id: 3, pos: [-15, 1.2, 175], respawnAt: 0 },
  { id: 4, pos: [25, 1.2, 150], respawnAt: 0 },
  { id: 5, pos: [50, 1.2, 95], respawnAt: 0 },
  { id: 6, pos: [20, 1.2, 30], respawnAt: 0 },
  { id: 7, pos: [-45, 1.2, -10], respawnAt: 0 },
  { id: 8, pos: [-95, 1.2, -80], respawnAt: 0 },
  { id: 9, pos: [-110, 1.2, -150], respawnAt: 0 },
]

export function WeaponSystem() {
  const chassisBody = useStore((s) => s.chassisBody)
  const actions = useStore((s) => s.actions)
  const boxesRef = useRef<BoxItem[]>(initialBoxes.map((b) => ({ ...b })))
  const meshRefs = useRef<(Group | null)[]>([])
  const [projectiles, setProjectiles] = useState<Projectile[]>([])
  const projGroupRefs = useRef<Record<number, Mesh | null>>({})

  const carPos = useRef(new Vector3())
  const carQuat = useRef(new Quaternion())
  const forwardVec = useRef(new Vector3())

  useFrame((state, delta) => {
    const now = state.clock.elapsedTime
    const car = chassisBody.current
    if (!car) return

    car.getWorldPosition(carPos.current)
    car.getWorldQuaternion(carQuat.current)

    // 1. تحديث صناديق الأسلحة والتحقق من التقاطها
    boxesRef.current.forEach((box, idx) => {
      const group = meshRefs.current[idx]
      if (!group) return

      if (box.respawnAt > now) {
        group.visible = false
        return
      }

      group.visible = true
      group.rotation.y += delta * 2.5
      group.rotation.x = Math.sin(now * 3 + idx) * 0.2
      group.position.y = box.pos[1] + Math.sin(now * 4 + idx) * 0.25

      const dx = carPos.current.x - box.pos[0]
      const dz = carPos.current.z - box.pos[2]
      if (dx * dx + dz * dz < 11) {
        box.respawnAt = now + 4
        group.visible = false
        actions.giveRandomWeapon()
        actions.addCoins(10)
      }
    })

    // 2. إطلاق السلاح عند ضغط اللاعب على زر الإطلاق
    if (mutation.fireEvent) {
      const weaponToFire = mutation.fireEvent
      mutation.fireEvent = null

      forwardVec.current.set(0, 0, 1).applyQuaternion(carQuat.current).normalize()

      if (weaponToFire === 'MISSILE') {
        const spawnPos = carPos.current.clone().addScaledVector(forwardVec.current, 3.5)
        spawnPos.y += 0.5
        setProjectiles((prev) => [
          ...prev,
          { id: Date.now() + Math.random(), type: 'MISSILE', pos: spawnPos, dir: forwardVec.current.clone(), life: 4 },
        ])
      } else if (weaponToFire === 'MINE') {
        const spawnPos = carPos.current.clone().addScaledVector(forwardVec.current, -3.5)
        spawnPos.y = 0.4
        setProjectiles((prev) => [
          ...prev,
          { id: Date.now() + Math.random(), type: 'MINE', pos: spawnPos, dir: new Vector3(), life: 15 },
        ])
      }
    }

    // 3. تحريك الصواريخ وتحديث الألغام
    if (projectiles.length > 0) {
      let changed = false
      const nextList: Projectile[] = []

      for (const p of projectiles) {
        p.life -= delta
        if (p.life <= 0) {
          changed = true
          continue
        }
        if (p.type === 'MISSILE') {
          p.pos.addScaledVector(p.dir, delta * 95)
        }
        const mesh = projGroupRefs.current[p.id]
        if (mesh) {
          mesh.position.copy(p.pos)
          if (p.type === 'MISSILE') {
            mesh.rotation.y += delta * 12
          }
        }
        nextList.push(p)
      }

      if (changed) {
        setProjectiles(nextList)
      }
    }
  })

  return (
    <group>
      {/* صناديق الأسلحة المتوهجة */}
      {initialBoxes.map((box, idx) => (
        <group
          key={box.id}
          position={box.pos}
          ref={(el) => {
            meshRefs.current[idx] = el
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[1.5, 1.5, 1.5]} />
            <meshStandardMaterial color="#ff9800" emissive="#ff5722" emissiveIntensity={1.4} roughness={0.2} metalness={0.6} />
          </mesh>
          <mesh>
            <boxGeometry args={[1.85, 1.85, 1.85]} />
            <meshBasicMaterial color="#ffd54f" wireframe transparent opacity={0.6} />
          </mesh>
        </group>
      ))}

      {/* الصواريخ والألغام النشطة */}
      {projectiles.map((p) => (
        <mesh
          key={p.id}
          position={p.pos}
          ref={(el) => {
            projGroupRefs.current[p.id] = el
          }}
        >
          {p.type === 'MISSILE' ? (
            <>
              <sphereGeometry args={[0.55, 16, 16]} />
              <meshStandardMaterial color="#ff1744" emissive="#ff5252" emissiveIntensity={2.5} />
            </>
          ) : (
            <>
              <cylinderGeometry args={[0.9, 1.1, 0.45, 16]} />
              <meshStandardMaterial color="#212121" emissive="#d50000" emissiveIntensity={1.5} />
            </>
          )}
        </mesh>
      ))}
    </group>
  )
}
