import * as THREE from 'three'
import { Block, Text } from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

interface AntialiasingPanelOptions {
  scene: THREE.Scene
  x: number
  supersample: boolean
}

window.addEventListener('load', init)

function makeTextPanel(options: AntialiasingPanelOptions): Block {
  const { scene, x, supersample } = options

  const textContent = `
  fontSupersampling: ${supersample}

  three-vr-ui uses rotated-grid-super-sampling (RGSS) to smooth out the rendering of small characters on low res displays.

  This is especially important in VR. However you can improve performance slightly by disabling it, especially if you only render big texts.`

  const container = new Block({
    width: 1,
    height: 0.9,
    padding: 0.05,
    borderRadius: 0.05,
    justifyContent: 'center',
    alignItems: 'start',
    ...ROBOTO_FONT,
    fontColor: new THREE.Color(0xffffff),
    backgroundOpacity: 1,
    backgroundColor: new THREE.Color(0x000000),
    fontSupersampling: supersample,
  })

  scene.add(container)
  container.position.set(x, 1.5, -4)

  container.add(
    new Text({
      content: textContent,
      fontKerning: 'normal',
      fontSize: 0.045,
    }),
  )

  return container
}

function init(): void {
  const { scene, controls, start } = createDemoScene({
    far: 500,
    cameraPosition: [0, 1.5, 0],
    controlsTarget: [0, 1.5, -4],
    roomSize: [6, 6, 12],
    roomSegments: [10, 10, 20],
  })

  let autoMoveCam = true

  controls.addEventListener('start', () => {
    autoMoveCam = false
  })

  makeTextPanel({ scene, x: 0.6, supersample: true })
  makeTextPanel({ scene, x: -0.6, supersample: false })

  start({
    beforeRender: () => {
      if (autoMoveCam) {
        controls.target.set(
          Math.sin(Date.now() / 3000) * 0.3,
          Math.cos(Date.now() / 3000) * 0.3 + 1.5,
          -4,
        )
      }
    },
  })
}
