import { useState } from 'react'
import { Layers } from 'three'
import { Canvas } from '@react-three/fiber'
import { Physics, Debug } from '@react-three/cannon'
import { Sky, Environment, PerspectiveCamera, OrbitControls, Stats } from '@react-three/drei'

import type { DirectionalLight } from 'three'

import { HideMouse, Keyboard } from './controls'
import { Cameras } from './effects'
import { BoundingBox, Ramp, Track, Vehicle, Goal, Train, Heightmap } from './models'
import { angularVelocity, levelLayer, maps, position, rotation, useStore } from './store'
import { Checkpoint, Clock, Speed, Minimap, Intro, Help, Editor, LeaderBoard, Finished, PickColor } from './ui'
import { useToggle } from './useToggle'
import { WeaponSystem } from './WeaponSystem'
import { MobileHud } from './MobileHud'

const layers = new Layers()
layers.enable(levelLayer)

export function App(): JSX.Element {
  const [light, setLight] = useState<DirectionalLight | null>(null)
  const [actions, currentLap, currentMapIndex, dpr, editor, mapScale, shadows, totalLaps] = useStore((s) => [
    s.actions,
    s.currentLap,
    s.currentMapIndex,
    s.dpr,
    s.editor,
    s.mapScale,
    s.shadows,
    s.totalLaps,
  ])
  const { onCheckpoint, onFinish, onStart, selectMap } = actions
  const activeMap = maps[currentMapIndex] || maps[0]

  const ToggledCheckpoint = useToggle(Checkpoint, 'checkpoint')
  const ToggledDebug = useToggle(Debug, 'debug')
  const ToggledEditor = useToggle(Editor, 'editor')
  const ToggledFinished = useToggle(Finished, 'finished')
  const ToggledMap = useToggle(Minimap, 'map')
  const ToggledOrbitControls = useToggle(OrbitControls, 'editor')
  const ToggledStats = useToggle(Stats, 'stats')

  return (
    <Intro>
      <Canvas key={`${dpr}${shadows}${activeMap.id}`} dpr={[1, dpr]} shadows={shadows} camera={{ position:, fov: 50 }}>
        <fog attach="fog" args={[activeMap.fogColor, 20, 480 * mapScale]} />
        <Sky sunPosition={[100, 8, 100]} turbidity={8} rayleigh={2} distance={1000 * mapScale} />
        <ambientLight layers={layers} intensity={activeMap.ambientIntensity} />
        <directionalLight
          ref={setLight}
          layers={layers}
          position={[0, 50, 150]}
          intensity={1.35}
          color="#ffe0b2"
          shadow-bias={-0.001}
          shadow-mapSize={[4096, 4096]}
          shadow-camera-left={-150 * mapScale}
          shadow-camera-right={150 * mapScale}
          shadow-camera-top={150 * mapScale}
          shadow-camera-bottom={-150 * mapScale}
          castShadow
        />
        <PerspectiveCamera makeDefault={editor} fov={75} position={[0, 20, 20]} />
        <Physics allowSleep broadphase="SAP" defaultContactMaterial={{ contactEquationRelaxation: 4, friction: 1e-3 }}>
          <ToggledDebug scale={1.0001} color="white">
            <Vehicle angularVelocity={[...angularVelocity]} position={[position[0] * mapScale, position[1], position[2] * mapScale]} rotation={[...rotation]}>
              {light && <primitive object={light.target} />}
              <Cameras />
            </Vehicle>
            <Train />
            <Ramp args={[30 * mapScale, 6, 8 * mapScale]} position={[2 * mapScale, -1, 168.55 * mapScale]} rotation={[0, 0.49, Math.PI / 15]} />
            <Heightmap elementSize={0.5085} position={[327 - 66.5, -3.3, -473 + 213]} rotation={[-Math.PI / 2, 0, -Math.PI]} />
            <Goal args={[0.001, 10, 18 * mapScale]} onCollideBegin={onStart} rotation={[0, 0.55, 0]} position={[-27 * mapScale, 1, 180 * mapScale]} />
            <Goal args={[0.001, 10, 18 * mapScale]} onCollideBegin={onFinish} rotation={[0, -1.2, 0]} position={[-104 * mapScale, 1, -189 * mapScale]} />
            <Goal args={[0.001, 10, 18 * mapScale]} onCollideBegin={onCheckpoint} rotation={[0, -0.5, 0]} position={[-50 * mapScale, 1, -5 * mapScale]} />
            <BoundingBox {...{ depth: 512 * mapScale, height: 100, position:, width: 512 * mapScale }} />
          </ToggledDebug>
        </Physics>
        <WeaponSystem />
        <Track />
        <Environment files={`${import.meta.env.BASE_URL}textures/dikhololo_night_1k.hdr`} />
        <ToggledMap />
        <ToggledOrbitControls />
      </Canvas>
      <div
        dir="rtl"
        style={{
          position: 'fixed',
          top: 14,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 20,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 14px',
          borderRadius: 14,
          background: 'rgba(15, 23, 42, 0.72)',
          backdropFilter: 'blur(8px)',
          color: '#f8fafc',
          fontSize: 13,
          fontWeight: 600,
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
        }}
      >
        <span>{activeMap.name}</span>
        <span style={{ opacity: 0.45 }}>|</span>
        <span style={{ color: '#38bdf8' }}>
          اللفة {currentLap} / {totalLaps}
        </span>
        <span style={{ opacity: 0.45 }}>|</span>
        {maps.map((m, idx) => (
          <button
            key={m.id}
            type="button"
            onClick={() => selectMap(idx)}
            style={{
              padding: '4px 9px',
              borderRadius: 8,
              border: 'none',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
              background: idx === currentMapIndex ? '#38bdf8' : 'rgba(255, 255, 255, 0.12)',
              color: idx === currentMapIndex ? '#0f172a' : '#f8fafc',
            }}
          >
            {idx + 1}
          </button>
        ))}
      </div>
      <MobileHud />
      <Clock />
      <ToggledEditor />
      <ToggledFinished />
      <Help />
      <Speed />
      <ToggledStats />
      <ToggledCheckpoint />
      <LeaderBoard />
      <PickColor />
      <HideMouse />
      <Keyboard />
    </Intro>
  )
}
