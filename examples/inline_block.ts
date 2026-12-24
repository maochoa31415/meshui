import * as THREE from 'three'
import { Block, InlineBlock, Text } from 'three-vr-ui'
import ThreeIcon from './assets/threejs.png'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

window.addEventListener('load', init)

function init(): void {
  const { scene, start } = createDemoScene()

  const container = new Block({
    width: 1.7,
    minHeight: 0.95,
    padding: 0.05,
    justifyContent: 'center',
    textAlign: 'left',
    ...ROBOTO_FONT,
    fontSize: 0.05,
    interLine: 0.05,
  })

  container.position.set(0, 1, -1.8)
  container.rotation.x = -0.55
  scene.add(container)

  const loader = new THREE.TextureLoader()

  loader.load(ThreeIcon, (texture) => {
    container.add(
      new Text({
        fontSize: 0.09,
        content: 'three-vr-ui supports inline blocks\n',
      }),

      new Text({
        fontSize: 0.07,
        content: 'This is an InlineBlock : ',
        fontColor: new THREE.Color(0xffc654),
      }),

      new InlineBlock({
        height: 0.2,
        width: 0.4,
        backgroundTexture: texture,
      }),

      new Text({
        fontSize: 0.07,
        content: '\nwith modified color and opacity : ',
        fontColor: new THREE.Color(0xffc654),
      }),

      new InlineBlock({
        height: 0.2,
        width: 0.4,
        backgroundTexture: texture,
        backgroundColor: new THREE.Color(0x00ff00),
        backgroundOpacity: 0.3,
      }),

      new Text({
        fontSize: 0.07,
        content: '\nverticalAlign & margin : ',
        fontColor: new THREE.Color(0xffc654),
      }),

      new InlineBlock({
        height: 0.14,
        width: 0.14,
        margin: [0, 0.025],
        verticalAlign: 'top',
        backgroundTexture: texture,
      }),

      new InlineBlock({
        height: 0.09,
        width: 0.09,
        margin: [0, 0.025],
        verticalAlign: 'middle',
        backgroundTexture: texture,
        backgroundColor: new THREE.Color(0x38bdf8),
      }),

      new InlineBlock({
        height: 0.09,
        width: 0.09,
        margin: [0, 0.025],
        verticalAlign: 'bottom',
        backgroundTexture: texture,
        backgroundColor: new THREE.Color(0x34d399),
      }),

      new Text({
        content:
          '\nIt works like a Block component, but can be positioned among '
          + 'inline components like text. Perfect for icons and emojis.',
      }),
    )
  })

  start()
}
