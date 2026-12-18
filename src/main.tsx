import { createRoot } from 'react-dom/client'
import { useGLTF, useTexture } from '@react-three/drei'
import 'inter-ui'
import './styles.css'
import { App } from './App'

useTexture.preload('/racing-game/textures/heightmap_1024.png')
useGLTF.preload('/racing-game/models/track-draco.glb')
useGLTF.preload('/racing-game/models/chassis-draco.glb')
useGLTF.preload('/racing-game/models/wheel-draco.glb')

createRoot(document.getElementById('root')!).render(<App />)
