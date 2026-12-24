import * as THREE from 'three'
import { Block, Text } from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

window.addEventListener('load', init)

function init(): void {
  const { scene, start } = createDemoScene()

  const panel = new Block({
    width: 1,
    height: 0.8,
    fontSize: 0.055,
    justifyContent: 'center',
    textAlign: 'center',
    side: THREE.DoubleSide,
    backgroundGradient: {
      colors: [new THREE.Color(0x1b2845), new THREE.Color(0x274060)],
      angle: 135,
    },
    ...ROBOTO_FONT,
  })

  panel.position.set(0, 1, -1.8)
  panel.rotation.x = -0.55
  scene.add(panel)

  const content =
    'Block.borderRadius\n\nBlock.borderWidth\n\n'
    + 'Block.borderColor\n\nBlock.backgroundGradient\n\nBlock.side (DoubleSide)'

  panel.add(new Text({ content }))

  start({
    beforeRender: () => {
      const wave = Math.sin(Date.now() / 500)

      panel.set({
        borderRadius: [0, 0.2 + 0.2 * wave, 0, 0],
        borderWidth: 0.05 - 0.06 * wave,
        borderColor: new THREE.Color(0.5 + 0.5 * wave, 0.5, 1),
        borderOpacity: 1,
      })
    },
  })
}
