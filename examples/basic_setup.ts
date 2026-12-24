import { Block, Text } from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

window.addEventListener('load', init)

function init(): void {
  const { scene, start } = createDemoScene()

  const container = new Block({
    width: 1.3,
    height: 0.5,
    padding: 0.05,
    justifyContent: 'center',
    textAlign: 'left',
    ...ROBOTO_FONT,
  })

  container.position.set(0, 1, -1.8)
  container.rotation.x = -0.55
  scene.add(container)

  container.add(
    new Text({
      content: 'This library supports line break friendly characters',
      fontSize: 0.055,
    }),

    new Text({
      content:
        ' As well as multi font size lines with consistent vertical spacing',
      fontSize: 0.08,
    }),
  )

  start()
}
