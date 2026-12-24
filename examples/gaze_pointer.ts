import * as THREE from 'three'
import {
  Block,
  GazePointer,
  InteractionManager,
  Text,
} from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

interface DeviceOrientationEventConstructorWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

interface ScreenOrientationWithLock {
  angle?: number
  lock?: (orientation: string) => Promise<void>
}

interface GazeButtonOptions {
  label: string
  baseColor: number
  onClick: () => void
}

const ZEE = new THREE.Vector3(0, 0, 1)
const Q_NEG_HALF_PI_X = new THREE.Quaternion(
  -Math.sqrt(0.5),
  0,
  0,
  Math.sqrt(0.5),
)
const Q_SCREEN = new THREE.Quaternion()
const DEV_EULER = new THREE.Euler()
const RENDERER_SIZE = new THREE.Vector2()

window.addEventListener('load', init)

function createCustomReticleSprite(): THREE.Sprite {
  const canvas = document.createElement('canvas')

  canvas.width = 128
  canvas.height = 128

  const ctx = canvas.getContext('2d')

  if (ctx) {
    ctx.strokeStyle = '#38bdf8'
    ctx.lineWidth = 10
    ctx.beginPath()
    ctx.arc(64, 64, 44, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#f8fafc'
    ctx.beginPath()
    ctx.arc(64, 64, 12, 0, Math.PI * 2)
    ctx.fill()
  }

  const texture = new THREE.CanvasTexture(canvas)
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, depthTest: false }),
  )

  sprite.scale.set(0.08, 0.08, 1)
  sprite.renderOrder = 999

  return sprite
}

function getScreenOrientationRad(): number {
  const orientation = window.screen?.orientation as
    | ScreenOrientationWithLock
    | undefined
  const angle = orientation?.angle ?? 0

  return THREE.MathUtils.degToRad(angle)
}

function init(): void {
  const { scene, camera, renderer, controls, room, start } = createDemoScene({
    backgroundColor: 0x1e293b,
    fov: 75,
    cameraPosition: [0, 1.5, 0.2],
    controlsTarget: [0, 1.35, -2],
    outputColorSpace: THREE.SRGBColorSpace,
    enableVR: false,
    autoRender: false,
  })

  controls.enableDamping = true

  if (room && room.material instanceof THREE.LineBasicMaterial) {
    room.material.color.setHex(0x475569)
  }

  const stereoCamera = new THREE.StereoCamera()

  let ipd = 0.064

  stereoCamera.aspect = 0.5
  stereoCamera.eyeSep = ipd

  let clickCount = 0
  let useCustomReticle = false
  let stereoEnabled = false
  let gyroEnabled = false
  let screenOrientation = 0
  let alphaOffset = 0
  let lastAlpha = 0
  let deviceOrientation: DeviceOrientationEvent | null = null
  let gaze: GazePointer | null = null

  const syncCameraAspect = (): void => {
    const w = window.innerWidth
    const h = window.innerHeight

    camera.aspect = stereoEnabled ? w / 2 / h : w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
  }

  window.addEventListener('resize', syncCameraAspect)

  const onDeviceOrientation = (event: DeviceOrientationEvent): void => {
    if (event.alpha === null && event.beta === null && event.gamma === null) {
      return
    }

    deviceOrientation = event
  }

  const onScreenOrientationChange = (): void => {
    screenOrientation = getScreenOrientationRad()
  }

  const applyGyroToCamera = (): void => {
    if (!deviceOrientation) {
      return
    }

    const alpha = THREE.MathUtils.degToRad(deviceOrientation.alpha ?? 0)
    const beta = THREE.MathUtils.degToRad(deviceOrientation.beta ?? 0)
    const gamma = THREE.MathUtils.degToRad(deviceOrientation.gamma ?? 0)

    lastAlpha = alpha

    DEV_EULER.set(beta, alpha + alphaOffset, -gamma, 'YXZ')
    camera.quaternion.setFromEuler(DEV_EULER)
    camera.quaternion.multiply(Q_NEG_HALF_PI_X)
    camera.quaternion.multiply(
      Q_SCREEN.setFromAxisAngle(ZEE, -screenOrientation),
    )
    camera.updateMatrixWorld()
  }

  const recenterView = (): void => {
    alphaOffset = -lastAlpha
  }

  const enableGyro = async (): Promise<boolean> => {
    if (typeof DeviceOrientationEvent === 'undefined') {
      return false
    }

    const eventCtor = DeviceOrientationEvent as unknown as
      DeviceOrientationEventConstructorWithPermission

    if (typeof eventCtor.requestPermission === 'function') {
      try {
        const state = await eventCtor.requestPermission()

        if (state !== 'granted') {
          return false
        }
      } catch {
        return false
      }
    }

    if (!gyroEnabled) {
      screenOrientation = getScreenOrientationRad()
      window.addEventListener('deviceorientation', onDeviceOrientation)
      window.addEventListener('orientationchange', onScreenOrientationChange)
      gyroEnabled = true
    }

    return true
  }

  const disableGyro = (): void => {
    if (!gyroEnabled) {
      return
    }

    window.removeEventListener('deviceorientation', onDeviceOrientation)
    window.removeEventListener('orientationchange', onScreenOrientationChange)
    gyroEnabled = false
    deviceOrientation = null
  }

  const dividerEl = document.createElement('div')

  Object.assign(dividerEl.style, {
    position: 'fixed',
    top: '0',
    bottom: '0',
    left: '50%',
    width: '2px',
    marginLeft: '-1px',
    background: 'rgba(255,255,255,0.25)',
    pointerEvents: 'none',
    display: 'none',
    zIndex: '10',
  })
  document.body.appendChild(dividerEl)

  const setStereoMode = (enabled: boolean): void => {
    stereoEnabled = enabled
    dividerEl.style.display = enabled ? 'block' : 'none'
    controls.enabled = !enabled && !gyroEnabled
    syncCameraAspect()
  }

  const enterAnalogVR = async (): Promise<void> => {
    await enableGyro()
    setStereoMode(true)
    recenterView()

    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen()
      }
    } catch {
      // Fullscreen can be blocked by browser policy
    }

    try {
      const orientation = screen.orientation as
        | ScreenOrientationWithLock
        | undefined

      if (orientation?.lock) {
        await orientation.lock('landscape')
      }
    } catch {
      // Orientation lock is not supported on all devices
    }
  }

  const exitAnalogVR = (): void => {
    setStereoMode(false)
    disableGyro()

    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {})
    }
  }

  const createHud = (): void => {
    const bar = document.createElement('div')

    Object.assign(bar.style, {
      position: 'fixed',
      bottom: '12px',
      left: '50%',
      transform: 'translateX(-50%)',
      display: 'flex',
      gap: '8px',
      alignItems: 'center',
      padding: '8px 12px',
      background: 'rgba(15, 23, 42, 0.85)',
      color: '#f8fafc',
      borderRadius: '10px',
      fontFamily: 'system-ui, sans-serif',
      fontSize: '13px',
      zIndex: '20',
    })

    const makeHudBtn = (
      text: string,
      onClick: () => void,
    ): HTMLButtonElement => {
      const btn = document.createElement('button')

      btn.textContent = text
      Object.assign(btn.style, {
        padding: '6px 10px',
        border: '1px solid #475569',
        borderRadius: '6px',
        background: '#1e293b',
        color: '#f8fafc',
        cursor: 'pointer',
        fontSize: '12px',
      })
      btn.addEventListener('pointerdown', (e) => e.stopPropagation())
      btn.addEventListener('pointerup', (e) => e.stopPropagation())
      btn.addEventListener('click', (e) => {
        e.stopPropagation()
        onClick()
      })

      return btn
    }

    const vrBtn = makeHudBtn('Entrar VR Analogico', () => {
      if (stereoEnabled) {
        exitAnalogVR()
        vrBtn.textContent = 'Entrar VR Analogico'
      } else {
        void enterAnalogVR()
        vrBtn.textContent = 'Salir VR'
      }
    })

    const ipdLabel = document.createElement('span')

    const updateIpdLabel = (): void => {
      ipdLabel.textContent = `IPD: ${Math.round(ipd * 1000)}mm`
      stereoCamera.eyeSep = ipd
    }

    const ipdMinus = makeHudBtn('-', () => {
      ipd = Math.max(0.05, +(ipd - 0.002).toFixed(3))
      updateIpdLabel()
    })

    const ipdPlus = makeHudBtn('+', () => {
      ipd = Math.min(0.08, +(ipd + 0.002).toFixed(3))
      updateIpdLabel()
    })

    const recenterBtn = makeHudBtn('Centrar', () => recenterView())

    updateIpdLabel()
    bar.append(vrBtn, ipdMinus, ipdLabel, ipdPlus, recenterBtn)
    document.body.appendChild(bar)
  }

  scene.add(new THREE.HemisphereLight(0xe2e8f0, 0x334155, 1.2))

  const dirLight = new THREE.DirectionalLight(0xffffff, 1)

  dirLight.position.set(2, 4, 2)
  scene.add(dirLight)

  const targetMaterial = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    flatShading: true,
  })
  const targetMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.24, 1),
    targetMaterial,
  )

  targetMesh.position.set(0, 1.95, -2)
  scene.add(targetMesh)

  const interaction = new InteractionManager({ camera })
  const customReticle = createCustomReticleSprite()

  const createGazeInstance = (): void => {
    if (gaze) {
      if (gaze.reticle) {
        scene.remove(gaze.reticle)
      }

      gaze.dispose()
    }

    gaze = new GazePointer({
      camera,
      interaction,
      domElement: renderer.domElement,
      dwellTime: 1.5,
      reticle: useCustomReticle
        ? {
          reticleMesh: customReticle,
          hoverScale: 1.25,
          distance: 1.2,
          surfaceOffset: 0.8,
        }
        : {
          color: 0xffffff,
          hoverColor: 0x38bdf8,
          hoverScale: 1.25,
          radius: 0.01,
          distance: 1.2,
          surfaceOffset: 0.8,
        },
    })

    if (gaze.reticle) {
      scene.add(gaze.reticle)
    }
  }

  createGazeInstance()
  createHud()

  const makeButton = (options: GazeButtonOptions): Block => {
    const { label, baseColor, onClick } = options

    const btn = new Block({
      width: 0.42,
      height: 0.14,
      justifyContent: 'center',
      offset: 0.025,
      margin: 0.02,
      borderRadius: 0.04,
    })

    btn.add(new Text({ content: label, fontSize: 0.045 }))

    btn.setupState({
      state: 'idle',
      attributes: {
        offset: 0.025,
        backgroundColor: new THREE.Color(baseColor),
        backgroundOpacity: 0.85,
      },
      transition: { duration: 0.12 },
    })

    btn.setupState({
      state: 'hovered',
      attributes: {
        offset: 0.04,
        backgroundColor: new THREE.Color(baseColor).offsetHSL(0, 0, 0.12),
        backgroundOpacity: 1,
      },
      transition: { duration: 0.12 },
    })

    btn.setupState({
      state: 'selected',
      attributes: {
        offset: 0.01,
        backgroundColor: new THREE.Color(0x0f172a),
        backgroundOpacity: 1,
      },
      transition: { duration: 0.06 },
    })

    btn.setState('idle')

    interaction.add(btn, {
      onClick: () => {
        clickCount += 1
        onClick()
      },
    })

    return btn
  }

  const panel = new Block({
    ...ROBOTO_FONT,
    width: 1.55,
    height: 0.72,
    padding: 0.05,
    borderRadius: 0.08,
    backgroundColor: new THREE.Color(0x0f172a),
    backgroundOpacity: 0.85,
    contentDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'center',
  })

  panel.position.set(0, 1.15, -2)

  const header = new Block({
    width: 1.4,
    height: 0.16,
    backgroundOpacity: 0,
    justifyContent: 'center',
    alignItems: 'center',
  })

  header.add(
    new Text({
      content: 'Gaze Pointer - VR Analogico\nBoton capacitivo o mira 1.5s',
      fontSize: 0.05,
    }),
  )
  panel.add(header)

  const row = new Block({
    width: 1.4,
    height: 0.18,
    contentDirection: 'row',
    backgroundOpacity: 0,
    justifyContent: 'center',
    alignItems: 'center',
  })

  const statusText = new Text({
    content: 'Clicks: 0 | Ultimo: -',
    fontSize: 0.042,
    fontColor: new THREE.Color(0x94a3b8),
  })

  const updateStatus = (label: string): void => {
    statusText.set({ content: `Clicks: ${clickCount} | Ultimo: ${label}` })
  }

  row.add(
    makeButton({
      label: 'Cyan',
      baseColor: 0x0284c7,
      onClick: () => {
        targetMaterial.color.set(0x38bdf8)
        updateStatus('Cyan')
      },
    }),
    makeButton({
      label: 'Verde',
      baseColor: 0x059669,
      onClick: () => {
        targetMaterial.color.set(0x34d399)
        updateStatus('Verde')
      },
    }),
    makeButton({
      label: 'Ambar',
      baseColor: 0xd97706,
      onClick: () => {
        targetMaterial.color.set(0xfbbf24)
        updateStatus('Ambar')
      },
    }),
  )

  panel.add(row)

  panel.add(
    makeButton({
      label: 'Cambiar reticula',
      baseColor: 0x475569,
      onClick: () => {
        useCustomReticle = !useCustomReticle
        createGazeInstance()
        updateStatus(useCustomReticle ? 'Custom' : 'Default')
      },
    }),
  )

  const footer = new Block({
    width: 1.4,
    height: 0.09,
    backgroundOpacity: 0,
    justifyContent: 'center',
    alignItems: 'center',
  })

  footer.add(statusText)
  panel.add(footer)
  scene.add(panel)

  const renderStereo = (): void => {
    renderer.getSize(RENDERER_SIZE)

    const halfW = RENDERER_SIZE.x / 2
    const h = RENDERER_SIZE.y

    stereoCamera.eyeSep = ipd
    stereoCamera.aspect = 0.5
    stereoCamera.update(camera)

    renderer.setScissorTest(true)

    renderer.setScissor(0, 0, halfW, h)
    renderer.setViewport(0, 0, halfW, h)
    renderer.render(scene, stereoCamera.cameraL)

    renderer.setScissor(halfW, 0, halfW, h)
    renderer.setViewport(halfW, 0, halfW, h)
    renderer.render(scene, stereoCamera.cameraR)

    renderer.setScissorTest(false)
  }

  start({
    beforeRender: () => {
      if (gyroEnabled && deviceOrientation) {
        applyGyroToCamera()
      }

      targetMesh.rotation.y += 0.01
      targetMesh.rotation.x += 0.005
    },
    afterRender: () => {
      gaze?.update()

      if (stereoEnabled) {
        renderStereo()
      } else {
        renderer.setViewport(0, 0, window.innerWidth, window.innerHeight)
        renderer.render(scene, camera)
      }
    },
  })
}
