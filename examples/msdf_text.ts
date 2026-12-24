import * as THREE from 'three'
import { Block, Text } from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

window.addEventListener('load', init)

function init(): void {
  const { scene, start } = createDemoScene({ near: 0.02 })

  const container = new Block({
    padding: 0.05,
    textType: 'MSDF',
    ...ROBOTO_FONT,
    fontColor: new THREE.Color(0xabf7bf),
    fontOpacity: 0.9,
  })

  container.position.set(0, 1, -1.8)
  container.rotation.x = -0.55
  scene.add(container)

  const bigTextContainer = new Block({
    padding: 0.03,
    margin: 0.03,
    width: 1.5,
    height: 1.2,
    justifyContent: 'center',
    textAlign: 'left',
    backgroundOpacity: 0,
  })

  bigTextContainer.add(
    new Text({
      content:
        'three-vr-ui is very efficient when rendering big text because the glyphs are textures on simple planes geometries, all merged together. '.repeat(
          18,
        ),
      fontSize: 0.033,
    }),
  )

  const titleContainer = new Block({
    width: 0.9,
    height: 0.25,
    padding: 0.04,
    margin: 0.03,
    backgroundOpacity: 0,
  }).add(
    new Text({
      content: 'Do you need to render a big text ?',
      fontSize: 0.07,
    }),
  )

  container.add(titleContainer, bigTextContainer)

  start()
}
