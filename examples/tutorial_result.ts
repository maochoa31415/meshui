import * as THREE from 'three'
import { Block, Text } from 'three-vr-ui'
import SnakeImage from './assets/spiny_bush_viper.jpg'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

window.addEventListener('load', init)

function init(): void {
  const { scene, start } = createDemoScene()

  const container = new Block({
    height: 1.5,
    width: 1,
    backgroundOpacity: 0,
  })

  container.position.set(0, 1, -1.8)
  container.rotation.x = -0.55
  scene.add(container)

  const imageBlock = new Block({ height: 1, width: 1 })
  const textBlock = new Block({ height: 0.4, width: 0.8, margin: 0.05 })

  container.add(imageBlock, textBlock)

  const loader = new THREE.TextureLoader()

  loader.load(SnakeImage, (texture) => {
    imageBlock.set({ backgroundTexture: texture })
  })

  container.set({ ...ROBOTO_FONT })

  const text = new Text({
    content:
      'The spiny bush viper is known for its extremely keeled dorsal scales.',
  })

  textBlock.add(text)

  text.set({
    fontColor: new THREE.Color(0xd2ffbd),
    fontSize: 0.06,
  })

  textBlock.set({
    textAlign: 'right',
    justifyContent: 'end',
    padding: 0.03,
  })

  textBlock.add(
    new Text({
      content: ' Mind your fingers.',
      fontSize: 0.07,
      fontColor: new THREE.Color(0xefffe8),
    }),
  )

  start()
}
