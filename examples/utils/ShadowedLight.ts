import * as THREE from 'three'

export interface ShadowedLightOptions {
  x?: number
  y?: number
  z?: number
  width?: number
  near?: number
  far?: number
  bias?: number
  resolution?: number
  color?: THREE.ColorRepresentation
  intensity?: number
  useHelpers?: boolean
  castShadow?: boolean
}

export interface ShadowedLightResult {
  light: THREE.DirectionalLight
  helpers: THREE.Group
}

export default function ShadowedLight(
  options: ShadowedLightOptions = {},
): ShadowedLightResult {
  const x = options.x ?? 2
  const y = options.y ?? 10
  const z = options.z ?? -2
  const width = options.width ?? 10
  const near = options.near ?? 0.1
  const far = options.far ?? 30
  const bias = options.bias ?? 0
  const resolution = options.resolution ?? 2048
  const color = options.color ?? 0xffffff
  const intensity = options.intensity ?? 1
  const useHelpers = options.useHelpers ?? false
  const castShadow = options.castShadow ?? true

  const light = new THREE.DirectionalLight(color, intensity)

  light.position.set(x, y, z)
  light.castShadow = castShadow

  const d = width / 2

  light.shadow.camera.left = -d
  light.shadow.camera.right = d
  light.shadow.camera.top = d
  light.shadow.camera.bottom = -d
  light.shadow.camera.near = near
  light.shadow.camera.far = far
  light.shadow.mapSize.width = resolution
  light.shadow.mapSize.height = resolution
  light.shadow.bias = bias

  const helpers = new THREE.Group()

  if (useHelpers) {
    const lightHelper = new THREE.DirectionalLightHelper(light, 5)
    const cameraHelper = new THREE.CameraHelper(light.shadow.camera)

    helpers.add(lightHelper, cameraHelper)
  }

  return { light, helpers }
}
