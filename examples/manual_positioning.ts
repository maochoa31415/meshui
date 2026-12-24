import * as THREE from 'three'
import { Block, Text } from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

interface AbsoluteBlockOptions {
  parent: Block
  content: string
  x: number
  y: number
}

window.addEventListener('load', init)

function addAbsoluteBlock(options: AbsoluteBlockOptions): void {
  const { parent, content, x, y } = options

  const block = new Block({
    height: 0.08,
    width: 0.6,
    justifyContent: 'center',
    backgroundOpacity: 0.2,
  })

  block.add(new Text({ content }))
  block.autoLayout = false
  block.position.set(x, y, 0)

  parent.add(block)
}

function init(): void {
  const { scene, start } = createDemoScene()

  const outerContainer = new Block({
    padding: 0.05,
    backgroundColor: new THREE.Color(0xd9d9d9),
    backgroundOpacity: 0.5,
    justifyContent: 'end',
    alignItems: 'end',
    fontColor: new THREE.Color(0x333333),
    ...ROBOTO_FONT,
  })

  outerContainer.position.set(0, 1, -1.8)
  outerContainer.rotation.x = -0.55
  scene.add(outerContainer)

  const innerContainer = new Block({
    backgroundColor: new THREE.Color(0xffffff),
    backgroundOpacity: 0.5,
  })

  outerContainer.add(innerContainer)

  addAbsoluteBlock({
    parent: innerContainer,
    content: 'set .autoLayout = false',
    x: -0.1,
    y: 0.15,
  })
  addAbsoluteBlock({
    parent: innerContainer,
    content: 'on a Block component',
    x: 0.1,
    y: 0.05,
  })
  addAbsoluteBlock({
    parent: innerContainer,
    content: 'to make three-vr-ui',
    x: -0.1,
    y: -0.05,
  })
  addAbsoluteBlock({
    parent: innerContainer,
    content: 'skip its automatic layout',
    x: 0.1,
    y: -0.15,
  })

  start({
    beforeRender: () => {
      const now = Date.now()

      innerContainer.set({
        width: Math.sin(now / 1000) * 0.25 + 1.2,
        height: Math.sin(now / 500) * 0.15 + 0.7,
      })

      outerContainer.set({
        width: Math.sin(now / 1200) * 0.25 + 1.8,
        height: 1.4,
      })
    },
  })
}
