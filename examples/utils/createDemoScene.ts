import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { BoxLineGeometry } from 'three/examples/jsm/geometries/BoxLineGeometry.js'
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js'
import { update } from 'three-vr-ui'

export interface DemoSceneOptions {
  backgroundColor?: THREE.ColorRepresentation
  fov?: number
  near?: number
  far?: number
  cameraPosition?: readonly [number, number, number]
  controlsTarget?: readonly [number, number, number]
  antialias?: boolean
  outputColorSpace?: THREE.ColorSpace
  enableVR?: boolean
  showRoom?: boolean
  roomSize?: readonly [number, number, number]
  roomSegments?: readonly [number, number, number]
  autoUpdateUI?: boolean
  autoRender?: boolean
}

export interface DemoLoopCallbacks {
  beforeRender?: (deltaSeconds: number) => void
  afterRender?: (deltaSeconds: number) => void
}

export interface DemoSceneContext {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  renderer: THREE.WebGLRenderer
  controls: OrbitControls
  room: THREE.LineSegments | null
  start: (callbacks?: DemoLoopCallbacks) => void
}

export function createDemoScene(
  options: DemoSceneOptions = {},
): DemoSceneContext {
  const {
    backgroundColor = 0x505050,
    fov = 60,
    near = 0.1,
    far = 100,
    cameraPosition = [0, 1.6, 0],
    controlsTarget = [0, 1, -1.8],
    antialias = true,
    outputColorSpace,
    enableVR = true,
    showRoom = true,
    roomSize = [6, 6, 6],
    roomSegments = [10, 10, 10],
    autoUpdateUI = true,
    autoRender = true,
  } = options

  const width = window.innerWidth
  const height = window.innerHeight

  const scene = new THREE.Scene()

  scene.background = new THREE.Color(backgroundColor)

  const camera = new THREE.PerspectiveCamera(fov, width / height, near, far)

  camera.position.set(cameraPosition[0], cameraPosition[1], cameraPosition[2])

  const renderer = new THREE.WebGLRenderer({ antialias })

  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.setSize(width, height)

  if (outputColorSpace) {
    renderer.outputColorSpace = outputColorSpace
  }

  if (enableVR) {
    renderer.xr.enabled = true
    document.body.appendChild(VRButton.createButton(renderer))
  }

  document.body.appendChild(renderer.domElement)

  const controls = new OrbitControls(camera, renderer.domElement)

  controls.target.set(controlsTarget[0], controlsTarget[1], controlsTarget[2])
  controls.update()

  let room: THREE.LineSegments | null = null

  if (showRoom) {
    const [rw, rh, rd] = roomSize
    const [sw, sh, sd] = roomSegments

    room = new THREE.LineSegments(
      new BoxLineGeometry(rw, rh, rd, sw, sh, sd).translate(0, rh / 2, 0),
      new THREE.LineBasicMaterial({ color: 0x808080 }),
    )
    scene.add(room)
  }

  const onWindowResize = (): void => {
    camera.aspect = window.innerWidth / window.innerHeight
    camera.updateProjectionMatrix()
    renderer.setSize(window.innerWidth, window.innerHeight)
  }

  window.addEventListener('resize', onWindowResize)

  const clock = new THREE.Clock()

  const start = (callbacks: DemoLoopCallbacks = {}): void => {
    renderer.setAnimationLoop(() => {
      const delta = clock.getDelta()

      if (autoUpdateUI) {
        update()
      }

      controls.update()
      callbacks.beforeRender?.(delta)

      if (autoRender) {
        renderer.render(scene, camera)
      }

      callbacks.afterRender?.(delta)
    })
  }

  return {
    scene,
    camera,
    renderer,
    controls,
    room,
    start,
  }
}
