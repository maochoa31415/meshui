import * as THREE from 'three'
import { type AlignSelfValue, Block, Text } from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

interface AlignSelfItem {
  label: string
  alignSelf: AlignSelfValue
  color: number
  height: number | undefined
}

const SELF_MODES: readonly AlignSelfItem[] = [
  { label: 'start', alignSelf: 'start', color: 0xf43f5e, height: 0.12 },
  { label: 'center', alignSelf: 'center', color: 0x38bdf8, height: 0.12 },
  { label: 'end', alignSelf: 'end', color: 0x34d399, height: 0.12 },
  {
    label: 'stretch',
    alignSelf: 'stretch',
    color: 0xa855f7,
    height: undefined,
  },
]

const TAGS = [
  'WebXR',
  'Flexbox',
  'Auto-Sizing',
  'minWidth',
  'maxWidth',
  'flexWrap',
  'alignSelf',
  'InlineBlock',
  'Zero-Alloc',
]

const PALETTE = [0x0284c7, 0x059669, 0x7c3aed, 0xd97706, 0xe11d48]

window.addEventListener('load', init)

function makeTitle(content: string): Block {
  const title = new Block({
    padding: [0.03, 0.06],
    borderRadius: 0.02,
    backgroundColor: new THREE.Color(0x0284c7),
    backgroundOpacity: 0.95,
    justifyContent: 'center',
    alignItems: 'center',
  })

  title.add(new Text({ content, fontSize: 0.055 }))

  return title
}

function makeFlexGrowShrinkPanel(scene: THREE.Scene): void {
  const panel = new Block({
    width: 1.55,
    padding: 0.06,
    gap: 0.05,
    borderRadius: 0.04,
    contentDirection: 'column',
    alignItems: 'stretch',
    backgroundColor: new THREE.Color(0x0f172a),
    backgroundOpacity: 0.9,
    ...ROBOTO_FONT,
    fontSize: 0.045,
  })

  panel.position.set(-0.9, 1.45, -1.6)
  panel.rotation.y = 0.22
  scene.add(panel)

  panel.add(makeTitle('flexGrow, flexShrink & alignSelf'))

  const growRow = new Block({
    height: 0.18,
    padding: 0.02,
    gap: 0.03,
    borderRadius: 0.02,
    contentDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: new THREE.Color(0x1e293b),
  })

  growRow.add(
    new Block({
      width: 0.2,
      flexGrow: 1,
      borderRadius: 0.015,
      justifyContent: 'center',
      backgroundColor: new THREE.Color(0x38bdf8),
    }).add(new Text({ content: 'grow: 1' })),
    new Block({
      width: 0.2,
      flexGrow: 2,
      borderRadius: 0.015,
      justifyContent: 'center',
      backgroundColor: new THREE.Color(0x818cf8),
    }).add(new Text({ content: 'grow: 2' })),
  )

  const shrinkRow = new Block({
    height: 0.18,
    padding: 0.02,
    gap: 0.03,
    borderRadius: 0.02,
    contentDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: new THREE.Color(0x1e293b),
  })

  shrinkRow.add(
    new Block({
      width: 0.9,
      minWidth: 0.5,
      flexShrink: 1,
      borderRadius: 0.015,
      justifyContent: 'center',
      backgroundColor: new THREE.Color(0x34d399),
    }).add(new Text({ content: 'shrink: 1 (min 0.5)' })),
    new Block({
      width: 0.9,
      flexShrink: 1,
      borderRadius: 0.015,
      justifyContent: 'center',
      backgroundColor: new THREE.Color(0xf59e0b),
    }).add(new Text({ content: 'shrink: 1' })),
  )

  const alignRow = new Block({
    height: 0.34,
    padding: 0.02,
    gap: 0.03,
    borderRadius: 0.02,
    contentDirection: 'row',
    alignItems: 'center',
    backgroundColor: new THREE.Color(0x1e293b),
  })

  for (const item of SELF_MODES) {
    alignRow.add(
      new Block({
        width: 0.25,
        height: item.height,
        flexGrow: 1,
        alignSelf: item.alignSelf,
        borderRadius: 0.015,
        justifyContent: 'center',
        backgroundColor: new THREE.Color(item.color),
      }).add(new Text({ content: item.label })),
    )
  }

  panel.add(growRow, shrinkRow, alignRow)
}

function makeWrapChipsPanel(scene: THREE.Scene): void {
  const panel = new Block({
    width: 1.45,
    padding: 0.06,
    gap: 0.05,
    borderRadius: 0.04,
    contentDirection: 'column',
    alignItems: 'stretch',
    backgroundColor: new THREE.Color(0x0f172a),
    backgroundOpacity: 0.9,
    ...ROBOTO_FONT,
    fontSize: 0.045,
  })

  panel.position.set(0.85, 1.45, -1.6)
  panel.rotation.y = -0.22
  scene.add(panel)

  panel.add(makeTitle('flexWrap: "wrap" + Hug Content'))

  const chipGrid = new Block({
    padding: 0.04,
    gap: 0.03,
    borderRadius: 0.02,
    contentDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'start',
    alignItems: 'center',
    backgroundColor: new THREE.Color(0x1e293b),
  })

  for (let i = 0; i < TAGS.length; i++) {
    const chip = new Block({
      padding: [0.025, 0.055],
      minWidth: 0.22,
      borderRadius: 0.03,
      justifyContent: 'center',
      backgroundColor: new THREE.Color(PALETTE[i % PALETTE.length]),
    })

    chip.add(new Text({ content: TAGS[i] }))
    chipGrid.add(chip)
  }

  panel.add(chipGrid)
}

function init(): void {
  const { scene, start } = createDemoScene({
    cameraPosition: [0, 1.6, 1.4],
    controlsTarget: [0, 1.4, -1.6],
  })

  makeFlexGrowShrinkPanel(scene)
  makeWrapChipsPanel(scene)

  start()
}
