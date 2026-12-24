import * as THREE from 'three'
import { Block, Text } from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

window.addEventListener('load', init)

function init(): void {
  const { scene, renderer, start } = createDemoScene()

  renderer.localClippingEnabled = true

  const title = new Block({
    height: 0.2,
    width: 1.2,
    fontSize: 0.09,
    justifyContent: 'center',
    ...ROBOTO_FONT,
    backgroundColor: new THREE.Color('blue'),
    backgroundOpacity: 0.2,
  }).add(new Text({ content: 'hiddenOverflow attribute :' }))

  title.position.set(0, 1.8, -2)
  scene.add(title)

  const container = new Block({
    height: 0.7,
    width: 0.6,
    padding: 0.05,
    justifyContent: 'center',
    backgroundOpacity: 1,
    backgroundColor: new THREE.Color('grey'),
  })

  container.setupState({
    state: 'hidden-on',
    attributes: { hiddenOverflow: true },
  })

  container.setupState({
    state: 'hidden-off',
    attributes: { hiddenOverflow: false },
  })

  container.setState('hidden-on')

  container.position.set(0, 1, -1.8)
  container.rotation.x = -0.55
  scene.add(container)

  const textContainer = new Block({
    width: 1,
    height: 1,
    padding: 0.09,
    backgroundColor: new THREE.Color('blue'),
    backgroundOpacity: 0.2,
    justifyContent: 'center',
  })

  container.add(textContainer)

  const text = new Text({
    content: 'hiddenOverflow '.repeat(28),
    fontSize: 0.054,
    ...ROBOTO_FONT,
  })

  textContainer.add(text)

  setInterval(() => {
    if (container.currentState === 'hidden-on') {
      container.setState('hidden-off')
    } else {
      container.setState('hidden-on')
    }
  }, 1500)

  start({
    beforeRender: () => {
      const x = Math.sin(Date.now() / 2000) * 0.25
      const y = Math.cos(Date.now() / 2000) * 0.25

      container.position.x = x
      container.position.y = y + 0.85

      textContainer.position.x = x * 0.6
      textContainer.position.y = y * 0.6
    },
  })
}
