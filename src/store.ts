import { createRef } from 'react'
import create from 'zustand'
import shallow from 'zustand/shallow'
import type { RefObject } from 'react'
import type { PublicApi, WheelInfoOptions } from '@react-three/cannon'
import type { Session } from '@supabase/supabase-js'
import type { Group } from 'three'
import type { GetState, SetState, StateSelector } from 'zustand'

import { keys } from './keys'

export const angularVelocity = [0, 0.5, 0] as const
export const cameras = ['DEFAULT', 'FIRST_PERSON', 'BIRD_EYE'] as const

export const dpr = 1.5 as const
export const levelLayer = 1 as const
export const maxBoost = 100 as const
export const position = [-110, 0.75, 220] as const
export const rotation = [0, Math.PI / 2 + 0.35, 0] as const

export type WeaponType = 'MISSILE' | 'NITRO' | 'SHIELD' | 'MINE' | null

export interface MapConfig {
  id: string
  name: string
  level: number
  laps: number
  fogColor: string
  ambientIntensity: number
}

export const maps: MapConfig[] = [
  { id: 'valley', name: 'الوادي السريع', level: 1, laps: 3, fogColor: '#dce8f2', ambientIntensity: 0.65 },
  { id: 'sunset', name: 'طريق الغروب', level: 25, laps: 3, fogColor: '#f4c7a1', ambientIntensity: 0.55 },
  { id: 'night', name: 'سباق الليل', level: 60, laps: 4, fogColor: '#162038', ambientIntensity: 0.35 },
  { id: 'pro', name: 'حلبة المحترفين', level: 100, laps: 5, fogColor: '#c9d6e8', ambientIntensity: 0.6 },
]

export const getMapScale = (level: number) => {
  const clamped = Math.min(Math.max(level, 1), 100)
  return 1.25 + ((clamped - 1) / 99) * 0.95
}

export const vehicleConfig = {
  width: 1.7,
  height: -0.3,
  front: 1.35,
  back: -1.3,
  steer: 0.32,
  force: 1950,
  maxBrake: 65,
  maxSpeed: 95,
} as const

type VehicleConfig = typeof vehicleConfig

export type WheelInfo = Required<
  Pick<
    WheelInfoOptions,
    | 'axleLocal'
    | 'customSlidingRotationalSpeed'
    | 'directionLocal'
    | 'frictionSlip'
    | 'radius'
    | 'rollInfluence'
    | 'sideAcceleration'
    | 'suspensionRestLength'
    | 'suspensionStiffness'
    | 'useCustomSlidingRotationalSpeed'
  >
>

export const wheelInfo: WheelInfo = {
  axleLocal: [-1, 0, 0],
  customSlidingRotationalSpeed: -0.01,
  directionLocal: [0, -1, 0],
  frictionSlip: 1.5,
  radius: 0.38,
  rollInfluence: 0,
  sideAcceleration: 3,
  suspensionRestLength: 0.35,
  suspensionStiffness: 30,
  useCustomSlidingRotationalSpeed: true,
}

export const booleans = {
  binding: false,
  debug: false,
  editor: false,
  help: false,
  leaderboard: false,
  map: true,
  pickcolor: false,
  ready: false,
  shadows: true,
  stats: false,
  sound: true,
}

type Booleans = keyof typeof booleans

const exclusiveBooleans = ['help', 'leaderboard', 'pickcolor'] as const
type ExclusiveBoolean = typeof exclusiveBooleans[number]
const isExclusiveBoolean = (v: unknown): v is ExclusiveBoolean => exclusiveBooleans.includes(v as ExclusiveBoolean)

export type Camera = typeof cameras[number]

const controls = {
  backward: false,
  boost: false,
  brake: false,
  forward: false,
  honk: false,
  left: false,
  right: false,
}
export type Controls = typeof controls
type Control = keyof Controls
export const isControl = (v: PropertyKey): v is Control => Object.hasOwnProperty.call(controls, v)

export type BindableActionName = Control | ExclusiveBoolean | Extract<Booleans, 'editor' | 'map' | 'sound'> | 'camera' | 'reset'

export type ActionInputMap = Record<BindableActionName, string[]>

const actionInputMap: ActionInputMap = {
  backward: ['arrowdown', 's'],
  boost: ['shift'],
  brake: [' '],
  camera: ['c'],
  editor: ['.'],
  forward: ['arrowup', 'w', 'z'],
  help: ['i'],
  honk: ['h'],
  leaderboard: ['l'],
  left: ['arrowleft', 'a', 'q'],
  map: ['m'],
  pickcolor: ['p'],
  reset: ['r'],
  right: ['arrowright', 'd', 'e'],
  sound: ['u'],
}

type Getter = GetState<IState>
export type Setter = SetState<IState>

type BaseState = Record<Booleans, boolean>

type BooleanActions = Record<Booleans, () => void>
type ControlActions = Record<Control, (v: boolean) => void>
type TimerActions = Record<'onCheckpoint' | 'onFinish' | 'onStart', () => void>

type Actions = BooleanActions &
  ControlActions &
  TimerActions & {
    camera: () => void
    reset: () => void
    giveRandomWeapon: () => void
    useWeapon: () => void
    addCoins: (amount: number) => void
    selectMap: (index: number) => void
    nextMap: () => void
  }

export interface IState extends BaseState {
  actions: Actions
  api: PublicApi | null
  bestCheckpoint: number
  bestTimes: Record<string, number>
  camera: Camera
  chassisBody: RefObject<Group>
  checkpoint: number
  checkpointPassed: boolean
  coins: number
  color: string
  controls: Controls
  currentLap: number
  currentMapIndex: number
  currentWeapon: WeaponType
  mapScale: number
  shieldActive: boolean
  nitroActive: boolean
  totalLaps: number
  actionInputMap: ActionInputMap
  keyBindingsWithError: number[]
  dpr: number
  finished: number
  get: Getter
  level: RefObject<Group>
  session: Session | null
  set: Setter
  start: number
  vehicleConfig: VehicleConfig
  wheelInfo: WheelInfo
  wheels: [RefObject<Group>, RefObject<Group>, RefObject<Group>, RefObject<Group>]
  keyInput: string | null
}
const setExclusiveBoolean = (set: Setter, boolean: ExclusiveBoolean) => () =>
  set((state) => ({ ...exclusiveBooleans.reduce((o, key) => ({ ...o, [key]: key === boolean ? !state[boolean] : false }), state) }))

const availableWeapons: Exclude<WeaponType, null>[] = ['MISSILE', 'NITRO', 'SHIELD', 'MINE']

const initialMap = maps[0]
const initialScale = getMapScale(initialMap.level)

const useStoreImpl = create<IState>((set: SetState<IState>, get: GetState<IState>) => {
  const controlActions = keys(controls).reduce<Record<Control, (value: boolean) => void>>((o, control) => {
    o[control] = (value: boolean) => set((state) => ({ controls: { ...state.controls, [control]: value } }))
    return o
  }, {} as Record<Control, (value: boolean) => void>)

  const booleanActions = keys(booleans).reduce<Record<Booleans, () => void>>((o, boolean) => {
    o[boolean] = isExclusiveBoolean(boolean) ? setExclusiveBoolean(set, boolean) : () => set((state) => ({ ...state, [boolean]: !state[boolean] }))
    return o
  }, {} as Record<Booleans, () => void>)

  const actions: Actions = {
    ...booleanActions,
    ...controlActions,
    camera: () => set((state) => ({ camera: cameras[(cameras.indexOf(state.camera) + 1) % cameras.length] })),
    addCoins: (amount: number) => set((state) => ({ coins: state.coins + amount })),
    selectMap: (index: number) => {
      const safeIndex = ((index % maps.length) + maps.length) % maps.length
      const chosen = maps[safeIndex]
      const scale = getMapScale(chosen.level)
      set({
        currentMapIndex: safeIndex,
        mapScale: scale,
        totalLaps: chosen.laps,
        currentLap: 1,
        checkpointPassed: false,
      })
      get().actions.reset()
    },
    nextMap: () => {
      const { currentMapIndex } = get()
      get().actions.selectMap((currentMapIndex + 1) % maps.length)
    },
    giveRandomWeapon: () => {
      const { currentWeapon } = get()
      if (currentWeapon) return
      const random = availableWeapons[Math.floor(Math.random() * availableWeapons.length)]
      set({ currentWeapon: random })
    },
    useWeapon: () => {
      const { currentWeapon } = get()
      if (!currentWeapon) return

      if (currentWeapon === 'NITRO') {
        mutation.boost = maxBoost
        set({ currentWeapon: null, nitroActive: true })
        setTimeout(() => set({ nitroActive: false }), 3000)
      } else if (currentWeapon === 'SHIELD') {
        set({ currentWeapon: null, shieldActive: true })
        setTimeout(() => set({ shieldActive: false }), 5000)
      } else {
        mutation.fireEvent = currentWeapon
        set({ currentWeapon: null })
      }
    },
    onCheckpoint: () => {
      const { start } = get()
      if (start) {
        const checkpoint = Date.now() - start
        set({ checkpoint, checkpointPassed: true })
      }
    },
    onFinish: () => {
      const { bestTimes, checkpointPassed, currentLap, currentMapIndex, finished, start, totalLaps } = get()
      if (!start || finished || !checkpointPassed) return

      if (currentLap < totalLaps) {
        set({ currentLap: currentLap + 1, checkpointPassed: false })
        return
      }

      const elapsed = Math.max(Date.now() - start, 0)
      const mapId = maps[currentMapIndex].id
      const prevBest = bestTimes[mapId]
      const nextBestTimes = !prevBest || elapsed < prevBest ? { ...bestTimes, [mapId]: elapsed } : bestTimes
      set({ finished: elapsed, checkpointPassed: false, bestTimes: nextBestTimes })
    },
    onStart: () => {
      set({ finished: 0, start: Date.now(), currentLap: 1, checkpointPassed: false })
    },
    reset: () => {
      mutation.boost = maxBoost
      mutation.touchSteer = 0
      mutation.touchThrottle = 0

      set((state) => {
        const s = state.mapScale
        state.api?.angularVelocity.set(...angularVelocity)
        state.api?.position.set(position[0] * s, position[1], position[2] * s)
        state.api?.rotation.set(...rotation)
        state.api?.velocity.set(0, 0, 0)

        return {
          ...state,
          checkpointPassed: false,
          currentLap: 1,
          finished: 0,
          start: 0,
          currentWeapon: null,
          shieldActive: false,
          nitroActive: false,
        }
      })
    },
  }

  return {
    ...booleans,
    actionInputMap,
    actions,
    api: null,
    bestCheckpoint: 0,
    bestTimes: {},
    camera: cameras[0],
    chassisBody: createRef<Group>(),
    checkpoint: 0,
    checkpointPassed: false,
    coins: 0,
    color: '#FF3B30',
    controls,
    currentLap: 1,
    currentMapIndex: 0,
    currentWeapon: null,
    mapScale: initialScale,
    shieldActive: false,
    nitroActive: false,
    totalLaps: initialMap.laps,
    keyBindingsWithError: [],
    dpr,
    finished: 0,
    get,
    keyInput: null,
    level: createRef<Group>(),
    session: null,
    set,
    start: 0,
    vehicleConfig,
    wheelInfo,
    wheels: [createRef<Group>(), createRef<Group>(), createRef<Group>(), createRef<Group>()],
  }
})

interface Mutation {
  boost: number
  rpmTarget: number
  sliding: boolean
  speed: number
  velocity: [number, number, number]
  touchSteer: number
  touchThrottle: number
  fireEvent: WeaponType
}

export const mutation: Mutation = {
  boost: maxBoost,
  rpmTarget: 0,
  sliding: false,
  speed: 0,
  velocity:,
  touchSteer: 0,
  touchThrottle: 0,
  fireEvent: null,
}

const useStore = <T>(sel: StateSelector<IState, T>) => useStoreImpl(sel, shallow)
Object.assign(useStore, useStoreImpl)

const { getState, setState } = useStoreImpl

export { getState, setState, useStore }
