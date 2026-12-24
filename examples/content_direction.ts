import * as THREE from 'three'
import { Block, type ContentDirectionValue, Text } from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

interface DirectionPanelOptions {
  scene: THREE.Scene
  index: number
  contentDirection: ContentDirectionValue
}

const CONTENT_DIRECTIONS: readonly ContentDirectionValue[] = [
  'row',
  'row-reverse',
  'column',
  'column-reverse',
]

const LETTERS = 'ABCDEF'
const COLORS = [0xff9900, 0xff0099, 0x00ff99, 0x99ff00, 0x9900ff, 0x0099ff]

window.addEventListener('load', init)

function makeTextPanel(options: DirectionPanelOptions): void {
  const { scene, index, contentDirection } = options

  const group = new THREE.Object3D()

  const title = new Block({
    width: 1.5,
    height: 0.15,
    padding: 0.05,
    backgroundColor: new THREE.Color(0xff9900),
    justifyContent: 'center',
    ...ROBOTO_FONT,
  })

  title.add(
    new Text({
      content: `.set({contentDirection: "${contentDirection}"})`,
      fontSize: 0.075,
    }),
  )
  title.position.set(0, 0.6, 0)
  group.add(title)

  const container = new Block({
    width: 1,
    height: 1,
    padding: 0.05,
    justifyContent: 'center',
    alignItems: 'center',
    contentDirection,
    ...ROBOTO_FONT,
  })

  for (let i = 0; i < LETTERS.length; i++) {
    const blockText = new Block({
      width: 0.125,
      height: 0.125,
      margin: 0.01,
      borderRadius: 0.02,
      backgroundColor: new THREE.Color(COLORS[i]),
      justifyContent: 'center',
      alignItems: 'center',
      offset: 0.001,
    })

    blockText.add(new Text({ content: LETTERS[i] }))
    container.add(blockText)
  }

  group.add(container)
  group.position.set(
    -0.85 + (index % 2) * 1.7,
    2.15 + Math.floor(index / 2) * -1.25,
    -2,
  )

  scene.add(group)
}

function init(): void {
  const { scene, start } = createDemoScene({
    cameraPosition: [0, 1.6, 0.75],
    controlsTarget: [0, 1.5, -1.8],
  })

  CONTENT_DIRECTIONS.forEach((contentDirection, index) => {
    makeTextPanel({ scene, index, contentDirection })
  })

  start()
}
