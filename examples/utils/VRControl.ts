import * as THREE from 'three'
import { XRControllerModelFactory } from 'three/examples/jsm/webxr/XRControllerModelFactory.js'

interface ControllerEntry {
  controller: THREE.XRTargetRaySpace
  ray: THREE.Mesh
  point: THREE.Sprite
}

export interface VRControlInstance {
  controllers: THREE.XRTargetRaySpace[]
  controllerGrips: THREE.XRGripSpace[]
  setFromController: (controllerID: number, ray: THREE.Ray) => void
  setPointerAt: (controllerID: number, vec: THREE.Vector3) => void
}

const RAY_UV_LOOKUP: ReadonlyArray<readonly [number, number]> = [
  [1, 1],
  [0, 0],
  [1, 1],
  [0, 0],
  [0, 0],
  [1, 1],
  [0, 0],
  [1, 1],
  [0, 0],
  [0, 0],
  [1, 1],
  [1, 1],
  [1, 1],
  [1, 1],
  [0, 0],
  [0, 0],
]

function generateRayTexture(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')

  canvas.width = 64
  canvas.height = 64

  const ctx = canvas.getContext('2d')

  if (ctx) {
    const gradient = ctx.createLinearGradient(0, 0, 64, 0)

    gradient.addColorStop(0, 'black')
    gradient.addColorStop(1, 'white')

    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 64, 64)
  }

  return canvas
}

function generatePointerTexture(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')

  canvas.width = 64
  canvas.height = 64

  const ctx = canvas.getContext('2d')

  if (ctx) {
    ctx.beginPath()
    ctx.arc(32, 32, 29, 0, 2 * Math.PI)
    ctx.lineWidth = 5
    ctx.stroke()
    ctx.fillStyle = 'white'
    ctx.fill()
  }

  return canvas
}

export default function VRControl(
  renderer: THREE.WebGLRenderer,
): VRControlInstance {
  const controllers: THREE.XRTargetRaySpace[] = []
  const controllerGrips: THREE.XRGripSpace[] = []
  const entries: ControllerEntry[] = []
  const controllerModelFactory = new XRControllerModelFactory()

  const material = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    alphaMap: new THREE.CanvasTexture(generateRayTexture()),
    transparent: true,
  })

  const geometry = new THREE.BoxGeometry(0.004, 0.004, 0.35)

  geometry.translate(0, 0, -0.15)

  const uvAttribute = geometry.attributes.uv

  for (let i = 0; i < uvAttribute.count; i++) {
    const [u, v] = RAY_UV_LOOKUP[i] ?? [0, 0]

    uvAttribute.setXY(i, u, v)
  }

  const linesHelper = new THREE.Mesh(geometry, material)

  linesHelper.renderOrder = Infinity

  const spriteMaterial = new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(generatePointerTexture()),
    sizeAttenuation: false,
    depthTest: false,
  })

  const pointer = new THREE.Sprite(spriteMaterial)

  pointer.scale.set(0.015, 0.015, 1)
  pointer.renderOrder = Infinity

  const controller1 = renderer.xr.getController(0)
  const controller2 = renderer.xr.getController(1)

  controller1.name = 'controller-right'
  controller2.name = 'controller-left'

  const controllerGrip1 = renderer.xr.getControllerGrip(0)
  const controllerGrip2 = renderer.xr.getControllerGrip(1)

  controllers.push(controller1, controller2)
  controllerGrips.push(controllerGrip1, controllerGrip2)

  for (const controller of controllers) {
    const ray = linesHelper.clone()
    const point = pointer.clone()

    controller.add(ray, point)
    entries.push({ controller, ray, point })
  }

  for (const controllerGrip of controllerGrips) {
    controllerGrip.add(
      controllerModelFactory.createControllerModel(controllerGrip),
    )
  }

  const dummyMatrix = new THREE.Matrix4()

  const setFromController = (controllerID: number, ray: THREE.Ray): void => {
    const entry = entries[controllerID]

    if (!entry) {
      return
    }

    dummyMatrix.identity().extractRotation(entry.controller.matrixWorld)
    ray.origin.setFromMatrixPosition(entry.controller.matrixWorld)
    ray.direction.set(0, 0, -1).applyMatrix4(dummyMatrix)
  }

  const setPointerAt = (controllerID: number, vec: THREE.Vector3): void => {
    const entry = entries[controllerID]

    if (!entry) {
      return
    }

    const localVec = entry.controller.worldToLocal(vec.clone())

    entry.point.position.copy(localVec)
    entry.point.visible = true
  }

  return {
    controllers,
    controllerGrips,
    setFromController,
    setPointerAt,
  }
}
