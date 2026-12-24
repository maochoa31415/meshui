import * as THREE from 'three'
import Stats from 'three/examples/jsm/libs/stats.module.js'
import {
  type AlignItemsValue,
  Block,
  type ContentDirectionValue,
  type JustifyContentValue,
  Text,
} from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

interface JustificationEntry {
  readonly id: JustifyContentValue
  readonly color: number
}

interface JustifiedPanelOptions {
  id: JustifyContentValue
  color: THREE.Color
  contentDirection: ContentDirectionValue
}

interface PanelGroup {
  container: Block
  panels: Block[]
}

const DIM_HIGH = 1.6
const MIN_HIGH = 1.1
const DIM_LOW = 0.25

const JUSTIFICATION_LEGEND: readonly JustificationEntry[] = [
  { id: 'start', color: 0xff9900 },
  { id: 'end', color: 0xff0099 },
  { id: 'center', color: 0x00ff99 },
  { id: 'space-between', color: 0x99ff00 },
  { id: 'space-around', color: 0x9900ff },
  { id: 'space-evenly', color: 0x0099ff },
]

const ALIGN_MODES: readonly AlignItemsValue[] = [
  'start',
  'center',
  'end',
  'stretch',
]

window.addEventListener('load', init)

function buildJustifiedPanel(options: JustifiedPanelOptions): Block {
  const { id, color, contentDirection } = options

  const panel = new Block({
    width: contentDirection === 'row' ? DIM_HIGH : DIM_LOW,
    height: contentDirection === 'row' ? DIM_LOW : DIM_HIGH,
    contentDirection,
    justifyContent: id,
    backgroundOpacity: 0.5,
    padding: 0.02,
    margin: 0.01,
    offset: 0.0001,
  })

  for (let i = 0; i < 5; i++) {
    const blockItem = new Block({
      width: 0.125,
      height: 0.125,
      margin: 0.01,
      borderRadius: 0.02,
      backgroundColor: color,
      justifyContent: 'center',
      alignItems: 'center',
      offset: 0.001,
    })

    panel.add(blockItem)
  }

  return panel
}

function makeTextPanel(
  scene: THREE.Scene,
  contentDirection: ContentDirectionValue,
): PanelGroup {
  const container = new Block({
    height: DIM_HIGH + 0.2,
    width: DIM_HIGH + 0.2,
    contentDirection,
    justifyContent: 'center',
    backgroundOpacity: 1,
    backgroundColor: new THREE.Color('grey'),
    hiddenOverflow: true,
    ...ROBOTO_FONT,
  })

  container.position.set(0, 1, -1.8)
  container.rotation.x = -0.55
  scene.add(container)

  const panels: Block[] = []

  for (const entry of JUSTIFICATION_LEGEND) {
    const panel = buildJustifiedPanel({
      id: entry.id,
      color: new THREE.Color(entry.color),
      contentDirection: contentDirection === 'column' ? 'row' : 'column',
    })

    container.add(panel)
    panels.push(panel)
  }

  return { container, panels }
}

function makeTitlePanel(scene: THREE.Scene): void {
  const panel = new Block({
    width: DIM_HIGH * 1.85,
    height: 0.15,
    padding: 0.05,
    contentDirection: 'row',
    justifyContent: 'center',
    textAlign: 'justify',
    backgroundOpacity: 0.6,
    fontSize: 0.1,
    ...ROBOTO_FONT,
  })

  for (const entry of JUSTIFICATION_LEGEND) {
    panel.add(
      new Text({
        content: `${entry.id} `,
        fontColor: new THREE.Color(entry.color),
      }),
    )
  }

  panel.scale.setScalar(0.86)
  panel.position.set(0, 1.8, -2.1)
  scene.add(panel)
}

function init(): void {
  const { scene, start } = createDemoScene()

  const stats = new Stats()

  document.body.appendChild(stats.dom)

  makeTitlePanel(scene)

  const justifyInRow = makeTextPanel(scene, 'column')
  const justifyInColumn = makeTextPanel(scene, 'row')

  justifyInRow.container.position.x = -0.75
  justifyInRow.container.scale.setScalar(0.75)

  justifyInColumn.container.position.x = 0.75
  justifyInColumn.container.scale.setScalar(0.75)

  let isInverted = false

  setInterval(() => {
    isInverted = !isInverted

    for (const panel of justifyInRow.panels) {
      panel.set({
        contentDirection: isInverted ? 'row-reverse' : 'row',
      })
    }

    for (const panel of justifyInColumn.panels) {
      panel.set({
        contentDirection: isInverted ? 'column-reverse' : 'column',
      })
    }
  }, 2500)

  let alignModeIndex = 1

  setInterval(() => {
    alignModeIndex = (alignModeIndex + 1) % ALIGN_MODES.length

    const mode = ALIGN_MODES[alignModeIndex]

    for (const panel of justifyInRow.panels) {
      panel.set({ alignItems: mode })
    }

    for (const panel of justifyInColumn.panels) {
      panel.set({ alignItems: mode })
    }
  }, 1000)

  let currentBigSize = DIM_HIGH
  let currentSpeed = -0.005

  start({
    beforeRender: () => {
      currentBigSize += currentSpeed

      if (currentBigSize >= DIM_HIGH) {
        currentBigSize = DIM_HIGH
        currentSpeed *= -1
      } else if (currentBigSize <= MIN_HIGH) {
        currentBigSize = MIN_HIGH
        currentSpeed *= -1
      }

      for (const panel of justifyInRow.panels) {
        panel.set({ width: currentBigSize })
      }

      for (const panel of justifyInColumn.panels) {
        panel.set({ height: currentBigSize })
      }
    },
    afterRender: () => {
      stats.update()
    },
  })
}
