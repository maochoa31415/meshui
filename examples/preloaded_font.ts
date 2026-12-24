import { TextureLoader } from 'three'
import { Block, FontLibrary, Text } from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

const FONT_NAME = 'Roboto'

window.addEventListener('load', preload)

function preload(): void {
  const textureLoader = new TextureLoader()

  textureLoader.load(ROBOTO_FONT.fontTexture, (texture) => {
    FontLibrary.addFont(FONT_NAME, ROBOTO_FONT.fontFamily, texture)
    init()
  })
}

function init(): void {
  const { scene, start } = createDemoScene()

  const container = new Block({
    width: 1.2,
    height: 0.5,
    padding: 0.05,
    justifyContent: 'center',
    textAlign: 'left',
    fontFamily: FONT_NAME,
    fontTexture: FONT_NAME,
  })

  container.position.set(0, 1, -1.8)
  container.rotation.x = -0.55
  scene.add(container)

  container.add(
    new Text({
      content: 'This example shows how to use pre-loaded font files',
      fontSize: 0.08,
    }),

    new Text({
      content:
        '\nYou can preload font or font and texture, and add it to FontLibrary !',
      fontSize: 0.05,
    }),

    new Text({
      content:
        '\nAfter that, all added text of this font will be displayed with no loading delays !',
      fontSize: 0.05,
    }),
  )

  start()
}
