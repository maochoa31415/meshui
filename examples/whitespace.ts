import * as THREE from 'three'
import { Block, Text, type WhitespaceValue } from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

interface WhitespacePanelOptions {
  scene: THREE.Scene
  index: number
  whiteSpace: WhitespaceValue
  isLast: boolean
}

const WHITESPACES: readonly WhitespaceValue[] = [
  'normal',
  'pre-line',
  'pre-wrap',
  'pre',
  'nowrap',
]

window.addEventListener('load', init)

function makeTextPanel(options: WhitespacePanelOptions): void {
  const { scene, index, whiteSpace, isLast } = options

  const group = new THREE.Object3D()

  const title = new Block({
    width: 1.15,
    height: 0.15,
    padding: 0.05,
    backgroundColor: new THREE.Color(0xff9900),
    justifyContent: 'center',
    ...ROBOTO_FONT,
  })

  title.add(
    new Text({
      content: `.set({whiteSpace: "${whiteSpace}"})`,
      fontSize: 0.075,
    }),
  )
  title.position.set(0, 0.55, 0)
  group.add(title)

  const container = new Block({
    width: 0.91,
    height: 0.85,
    padding: 0.05,
    justifyContent: 'center',
    alignItems: 'start',
    textAlign: 'left',
    whiteSpace,
    ...ROBOTO_FONT,
  })

  group.add(container)

  container.add(
    new Text({
      content: `But ere she from the church-door stepped
     She smiled and told us why:
'It was a wicked woman's curse,'
     Quoth she, 'and what care I?'

She smiled, and smiled, and passed it off
     Ere from the door she stept. -`,
      fontSize: 0.055,
    }),
  )

  group.position.set(
    -1.35 + (index % 3) * 1.35,
    2.15 + Math.floor(index / 3) * -1.15,
    -2,
  )

  if (isLast) {
    group.position.x = 0
  }

  scene.add(group)
}

function init(): void {
  const { scene, start } = createDemoScene({
    cameraPosition: [0, 1.6, 0.75],
    controlsTarget: [0, 1.5, -1.8],
  })

  WHITESPACES.forEach((whiteSpace, index) => {
    makeTextPanel({
      scene,
      index,
      whiteSpace,
      isLast: index === WHITESPACES.length - 1,
    })
  })

  start()
}
