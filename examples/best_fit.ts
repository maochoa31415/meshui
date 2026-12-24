import * as THREE from 'three'
import Stats from 'three/examples/jsm/libs/stats.module.js'
import { type BestFitValue, Block, Text } from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

interface BestFitCardSpec {
  mode: BestFitValue
  header: string
  description1: string
  description2: string
}

const CARDS: readonly BestFitCardSpec[] = [
  {
    mode: 'none',
    header: "BestFit: 'none'",
    description1:
      "This text will remain the same size regardless of its parent's size.",
    description2:
      'This is the default option and should be used in most cases.',
  },
  {
    mode: 'auto',
    header: "BestFit: 'auto'",
    description1:
      'This text will adjust its font size to ensure it always fits within its parent.',
    description2:
      'This option will either increase or decrease the font size.',
  },
  {
    mode: 'grow',
    header: "BestFit: 'grow'",
    description1: 'This text will only grow in size to fit container.',
    description2:
      'This option will only increase the font size, while capping its minimum font size to its original value.',
  },
  {
    mode: 'shrink',
    header: "BestFit: 'shrink'",
    description1: 'This text will only shrink in size to fit container.',
    description2:
      'This option will only decrease the font size, while capping its maximum font size to its original value.',
  },
]

window.addEventListener('load', init)

function init(): void {
  const { scene, start } = createDemoScene({
    cameraPosition: [0, 1.6, 1.5],
  })

  const stats = new Stats()

  document.body.appendChild(stats.dom)

  const warningContainer = new Block({
    padding: 0.05,
    backgroundColor: new THREE.Color(0xf1c232),
    backgroundOpacity: 1,
    borderRadius: 0.05,
    borderWidth: 0.02,
    borderOpacity: 1,
    borderColor: new THREE.Color('orange'),
    fontColor: new THREE.Color(0x333333),
    ...ROBOTO_FONT,
    width: 4,
    height: 0.35,
  })

  warningContainer.position.set(0, 0.35, -1)
  warningContainer.rotation.x = -0.55
  scene.add(warningContainer)

  warningContainer.add(
    new Text({
      content:
        '* Warning - The Best Fit functionality is computationally expensive and therefore should not be used if you intend to update the container size every frame. '
        + 'If you do need to update the container while using this functionality, it may be wise to only do so at intervals.',
      fontSize: 0.075,
    }),
  )

  const innerContainers: Block[] = []

  CARDS.forEach((card, i) => {
    const titleContainer = new Block({
      padding: 0.05,
      backgroundColor: new THREE.Color(0xd9d9d9),
      backgroundOpacity: 1,
      borderRadius: 0.05,
      fontColor: new THREE.Color(0x111111),
      ...ROBOTO_FONT,
      width: 1.1,
      height: 0.15,
    })

    titleContainer.position.set(-1.725 + 1.15 * i, 1.8, -2)
    scene.add(titleContainer)

    titleContainer.add(new Text({ content: card.header, fontSize: 0.075 }))

    const outerContainer = new Block({
      padding: 0.05,
      backgroundColor: new THREE.Color(0xd9d9d9),
      backgroundOpacity: 0.5,
      borderRadius: 0.05,
      borderWidth: 0.01,
      borderOpacity: 1,
      borderColor: new THREE.Color(0x333333),
      justifyContent: 'end',
      alignItems: 'end',
      fontColor: new THREE.Color(0x111111),
      ...ROBOTO_FONT,
      width: 1.1,
      height: 0.95,
    })

    outerContainer.position.set(-1.725 + 1.15 * i, 1, -1.8)
    outerContainer.rotation.x = -0.55
    scene.add(outerContainer)

    const innerContainer = new Block({
      width: 1,
      height: 0.7,
      padding: 0.05,
      backgroundColor: new THREE.Color(0xffffff),
      backgroundOpacity: 0.5,
      bestFit: card.mode,
    })

    outerContainer.add(innerContainer)
    innerContainers.push(innerContainer)

    innerContainer.add(
      new Text({ content: card.description1, fontSize: 0.085 }),
      new Text({ content: card.description2, fontSize: 0.066 }),
    )
  })

  start({
    beforeRender: () => {
      const now = Date.now()

      for (const innerContainer of innerContainers) {
        innerContainer.set({
          width: Math.sin(now / 1000) * 0 + 1,
          height: Math.sin(now / 500) * 0.25 + 0.6,
        })
      }
    },
    afterRender: () => {
      stats.update()
    },
  })
}
