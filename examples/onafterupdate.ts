import { Block, Text } from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

window.addEventListener('load', init)

function init(): void {
  const { scene, start } = createDemoScene()

  let count = 0

  const container = new Block({
    width: 1.2,
    height: 0.5,
    justifyContent: 'center',
    ...ROBOTO_FONT,
  })

  container.position.set(0, 1, -1.8)
  container.rotation.x = -0.55
  scene.add(container)

  container.onAfterUpdate = () => {
    container.frame.layers.set(count % 2)
  }

  const text = new Text({
    content: 'onAfterUpdate get called after any update.\n\n',
    fontSize: 0.055,
  })

  const counter = new Text({
    content: '0',
    fontSize: 0.08,
  })

  container.add(text, counter)

  setInterval(() => {
    count++
    counter.set({ content: String(count) })
  }, 500)

  start()
}
