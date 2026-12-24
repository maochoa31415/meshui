import * as THREE from 'three'
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { BoxLineGeometry } from 'three/examples/jsm/geometries/BoxLineGeometry.js'

import ThreeMeshUI from 'three-mesh-ui'

import FontJSON from './assets/Roboto-msdf.json'
import FontImage from './assets/Roboto-msdf.png'

const WIDTH = window.innerWidth
const HEIGHT = window.innerHeight

let scene, camera, renderer, controls

window.addEventListener('load', init)
window.addEventListener('resize', onWindowResize)

function init() {
  scene = new THREE.Scene()
  scene.background = new THREE.Color(0x505050)

  camera = new THREE.PerspectiveCamera(60, WIDTH / HEIGHT, 0.1, 100)

  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.setSize(WIDTH, HEIGHT)
  renderer.xr.enabled = true
  document.body.appendChild(VRButton.createButton(renderer))
  document.body.appendChild(renderer.domElement)

  controls = new OrbitControls(camera, renderer.domElement)
  camera.position.set(0, 1.6, 1.4)
  controls.target = new THREE.Vector3(0, 1.4, -1.6)
  controls.update()

  const room = new THREE.LineSegments(
    new BoxLineGeometry(6, 6, 6, 10, 10, 10).translate(0, 3, 0),
    new THREE.LineBasicMaterial({ color: 0x808080 }),
  )

  scene.add(room)

  makeFlexGrowShrinkPanel()
  makeWrapChipsPanel()

  renderer.setAnimationLoop(loop)
}

function makeTitle(content) {
  const title = new ThreeMeshUI.Block({
    padding: [0.03, 0.06],
    borderRadius: 0.02,
    backgroundColor: new THREE.Color(0x0284c7),
    backgroundOpacity: 0.95,
    justifyContent: 'center',
    alignItems: 'center',
  })

  title.add(new ThreeMeshUI.Text({ content, fontSize: 0.055 }))

  return title
}

function makeFlexGrowShrinkPanel() {
  const panel = new ThreeMeshUI.Block({
    width: 1.55,
    padding: 0.06,
    gap: 0.05,
    borderRadius: 0.04,
    contentDirection: 'column',
    alignItems: 'stretch',
    backgroundColor: new THREE.Color(0x0f172a),
    backgroundOpacity: 0.9,
    fontFamily: FontJSON,
    fontTexture: FontImage,
    fontSize: 0.045,
  })

  panel.position.set(-0.9, 1.45, -1.6)
  panel.rotation.y = 0.22
  scene.add(panel)

  panel.add(makeTitle('flexGrow, flexShrink & alignSelf'))

  // Row 1: flexGrow 1 vs 2
  const growRow = new ThreeMeshUI.Block({
    height: 0.18,
    padding: 0.02,
    gap: 0.03,
    borderRadius: 0.02,
    contentDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: new THREE.Color(0x1e293b),
  })

  growRow.add(
    new ThreeMeshUI.Block({
      width: 0.2,
      flexGrow: 1,
      borderRadius: 0.015,
      justifyContent: 'center',
      backgroundColor: new THREE.Color(0x38bdf8),
    }).add(new ThreeMeshUI.Text({ content: 'grow: 1' })),
    new ThreeMeshUI.Block({
      width: 0.2,
      flexGrow: 2,
      borderRadius: 0.015,
      justifyContent: 'center',
      backgroundColor: new THREE.Color(0x818cf8),
    }).add(new ThreeMeshUI.Text({ content: 'grow: 2' })),
  )

  // Row 2: flexShrink with minWidth
  const shrinkRow = new ThreeMeshUI.Block({
    height: 0.18,
    padding: 0.02,
    gap: 0.03,
    borderRadius: 0.02,
    contentDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: new THREE.Color(0x1e293b),
  })

  shrinkRow.add(
    new ThreeMeshUI.Block({
      width: 0.9,
      minWidth: 0.5,
      flexShrink: 1,
      borderRadius: 0.015,
      justifyContent: 'center',
      backgroundColor: new THREE.Color(0x34d399),
    }).add(new ThreeMeshUI.Text({ content: 'shrink: 1 (min 0.5)' })),
    new ThreeMeshUI.Block({
      width: 0.9,
      flexShrink: 1,
      borderRadius: 0.015,
      justifyContent: 'center',
      backgroundColor: new THREE.Color(0xf59e0b),
    }).add(new ThreeMeshUI.Text({ content: 'shrink: 1' })),
  )

  // Row 3: alignSelf overrides
  const alignRow = new ThreeMeshUI.Block({
    height: 0.34,
    padding: 0.02,
    gap: 0.03,
    borderRadius: 0.02,
    contentDirection: 'row',
    alignItems: 'center',
    backgroundColor: new THREE.Color(0x1e293b),
  })

  const selfModes = [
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

  for (const item of selfModes) {
    alignRow.add(
      new ThreeMeshUI.Block({
        width: 0.25,
        height: item.height,
        flexGrow: 1,
        alignSelf: item.alignSelf,
        borderRadius: 0.015,
        justifyContent: 'center',
        backgroundColor: new THREE.Color(item.color),
      }).add(new ThreeMeshUI.Text({ content: item.label })),
    )
  }

  panel.add(growRow, shrinkRow, alignRow)
}

function makeWrapChipsPanel() {
  const panel = new ThreeMeshUI.Block({
    width: 1.45,
    padding: 0.06,
    gap: 0.05,
    borderRadius: 0.04,
    contentDirection: 'column',
    alignItems: 'stretch',
    backgroundColor: new THREE.Color(0x0f172a),
    backgroundOpacity: 0.9,
    fontFamily: FontJSON,
    fontTexture: FontImage,
    fontSize: 0.045,
  })

  panel.position.set(0.85, 1.45, -1.6)
  panel.rotation.y = -0.22
  scene.add(panel)

  panel.add(makeTitle('flexWrap: "wrap" + Hug Content'))

  const chipGrid = new ThreeMeshUI.Block({
    padding: 0.04,
    gap: 0.03,
    borderRadius: 0.02,
    contentDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'start',
    alignItems: 'center',
    backgroundColor: new THREE.Color(0x1e293b),
  })

  const tags = [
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
  const palette = [0x0284c7, 0x059669, 0x7c3aed, 0xd97706, 0xe11d48]

  for (let i = 0; i < tags.length; i++) {
    const chip = new ThreeMeshUI.Block({
      padding: [0.025, 0.055],
      minWidth: 0.22,
      borderRadius: 0.03,
      justifyContent: 'center',
      backgroundColor: new THREE.Color(palette[i % palette.length]),
    })

    chip.add(new ThreeMeshUI.Text({ content: tags[i] }))
    chipGrid.add(chip)
  }

  panel.add(chipGrid)
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
}

function loop() {
  ThreeMeshUI.update()
  controls.update()
  renderer.render(scene, camera)
}
