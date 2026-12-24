import * as THREE from 'three'
import { Block, Text, type TextAlignValue } from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

interface TextAlignPanelOptions {
  scene: THREE.Scene
  index: number
  textAlign: TextAlignValue
  isLast: boolean
}

const TEXT_ALIGNS: readonly TextAlignValue[] = [
  'left',
  'center',
  'right',
  'justify-left',
  'justify',
  'justify-right',
  'justify-center',
]

window.addEventListener('load', init)

function makeTextPanel(options: TextAlignPanelOptions): void {
  const { scene, index, textAlign, isLast } = options

  const group = new THREE.Object3D()

  const title = new Block({
    width: 1.15,
    height: 0.15,
    padding: 0.05,
    backgroundColor: new THREE.Color(0xff9900),
    justifyContent: 'center',
    ...ROBOTO_FONT,
  })

  title.add(
    new Text({
      content: `.set({textAlign: "${textAlign}"})`,
      fontSize: 0.075,
    }),
  )
  title.position.set(0, 0.35, 0)
  group.add(title)

  const container = new Block({
    width: 1.3,
    height: 0.5,
    padding: 0.05,
    justifyContent: 'center',
    alignItems: 'start',
    textAlign,
    ...ROBOTO_FONT,
  })

  group.add(container)

  container.add(
    new Text({
      content:
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
      fontSize: 0.055,
    }),
  )

  group.position.set(
    -1.35 + (index % 3) * 1.35,
    2.25 + Math.floor(index / 3) * -0.8,
    -2,
  )

  if (isLast) {
    group.position.x = 0
  }

  scene.add(group)
}

function init(): void {
  const { scene, start } = createDemoScene({
    cameraPosition: [0, 1.6, 0.75],
    controlsTarget: [0, 1.5, -1.8],
  })

  TEXT_ALIGNS.forEach((textAlign, index) => {
    makeTextPanel({
      scene,
      index,
      textAlign,
      isLast: index === TEXT_ALIGNS.length - 1,
    })
  })

  start()
}
