import { Color } from 'three'
import { Block, type FontKerningValue, Text } from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

window.addEventListener('load', init)

function makeKernedContainer(kerning: FontKerningValue): Block {
  const container = new Block({
    width: 1.8,
    height: 0.12,
    padding: 0.05,
    contentDirection: 'row',
    justifyContent: 'center',
    textAlign: 'left',
    ...ROBOTO_FONT,
    backgroundOpacity: 0,
  })

  const titleBox = new Block({
    width: 0.8,
    height: 0.1,
    margin: 0.01,
    padding: 0.025,
    justifyContent: 'center',
    backgroundColor: new Color(0xff9900),
    textAlign: 'left',
  })

  titleBox.add(
    new Text({
      content: `.set({fontKerning: "${kerning}"})`,
      fontSize: 0.055,
    }),
  )

  const textBox = new Block({
    width: 1.4,
    height: 0.1,
    margin: 0.01,
    padding: 0.02,
    justifyContent: 'center',
    fontSize: 0.055,
  })

  textBox.add(
    new Text({
      content: '"LYON F. to ATLANTA GA. Via ALTOONA PA."',
      fontKerning: kerning,
    }),
  )

  container.add(titleBox, textBox)

  return container
}

function init(): void {
  const { scene, start } = createDemoScene()

  const container = new Block({
    width: 2,
    height: 0.3,
    padding: 0.05,
    justifyContent: 'center',
    textAlign: 'left',
    ...ROBOTO_FONT,
    backgroundOpacity: 0,
  })

  container.position.set(0, 1, -1.8)
  container.rotation.x = -0.25
  scene.add(container)

  const infoBox = new Block({
    width: 2,
    height: 0.1,
    margin: 0.01,
    padding: 0.025,
    textAlign: 'center',
  })

  infoBox.add(
    new Text({
      content:
        '.fontKerning adds spaces between pairs of characters that are defined in font files.\n',
    }),
  )

  container.add(
    infoBox,
    makeKernedContainer('normal'),
    makeKernedContainer('none'),
  )

  start()
}
