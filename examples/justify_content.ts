import * as THREE from 'three'
import { Block, type JustifyContentValue, Text } from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

interface JustifyPanelOptions {
  scene: THREE.Scene
  index: number
  justifyContent: JustifyContentValue
}

const JUSTIFICATIONS: readonly JustifyContentValue[] = [
  'start',
  'end',
  'center',
  'space-around',
  'space-between',
  'space-evenly',
]

const LETTERS = 'ABC'
const COLORS = [0xff9900, 0xff0099, 0x00ff99]

window.addEventListener('load', init)

function addLetterBlocks(container: Block): void {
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
}

function makeTextPanelColumn(options: JustifyPanelOptions): void {
  const { scene, index, justifyContent } = options

  const group = new THREE.Object3D()

  const title = new Block({
    width: 0.75,
    height: 0.15,
    padding: 0.05,
    backgroundColor: new THREE.Color(0xff9900),
    justifyContent: 'center',
    ...ROBOTO_FONT,
  })

  title.add(new Text({ content: justifyContent, fontSize: 0.075 }))
  title.position.set(0, 0.6, 0)
  group.add(title)

  const container = new Block({
    width: 0.7,
    height: 1,
    padding: 0.05,
    justifyContent,
    alignItems: 'center',
    contentDirection: 'column',
    ...ROBOTO_FONT,
  })

  addLetterBlocks(container)
  group.add(container)
  group.position.set(
    -0.4 * 5 + (index % 6) * 0.8,
    2.15 + Math.floor(index / 6) * -1.25,
    -2,
  )

  scene.add(group)
}

function makeTextPanelRow(options: JustifyPanelOptions): void {
  const { scene, index, justifyContent } = options

  const group = new THREE.Object3D()

  const title = new Block({
    width: 1.4,
    height: 0.15,
    padding: 0.05,
    backgroundColor: new THREE.Color(0xff9900),
    justifyContent: 'center',
    textAlign: 'left',
    ...ROBOTO_FONT,
  })

  title.add(
    new Text({
      content: `.set({justifyContent: "${justifyContent}"})`,
      fontSize: 0.075,
    }),
  )
  title.position.set(-2.3, 0, 0)
  group.add(title)

  const container = new Block({
    width: 3,
    height: 0.2,
    padding: 0.05,
    justifyContent,
    alignItems: 'center',
    contentDirection: 'row',
    ...ROBOTO_FONT,
  })

  addLetterBlocks(container)
  group.add(container)
  group.position.set(0.7, 1.35 + (index % 6) * -0.225, -2)

  scene.add(group)
}

function init(): void {
  const { scene, start } = createDemoScene({
    cameraPosition: [0, 1.6, 0.75],
    controlsTarget: [0, 1.5, -1.8],
  })

  JUSTIFICATIONS.forEach((justifyContent, index) => {
    makeTextPanelColumn({ scene, index, justifyContent })
    makeTextPanelRow({ scene, index, justifyContent })
  })

  start()
}
