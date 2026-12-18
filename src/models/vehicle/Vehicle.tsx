import { Euler, MathUtils, Quaternion, Vector3 } from 'three'
import { useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useRaycastVehicle } from '@react-three/cannon'

import type { PropsWithChildren } from 'react'
import type { BoxProps, RaycastVehicleProps, WheelInfoOptions } from '@react-three/cannon'

import { AccelerateAudio, BoostAudio, Boost, BrakeAudio, Dust, EngineAudio, HonkAudio, Skid } from '../../effects'
import { getState, mutation, useStore } from '../../store'
import { useToggle } from '../../useToggle'
import { Chassis } from './Chassis'
import { Wheel } from './Wheel'

import type { Camera, Controls, WheelInfo } from '../../store'

const { lerp } = MathUtils
const v = new Vector3()
const upVec = new Vector3()
const worldPos = new Vector3()
const worldQuat = new Quaternion()
const uprightEuler = new Euler(0, 0, 0, 'YXZ')

type VehicleProps = PropsWithChildren<Pick<BoxProps, 'angularVelocity' | 'position' | 'rotation'>>
type DerivedWheelInfo = WheelInfo & Required<Pick<WheelInfoOptions, 'chassisConnectionPointLocal' | 'isFrontWheel'>>

export function Vehicle({ angularVelocity, children, position, rotation }: VehicleProps) {
  const defaultCamera = useThree((state) => state.camera)
  const [chassisBody, vehicleConfig, wheelInfo, wheels, shieldActive] = useStore((s) => [
    s.chassisBody,
    s.vehicleConfig,
    s.wheelInfo,
    s.wheels,
    s.shieldActive,
  ])
  const { back, force, front, height, maxBrake, steer, maxSpeed, width } = vehicleConfig
  const flippedTime = useRef(0)

  const wheelInfos = wheels.map((_, index): DerivedWheelInfo => {
    const length = index < 2 ? front : back
    const sideMulti = index % 2 ? 0.5 : -0.5
    return {
      ...wheelInfo,
      chassisConnectionPointLocal: [width * sideMulti, height, length],
      isFrontWheel: Boolean(index % 2),
    }
  })

  const raycast: RaycastVehicleProps = {
    chassisBody,
    wheels,
    wheelInfos,
  }

  const [, api] = useRaycastVehicle(() => raycast, null, [wheelInfo])

  useLayoutEffect(() => api.sliding.subscribe((sliding) => (mutation.sliding = sliding)), [api])

  let camera: Camera
  let editor: boolean
  let controls: Controls
  let engineValue = 0
  let i = 0
  let isBoosting = false
  let speed = 0
  let steeringValue = 0
  let swaySpeed = 0
  let swayTarget = 0
  let swayValue = 0

  useFrame((state, delta) => {
    const storeState = getState()
    camera = storeState.camera
    editor = storeState.editor
    controls = storeState.controls
    speed = mutation.speed

    const chassis = chassisBody.current
    if (chassis && !editor) {
      chassis.getWorldQuaternion(worldQuat)
      upVec.set(0, 1, 0).applyQuaternion(worldQuat)

      if (upVec.y < 0.35) {
        flippedTime.current += delta
        if (flippedTime.current >= 1.2) {
          chassis.getWorldPosition(worldPos)
          uprightEuler.setFromQuaternion(worldQuat, 'YXZ')
          const chassisApi = (chassis as unknown as {
            api?: {
              position: { set: (x: number, y: number, z: number) => void }
              rotation: { set: (x: number, y: number, z: number) => void }
              velocity: { set: (x: number, y: number, z: number) => void }
              angularVelocity: { set: (x: number, y: number, z: number) => void }
            }
          }).api

          if (chassisApi) {
            chassisApi.position.set(worldPos.x, worldPos.y + 1.2, worldPos.z)
            chassisApi.rotation.set(0, uprightEuler.y, 0)
            chassisApi.velocity.set(0, 0, 0)
            chassisApi.angularVelocity.set(0, 0, 0)
          }
          flippedTime.current = 0
        }
      } else {
        flippedTime.current = 0
      }
    }

    const isNitroItem = storeState.nitroActive
    isBoosting = (controls.boost && mutation.boost > 0) || isNitroItem

    if (controls.boost && mutation.boost > 0) {
      mutation.boost = Math.max(mutation.boost - 1, 0)
    }

    const forwardInput = controls.forward || mutation.touchThrottle > 0
    const backwardInput = controls.backward || mutation.touchThrottle < 0
    const boostMultiplier = isNitroItem ? 1.85 : isBoosting ? 1.5 : 1
    const currentMaxSpeed = isNitroItem ? maxSpeed * 1.4 : maxSpeed

    engineValue = lerp(
      engineValue,
      forwardInput || backwardInput ? force * (forwardInput && !backwardInput ? -boostMultiplier : 1) : 0,
      delta * 20,
    )

    let targetSteer = 0
    if (Math.abs(mutation.touchSteer) > 0.01) {
      targetSteer = -mutation.touchSteer * steer
    } else if (controls.left || controls.right) {
      targetSteer = steer * (controls.left && !controls.right ? 1 : -1)
    }

    steeringValue = lerp(steeringValue, targetSteer, delta * 20)
    for (i = 2; i < 4; i++) api.applyEngineForce(speed < currentMaxSpeed ? engineValue : 0, i)
    for (i = 0; i < 2; i++) api.setSteeringValue(steeringValue, i)
    for (i = 2; i < 4; i++) api.setBrake(controls.brake ? (forwardInput ? maxBrake / 1.5 : maxBrake) : 0, i)

    if (!editor) {
      if (camera === 'FIRST_PERSON') {
        v.set(0.3 + (Math.sin(-steeringValue) * speed) / 30, 0.4, -0.1)
      } else if (camera === 'DEFAULT') {
        v.set((Math.sin(steeringValue) * speed) / 2.5, 1.25 + (engineValue / 1000) * -0.5, -5 - speed / 15 + (controls.brake ? 1 : 0))
      }

      defaultCamera.position.lerp(v, delta)

      defaultCamera.rotation.z = lerp(
        defaultCamera.rotation.z,
        (camera !== 'BIRD_EYE' ? 0 : Math.PI) + (-steeringValue * speed) / (camera === 'DEFAULT' ? 40 : 60),
        delta,
      )
    }

    chassisBody.current!.children[0].rotation.z = MathUtils.lerp(chassisBody.current!.children[0].rotation.z, (-steeringValue * speed) / 200, delta * 4)

    swaySpeed = isBoosting ? 60 : 30
    swayTarget = isBoosting ? (speed / maxSpeed) * 8 : (speed / maxSpeed) * 2
    swayValue = isBoosting ? (speed / maxSpeed + 0.25) * 30 : MathUtils.lerp(swayValue, swayTarget, delta * (isBoosting ? 10 : 20))
    defaultCamera.rotation.z += (Math.sin(state.clock.elapsedTime * swaySpeed * 0.9) / 1000) * swayValue
    defaultCamera.rotation.x += (Math.sin(state.clock.elapsedTime * swaySpeed) / 1000) * swayValue

    chassisBody.current!.children[0].rotation.x = (Math.sin(state.clock.getElapsedTime() * 20) * (speed / maxSpeed)) / 100
    chassisBody.current!.children[0].rotation.z = (Math.cos(state.clock.getElapsedTime() * 20) * (speed / maxSpeed)) / 100
  })

  const ToggledAccelerateAudio = useToggle(AccelerateAudio, ['ready', 'sound'])
  const ToggledEngineAudio = useToggle(EngineAudio, ['ready', 'sound'])

  return (
    <group>
      <Chassis ref={chassisBody} {...{ angularVelocity, position, rotation }}>
        <ToggledAccelerateAudio />
        <BoostAudio />
        <BrakeAudio />
        <ToggledEngineAudio />
        <HonkAudio />
        <Boost />
        {shieldActive && (
          <mesh>
            <sphereGeometry args={[2.3, 24, 24]} />
            <meshStandardMaterial color="#00e5ff" emissive="#00b8d4" emissiveIntensity={1.5} transparent opacity={0.35} />
          </mesh>
        )}
        {children}
      </Chassis>
      <>
        {wheels.map((wheel, index) => (
          <Wheel ref={wheel} leftSide={!(index % 2)} key={index} />
        ))}
      </>
      <Dust />
      <Skid />
    </group>
  )
}
