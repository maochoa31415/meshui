import { Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import { Block, Text } from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { RYE_FONT } from './utils/fonts.ts'

window.addEventListener('load', init)

function init(): void {
  const { scene, start } = createDemoScene({
    controlsTarget: [0, 1.6, -1.8],
  })

  const container = new Block({
    width: 1.3,
    height: 0.5,
    padding: 0.05,
    justifyContent: 'center',
    textAlign: 'center',
    ...RYE_FONT,
  })

  container.position.set(0, 1.6, -1.8)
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

  const linesDisplay: Mesh[] = []

  container.onAfterUpdate = () => {
    if (!container.lines) {
      return
    }

    if (linesDisplay.length > 0) {
      for (const mesh of linesDisplay) {
        container.remove(mesh)
      }

      linesDisplay.length = 0
    }

    for (const line of container.lines) {
      const plane = new Mesh(
        new PlaneGeometry(line.width, line.height),
        new MeshBasicMaterial({ color: 0x696969 }),
      )

      plane.position.z = 0.01
      plane.position.x = line.x + line.width / 2
      plane.position.y =
        line.y - line.height / 2 - (line.lineHeight - line.lineBase) / 2

      const baseLine = new Mesh(
        new PlaneGeometry(line.width, 0.001),
        new MeshBasicMaterial({ color: 0xff99ff }),
      )

      baseLine.position.y = line.height / 2 - line.lineBase + 0.005

      plane.add(baseLine)
      container.add(plane)
      linesDisplay.push(plane)
    }
  }

  start()
}
