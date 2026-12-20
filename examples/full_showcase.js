import * as THREE from 'three'
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js'
import { BoxLineGeometry } from 'three/examples/jsm/geometries/BoxLineGeometry.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

import ThreeMeshUI from 'three-mesh-ui'
import VRControl from './utils/VRControl.js'
import ShadowedLight from './utils/ShadowedLight.js'

import RobotoJSON from './assets/Roboto-msdf.json'
import RobotoImage from './assets/Roboto-msdf.png'
import SairaJSON from './assets/Saira.json'
import SairaImage from './assets/Saira.png'
import RyeJSON from './assets/Rye.json'
import RyeImage from './assets/Rye.png'

import BackspaceIcon from './assets/backspace.png'
import EnterIcon from './assets/enter.png'
import ShiftIcon from './assets/shift.png'

import ThreejsTexUrl from './assets/threejs.png'
import ViperTexUrl from './assets/spiny_bush_viper.jpg'
import UvGridTexUrl from './assets/uv_grid.jpg'

let scene, camera, renderer, controls, vrControl, interaction
let vrSelectState = false
const controllerRay = new THREE.Ray()
let startTime = 0
let lastTime = 0

const state = {
  activeTab: 'layout',
  fontName: 'Roboto',
  supersampling: false,
  keyboardVisible: false,
  keyboardLang: 'eng',
  shapeIndex: 0,
  wireframe: false,
  paused: false,
  occluderEnabled: false,
  contentDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: 0.025,
  textAlign: 'left',
  whiteSpace: 'normal',
  fontKerning: 'normal',
  letterSpacing: 0,
  bestFit: 'auto',
  backgroundSize: 'cover',
  backgroundTextureName: 'uv_grid',
  gradientAngle: 135,
  borderRadiusPreset: 0,
  animateBorder: true,
  scrollIndex: 0,
  updateCount: 0,
  typedText: 'Hello VR UI!\nType with the 3D keyboard.'
}

const FONT_NAMES = ['Roboto', 'Saira', 'Rye']
const CONTENT_DIRECTIONS = ['row', 'row-reverse', 'column', 'column-reverse']
const JUSTIFY_OPTIONS = [
  'start',
  'center',
  'end',
  'space-around',
  'space-between',
  'space-evenly'
]
const ALIGN_OPTIONS = ['start', 'center', 'end', 'stretch']
const GAP_OPTIONS = [0.008, 0.025, 0.045]
const TEXT_ALIGN_OPTIONS = [
  'left',
  'center',
  'right',
  'justify',
  'justify-left',
  'justify-right',
  'justify-center'
]
const WHITESPACE_OPTIONS = ['normal', 'pre-line', 'pre-wrap', 'nowrap']
const LETTER_SPACING_OPTIONS = [0, 0.006, 0.015]
const BEST_FIT_OPTIONS = ['auto', 'shrink', 'grow', 'none']
const BG_SIZE_OPTIONS = ['cover', 'contain', 'stretch']
const GRADIENT_ANGLES = [0, 45, 90, 135, 180, 270]
const BORDER_RADIUS_PRESETS = [
  { label: 'Asym', value: [0.06, 0.01, 0.06, 0.01] },
  { label: 'Pill', value: 0.08 },
  { label: 'Sharp', value: 0 }
]
const KEYBOARD_LANGS = [
  { label: 'EN', code: 'eng' },
  { label: 'ES', code: 'es' },
  { label: 'FR', code: 'fr' },
  { label: 'DE', code: 'de' },
  { label: 'RU', code: 'ru' },
  { label: 'EL', code: 'el' },
  { label: 'NORD', code: 'nord' }
]
const SHAPES = ['Icosahedron', 'TorusKnot', 'Box', 'Cone']

const COLORS = {
  bgDeep: 0x0f172a,
  bgPanel: 0x1e293b,
  bgPanelAlt: 0x0b1220,
  bgCard: 0x263449,
  accent: 0x38bdf8,
  accentDark: 0x0284c7,
  accentAlt: 0x818cf8,
  success: 0x34d399,
  warn: 0xfbbf24,
  danger: 0xf87171,
  btnIdle: 0x334155,
  btnHover: 0x475569,
  btnActive: 0x0ea5e9,
  btnPress: 0x0369a1,
  textMain: 0xf8fafc,
  textMuted: 0x94a3b8,
  borderSubtle: 0x475569
}

const LOG_ENTRIES = [
  'Ready — hover or click any control',
  'FontLibrary: Roboto, Saira, Rye loaded',
  'InteractionManager active (mouse + XR)',
  'Tip: toggle Keyboard or Occluder'
]

let textureLoader, threejsTex, viperTex, uvGridTex
let hubPanel, leftPanel, rightPanel, keyboard, occluderMesh
let stageGroup, stageMeshes
let badgeNode, headerFontBadge, keyboardToggleBtn, aaToggleBtn
let tabButtons = {}
let tabViews = {}
let layoutStage, layoutReadout
let typoSampleText, typoBestFitText, typoReadout
let mediaCard, mediaBorderCard, mediaReadout, scrollContent
let inputPreviewText, inputStatusText
let diagStatsText, diagLogText, onAfterCounterText
let shapeReadout, wireToggleBtn, pauseToggleBtn, occluderToggleBtn
let langButtons = {}

window.addEventListener('load', init)
window.addEventListener('resize', onWindowResize)

function init() {
  scene = new THREE.Scene()
  scene.background = new THREE.Color(0x111827)
  scene.fog = new THREE.Fog(0x111827, 4.5, 14)

  const aspect = window.innerWidth / window.innerHeight

  camera = new THREE.PerspectiveCamera(58, aspect, 0.1, 50)
  camera.position.set(0, 1.25, 1.25)

  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.xr.enabled = true
  document.body.appendChild(VRButton.createButton(renderer))
  document.body.appendChild(renderer.domElement)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.target.set(0, 1.05, -1.75)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.minDistance = 0.6
  controls.maxDistance = 6
  controls.update()

  const room = new THREE.LineSegments(
    new BoxLineGeometry(8, 5, 8, 12, 8, 12).translate(0, 2.5, 0),
    new THREE.LineBasicMaterial({
      color: 0x334155,
      transparent: true,
      opacity: 0.6
    })
  )

  scene.add(room)

  const light = ShadowedLight({
    z: 6,
    y: 5,
    width: 6,
    bias: -0.0001
  })
  const hemLight = new THREE.HemisphereLight(0x94a3b8, 0x1e293b, 0.9)

  scene.add(light, hemLight)

  vrControl = VRControl(renderer, camera, scene)
  scene.add(vrControl.controllerGrips[0], vrControl.controllers[0])
  vrControl.controllers[0].addEventListener('selectstart', () => {
    vrSelectState = true
  })
  vrControl.controllers[0].addEventListener('selectend', () => {
    vrSelectState = false
  })

  textureLoader = new THREE.TextureLoader()
  threejsTex = textureLoader.load(ThreejsTexUrl)
  viperTex = textureLoader.load(ViperTexUrl)
  uvGridTex = textureLoader.load(UvGridTexUrl)
  threejsTex.colorSpace = THREE.SRGBColorSpace
  viperTex.colorSpace = THREE.SRGBColorSpace
  uvGridTex.colorSpace = THREE.SRGBColorSpace

  registerFonts()

  occluderMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.45, 0.06),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.55,
      roughness: 0.25,
      metalness: 0.2
    })
  )
  occluderMesh.position.set(0, 1.25, -1.1)
  occluderMesh.visible = false
  scene.add(occluderMesh)

  interaction = new ThreeMeshUI.InteractionManager({
    camera,
    domElement: renderer.domElement,
    occluders: [occluderMesh]
  })

  buildStageMeshes()
  buildLeftPanel()
  buildCenterHub()
  buildRightPanel()
  buildKeyboard(state.keyboardLang)

  switchTab('layout')
  refreshDiagnostics()

  renderer.setAnimationLoop(loop)
}

function registerFonts() {
  const robotoTex = textureLoader.load(RobotoImage)
  const sairaTex = textureLoader.load(SairaImage)
  const ryeTex = textureLoader.load(RyeImage)

  ThreeMeshUI.FontLibrary.addFont('Roboto', RobotoJSON, robotoTex)
  ThreeMeshUI.FontLibrary.addFont('Saira', SairaJSON, sairaTex)
  ThreeMeshUI.FontLibrary.addFont('Rye', RyeJSON, ryeTex)
}

function cycleOption(list, current) {
  const idx = list.indexOf(current)

  return list[(idx + 1) % list.length]
}

function pushLog(message) {
  const now = new Date()
  const hh = String(now.getMinutes()).padStart(2, '0')
  const ss = String(now.getSeconds()).padStart(2, '0')

  LOG_ENTRIES.unshift(`[${hh}:${ss}] ${message}`)

  if (LOG_ENTRIES.length > 9) {
    LOG_ENTRIES.length = 9
  }

  if (diagLogText) {
    diagLogText.set({ content: LOG_ENTRIES.join('\n') })
  }
}

function makeButton(options) {
  const {
    label,
    width = 0.24,
    height = 0.068,
    fontSize = 0.026,
    borderRadius = 0.018,
    baseColor = COLORS.btnIdle,
    activeColor = COLORS.btnActive,
    hoverColor = COLORS.btnHover,
    onClick,
    easing = ThreeMeshUI.Easings.easeOutCubic,
    logName
  } = options

  const button = new ThreeMeshUI.Block({
    width,
    height,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius,
    borderWidth: 0.003,
    borderColor: new THREE.Color(COLORS.borderSubtle),
    borderOpacity: 0.8,
    backgroundColor: new THREE.Color(baseColor),
    backgroundOpacity: 0.95,
    offset: 0.001
  })

  const labelText = new ThreeMeshUI.Text({
    content: label,
    fontSize,
    fontColor: new THREE.Color(COLORS.textMain)
  })

  button.add(labelText)
  button._labelText = labelText
  button._baseColor = baseColor
  button._activeColor = activeColor

  const transition = { duration: 0.14, easing }

  button.setupState({
    state: 'idle',
    attributes: {
      offset: 0.001,
      backgroundColor: new THREE.Color(baseColor),
      backgroundOpacity: 0.92,
      borderColor: new THREE.Color(COLORS.borderSubtle),
      borderOpacity: 0.75,
      fontColor: new THREE.Color(COLORS.textMain)
    },
    transition
  })

  button.setupState({
    state: 'hovered',
    attributes: {
      offset: 0.004,
      backgroundColor: new THREE.Color(hoverColor),
      backgroundOpacity: 1,
      borderColor: new THREE.Color(COLORS.accent),
      borderOpacity: 1,
      fontColor: new THREE.Color(0xffffff)
    },
    transition
  })

  button.setupState({
    state: 'selected',
    attributes: {
      offset: 0,
      backgroundColor: new THREE.Color(COLORS.btnPress),
      backgroundOpacity: 1,
      borderColor: new THREE.Color(0xbae6fd),
      borderOpacity: 1,
      fontColor: new THREE.Color(0xffffff)
    },
    transition: { duration: 0.07, easing: ThreeMeshUI.Easings.easeOutQuad }
  })

  button.setupState({
    state: 'active',
    attributes: {
      offset: 0.003,
      backgroundColor: new THREE.Color(activeColor),
      backgroundOpacity: 1,
      borderColor: new THREE.Color(0xe0f2fe),
      borderOpacity: 1,
      fontColor: new THREE.Color(0x0b1220)
    },
    transition
  })

  button.setState('idle')

  const tag = logName || label

  interaction.add(button, {
    onHover: () => pushLog(`hover: ${tag}`),
    onClick: () => {
      pushLog(`click: ${tag}`)

      if (onClick) {
        onClick(button)
      }

      refreshDiagnostics()
    }
  })

  return button
}

function setButtonActive(button, isActive) {
  if (!button) {
    return
  }

  button.setState(isActive ? 'active' : 'idle')
}

function buildStageMeshes() {
  stageGroup = new THREE.Group()
  stageGroup.position.set(-1.35, 1.82, -1.62)
  scene.add(stageGroup)

  const materials = [
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      flatShading: true,
      roughness: 0.25,
      metalness: 0.35
    }),
    new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      roughness: 0.2,
      metalness: 0.55
    }),
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      roughness: 0.3,
      metalness: 0.25
    }),
    new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      roughness: 0.25,
      metalness: 0.3
    })
  ]

  stageMeshes = [
    new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), materials[0]),
    new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.11, 0.036, 96, 16),
      materials[1]
    ),
    new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), materials[2]),
    new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.28, 16), materials[3])
  ]

  stageMeshes.forEach((mesh, i) => {
    mesh.visible = i === 0
    stageGroup.add(mesh)
  })
}

function buildLeftPanel() {
  leftPanel = new ThreeMeshUI.Block({
    width: 0.72,
    height: 1.02,
    padding: 0.03,
    gap: 0.022,
    contentDirection: 'column',
    justifyContent: 'start',
    alignItems: 'center',
    fontFamily: 'Roboto',
    fontTexture: 'Roboto',
    borderRadius: [0.05, 0.02, 0.02, 0.05],
    borderWidth: 0.005,
    borderColor: new THREE.Color(COLORS.accentAlt),
    borderOpacity: 0.7,
    backgroundGradient: {
      colors: [new THREE.Color(0x0f172a), new THREE.Color(0x1e293b)],
      angle: 160
    },
    backgroundOpacity: 0.94,
    side: THREE.DoubleSide
  })
  leftPanel.position.set(-1.35, 1.12, -1.62)
  leftPanel.rotation.y = 0.38
  scene.add(leftPanel)

  // Manual positioning overlay badge (autoLayout = false)
  badgeNode = new ThreeMeshUI.Block({
    width: 0.19,
    height: 0.052,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 0.026,
    borderWidth: 0.003,
    borderColor: new THREE.Color(0xfef08a),
    backgroundColor: new THREE.Color(0xca8a04),
    backgroundOpacity: 0.95,
    offset: 0.006
  })
  badgeNode.autoLayout = false
  badgeNode.position.set(0.24, 0.49, 0.008)
  badgeNode.add(
    new ThreeMeshUI.Text({
      content: 'autoLayout: false',
      fontSize: 0.017,
      fontColor: new THREE.Color(0x0b1220)
    })
  )
  leftPanel.add(badgeNode)

  leftPanel.add(
    new ThreeMeshUI.Block({
      width: 0.64,
      height: 0.11,
      justifyContent: 'center',
      alignItems: 'start',
      backgroundOpacity: 0,
      contentDirection: 'column',
      gap: 0.006
    }).add(
      new ThreeMeshUI.Text({
        content: '3D Stage',
        fontSize: 0.044,
        fontColor: new THREE.Color(COLORS.accent)
      }),
      new ThreeMeshUI.Text({
        content: '\nInteractive primitive & XR occluder',
        fontSize: 0.021,
        fontColor: new THREE.Color(COLORS.textMuted)
      })
    )
  )

  shapeReadout = new ThreeMeshUI.Text({
    content: `Shape: ${SHAPES[state.shapeIndex]}`,
    fontSize: 0.026,
    fontColor: new THREE.Color(COLORS.textMain)
  })
  leftPanel.add(
    new ThreeMeshUI.Block({
      width: 0.64,
      height: 0.07,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 0.018,
      backgroundColor: new THREE.Color(COLORS.bgPanelAlt),
      backgroundOpacity: 0.85
    }).add(shapeReadout)
  )

  leftPanel.add(
    makeButton({
      label: 'Next 3D Shape',
      width: 0.64,
      height: 0.075,
      onClick: () => {
        state.shapeIndex = (state.shapeIndex + 1) % stageMeshes.length
        stageMeshes.forEach((m, i) => {
          m.visible = i === state.shapeIndex
        })
        shapeReadout.set({ content: `Shape: ${SHAPES[state.shapeIndex]}` })
      }
    })
  )

  wireToggleBtn = makeButton({
    label: 'Wireframe: OFF',
    width: 0.64,
    height: 0.075,
    onClick: (btn) => {
      state.wireframe = !state.wireframe
      stageMeshes.forEach((m) => {
        m.material.wireframe = state.wireframe
      })
      btn._labelText.set({
        content: `Wireframe: ${state.wireframe ? 'ON' : 'OFF'}`
      })
      setButtonActive(btn, state.wireframe)
    }
  })
  leftPanel.add(wireToggleBtn)

  pauseToggleBtn = makeButton({
    label: 'Pause Rotation',
    width: 0.64,
    height: 0.075,
    onClick: (btn) => {
      state.paused = !state.paused
      btn._labelText.set({
        content: state.paused ? 'Resume Rotation' : 'Pause Rotation'
      })
      setButtonActive(btn, state.paused)
    }
  })
  leftPanel.add(pauseToggleBtn)

  occluderToggleBtn = makeButton({
    label: '3D Occluder: OFF',
    width: 0.64,
    height: 0.075,
    easing: ThreeMeshUI.Easings.easeInOutQuad,
    onClick: (btn) => {
      state.occluderEnabled = !state.occluderEnabled
      occluderMesh.visible = state.occluderEnabled
      btn._labelText.set({
        content: `3D Occluder: ${state.occluderEnabled ? 'ON' : 'OFF'}`
      })
      setButtonActive(btn, state.occluderEnabled)
    }
  })
  leftPanel.add(occluderToggleBtn)

  const featureNote = new ThreeMeshUI.Block({
    width: 0.64,
    height: 0.27,
    padding: 0.02,
    borderRadius: 0.02,
    backgroundColor: new THREE.Color(COLORS.bgPanelAlt),
    backgroundOpacity: 0.78,
    justifyContent: 'center',
    alignItems: 'start',
    textAlign: 'left'
  })

  featureNote.add(
    new ThreeMeshUI.Text({
      content:
        'Shown here:\n'
        + '- Manual positioning badge\n'
        + '- Raycast occluders[]\n'
        + '- DoubleSide panel shader\n'
        + '- Asymmetric borderRadius\n'
        + '- backgroundGradient\n'
        + '- 3D scene ↔ UI binding',
      fontSize: 0.022,
      interLine: 0.008,
      fontColor: new THREE.Color(COLORS.textMuted)
    })
  )
  leftPanel.add(featureNote)
}

function buildCenterHub() {
  hubPanel = new ThreeMeshUI.Block({
    width: 1.72,
    height: 1.12,
    padding: [0.028, 0.032, 0.028, 0.032],
    gap: 0.022,
    contentDirection: 'column',
    justifyContent: 'start',
    alignItems: 'center',
    fontFamily: 'Roboto',
    fontTexture: 'Roboto',
    borderRadius: [0.06, 0.06, 0.025, 0.025],
    borderWidth: 0.005,
    borderColor: new THREE.Color(COLORS.accent),
    borderOpacity: 0.75,
    backgroundGradient: {
      colors: [new THREE.Color(0x0b1220), new THREE.Color(0x1e293b)],
      angle: 135
    },
    backgroundOpacity: 0.94,
    side: THREE.DoubleSide
  })
  hubPanel.position.set(0, 1.16, -1.85)
  scene.add(hubPanel)

  // onAfterUpdate hook tracking
  hubPanel.onAfterUpdate = () => {
    state.updateCount += 1
  }

  // Header Bar
  const header = new ThreeMeshUI.Block({
    width: 1.65,
    height: 0.11,
    contentDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: [0, 0.02, 0, 0.02],
    borderRadius: 0.022,
    backgroundColor: new THREE.Color(COLORS.bgPanelAlt),
    backgroundOpacity: 0.85
  })

  const titleGroup = new ThreeMeshUI.Block({
    width: 0.82,
    height: 0.09,
    contentDirection: 'column',
    justifyContent: 'center',
    alignItems: 'start',
    backgroundOpacity: 0
  })

  titleGroup.add(
    new ThreeMeshUI.Text({
      content: 'ThreeVRUI — Full Feature Showcase',
      fontSize: 0.036,
      fontColor: new THREE.Color(COLORS.textMain)
    }),
    new ThreeMeshUI.Text({
      content: '\nLayout  ·  Typography  ·  Effects  ·  VR Keyboard',
      fontSize: 0.019,
      fontColor: new THREE.Color(COLORS.accent)
    })
  )

  const headerActions = new ThreeMeshUI.Block({
    width: 0.74,
    height: 0.08,
    contentDirection: 'row',
    justifyContent: 'end',
    alignItems: 'center',
    gap: 0.018,
    backgroundOpacity: 0
  })

  headerFontBadge = new ThreeMeshUI.Block({
    width: 0.21,
    height: 0.06,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 0.015,
    borderWidth: 0.002,
    borderColor: new THREE.Color(COLORS.accentAlt),
    backgroundColor: new THREE.Color(0x1e1b4b),
    backgroundOpacity: 0.9
  })
  headerFontBadge._label = new ThreeMeshUI.Text({
    content: 'Font: Roboto',
    fontSize: 0.02,
    fontColor: new THREE.Color(0xc7d2fe)
  })
  headerFontBadge.add(headerFontBadge._label)

  aaToggleBtn = makeButton({
    label: 'RGSS AA: OFF',
    width: 0.23,
    height: 0.06,
    fontSize: 0.02,
    onClick: (btn) => {
      state.supersampling = !state.supersampling
      hubPanel.set({ fontSupersampling: state.supersampling })
      btn._labelText.set({
        content: `RGSS AA: ${state.supersampling ? 'ON' : 'OFF'}`
      })
      setButtonActive(btn, state.supersampling)
    }
  })

  keyboardToggleBtn = makeButton({
    label: 'Keyboard: OFF',
    width: 0.23,
    height: 0.06,
    fontSize: 0.02,
    onClick: () => {
      setKeyboardVisible(!state.keyboardVisible)
    }
  })

  headerActions.add(headerFontBadge, aaToggleBtn, keyboardToggleBtn)
  header.add(titleGroup, headerActions)
  hubPanel.add(header)

  // Tab Bar
  const tabBar = new ThreeMeshUI.Block({
    width: 1.65,
    height: 0.075,
    contentDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 0.02,
    backgroundOpacity: 0
  })

  const tabs = [
    { id: 'layout', label: '1. Layout & Flex' },
    { id: 'typography', label: '2. Typography & Inline' },
    { id: 'effects', label: '3. Media & Overflow' },
    { id: 'input', label: '4. Keyboard & Input' }
  ]

  tabs.forEach((tab) => {
    const btn = makeButton({
      label: tab.label,
      width: 0.395,
      height: 0.068,
      fontSize: 0.024,
      borderRadius: 0.018,
      activeColor: COLORS.accent,
      onClick: () => switchTab(tab.id),
      logName: `tab:${tab.id}`
    })

    tabButtons[tab.id] = btn
    tabBar.add(btn)
  })
  hubPanel.add(tabBar)

  // Content area container holding tab views
  const contentShell = new ThreeMeshUI.Block({
    width: 1.65,
    height: 0.83,
    padding: 0.02,
    borderRadius: 0.024,
    backgroundColor: new THREE.Color(COLORS.bgPanelAlt),
    backgroundOpacity: 0.65,
    justifyContent: 'center',
    alignItems: 'center'
  })

  tabViews.layout = buildLayoutTab()
  tabViews.typography = buildTypographyTab()
  tabViews.effects = buildEffectsTab()
  tabViews.input = buildInputTab()

  Object.values(tabViews).forEach((view) => {
    view.autoLayout = false
    view.position.set(0, 0, 0.001)
  })

  contentShell.add(
    tabViews.layout,
    tabViews.typography,
    tabViews.effects,
    tabViews.input
  )
  hubPanel.add(contentShell)
}

function buildLayoutTab() {
  const view = new ThreeMeshUI.Block({
    width: 1.6,
    height: 0.79,
    contentDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 0.018,
    backgroundOpacity: 0
  })

  const controlsRow = new ThreeMeshUI.Block({
    width: 1.58,
    height: 0.075,
    contentDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 0.016,
    backgroundOpacity: 0
  })

  controlsRow.add(
    makeButton({
      label: 'Direction',
      width: 0.37,
      height: 0.068,
      onClick: () => {
        state.contentDirection = cycleOption(
          CONTENT_DIRECTIONS,
          state.contentDirection
        )
        applyLayoutDemo()
      }
    }),
    makeButton({
      label: 'Justify',
      width: 0.37,
      height: 0.068,
      onClick: () => {
        state.justifyContent = cycleOption(
          JUSTIFY_OPTIONS,
          state.justifyContent
        )
        applyLayoutDemo()
      }
    }),
    makeButton({
      label: 'Align Items',
      width: 0.37,
      height: 0.068,
      onClick: () => {
        state.alignItems = cycleOption(ALIGN_OPTIONS, state.alignItems)
        applyLayoutDemo()
      }
    }),
    makeButton({
      label: 'Cycle Gap',
      width: 0.37,
      height: 0.068,
      onClick: () => {
        state.gap = cycleOption(GAP_OPTIONS, state.gap)
        applyLayoutDemo()
      }
    })
  )

  layoutReadout = new ThreeMeshUI.Text({
    content: '',
    fontSize: 0.022,
    fontColor: new THREE.Color(COLORS.accent)
  })

  const readoutBar = new ThreeMeshUI.Block({
    width: 1.58,
    height: 0.058,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 0.014,
    backgroundColor: new THREE.Color(COLORS.bgCard),
    backgroundOpacity: 0.85
  }).add(layoutReadout)

  layoutStage = new ThreeMeshUI.Block({
    width: 1.58,
    height: 0.61,
    padding: 0.03,
    gap: state.gap,
    contentDirection: state.contentDirection,
    justifyContent: state.justifyContent,
    alignItems: state.alignItems,
    borderRadius: 0.024,
    borderWidth: 0.004,
    borderColor: new THREE.Color(COLORS.borderSubtle),
    backgroundColor: new THREE.Color(0x0f172a),
    backgroundOpacity: 0.9
  })

  const cardSpecs = [
    {
      title: 'Card A',
      sub: 'margin + radius',
      w: 0.34,
      h: 0.16,
      bg: 0x0284c7,
      r: [0.04, 0.01, 0.04, 0.01]
    },
    {
      title: 'Card B',
      sub: 'nested flex',
      w: 0.28,
      h: 0.12,
      bg: 0x6366f1,
      r: 0.025
    },
    {
      title: 'Card C',
      sub: 'borderWidth',
      w: 0.38,
      h: 0.14,
      bg: 0x059669,
      r: [0.01, 0.04, 0.01, 0.04]
    }
  ]

  cardSpecs.forEach((spec) => {
    const card = new ThreeMeshUI.Block({
      width: spec.w,
      height: spec.h,
      padding: 0.015,
      margin: 0.008,
      contentDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: spec.r,
      borderWidth: 0.004,
      borderColor: new THREE.Color(0xe2e8f0),
      backgroundColor: new THREE.Color(spec.bg),
      backgroundOpacity: 0.92,
      offset: 0.001
    })

    card.add(
      new ThreeMeshUI.Text({
        content: spec.title,
        fontSize: 0.03,
        fontColor: new THREE.Color(0xffffff)
      }),
      new ThreeMeshUI.Text({
        content: `\n${spec.sub}`,
        fontSize: 0.019,
        fontColor: new THREE.Color(0xe2e8f0)
      })
    )
    layoutStage.add(card)
  })

  view.add(controlsRow, readoutBar, layoutStage)
  applyLayoutDemo()

  return view
}

function applyLayoutDemo() {
  layoutStage.set({
    contentDirection: state.contentDirection,
    justifyContent: state.justifyContent,
    alignItems: state.alignItems,
    gap: state.gap
  })
  layoutReadout.set({
    content:
      `contentDirection: '${state.contentDirection}'  |  `
      + `justifyContent: '${state.justifyContent}'  |  `
      + `alignItems: '${state.alignItems}'  |  `
      + `gap: ${state.gap}`
  })
}

function buildTypographyTab() {
  const view = new ThreeMeshUI.Block({
    width: 1.6,
    height: 0.79,
    contentDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 0.015,
    backgroundOpacity: 0
  })

  const controlsRow = new ThreeMeshUI.Block({
    width: 1.58,
    height: 0.075,
    contentDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 0.014,
    backgroundOpacity: 0
  })

  controlsRow.add(
    makeButton({
      label: 'Font',
      width: 0.25,
      height: 0.066,
      onClick: () => {
        state.fontName = cycleOption(FONT_NAMES, state.fontName)
        hubPanel.set({
          fontFamily: state.fontName,
          fontTexture: state.fontName
        })
        headerFontBadge._label.set({ content: `Font: ${state.fontName}` })
        applyTypographyDemo()
      }
    }),
    makeButton({
      label: 'TextAlign',
      width: 0.25,
      height: 0.066,
      onClick: () => {
        state.textAlign = cycleOption(TEXT_ALIGN_OPTIONS, state.textAlign)
        applyTypographyDemo()
      }
    }),
    makeButton({
      label: 'WhiteSpace',
      width: 0.25,
      height: 0.066,
      onClick: () => {
        state.whiteSpace = cycleOption(WHITESPACE_OPTIONS, state.whiteSpace)
        applyTypographyDemo()
      }
    }),
    makeButton({
      label: 'Kerning',
      width: 0.25,
      height: 0.066,
      onClick: () => {
        state.fontKerning =
          state.fontKerning === 'normal' ? 'none' : 'normal'
        applyTypographyDemo()
      }
    }),
    makeButton({
      label: 'Tracking',
      width: 0.25,
      height: 0.066,
      onClick: () => {
        state.letterSpacing = cycleOption(
          LETTER_SPACING_OPTIONS,
          state.letterSpacing
        )
        applyTypographyDemo()
      }
    }),
    makeButton({
      label: 'BestFit',
      width: 0.25,
      height: 0.066,
      onClick: () => {
        state.bestFit = cycleOption(BEST_FIT_OPTIONS, state.bestFit)
        applyTypographyDemo()
      }
    })
  )

  typoReadout = new ThreeMeshUI.Text({
    content: '',
    fontSize: 0.02,
    fontColor: new THREE.Color(COLORS.accent)
  })

  const readoutBar = new ThreeMeshUI.Block({
    width: 1.58,
    height: 0.056,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 0.014,
    backgroundColor: new THREE.Color(COLORS.bgCard),
    backgroundOpacity: 0.85
  }).add(typoReadout)

  const midRow = new ThreeMeshUI.Block({
    width: 1.58,
    height: 0.61,
    contentDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'stretch',
    gap: 0.02,
    backgroundOpacity: 0
  })

  // Flowing MSDF text + InlineBlock icons
  const textBox = new ThreeMeshUI.Block({
    width: 0.98,
    height: 0.61,
    padding: 0.03,
    borderRadius: 0.022,
    borderWidth: 0.003,
    borderColor: new THREE.Color(COLORS.borderSubtle),
    backgroundColor: new THREE.Color(0x0f172a),
    backgroundOpacity: 0.92,
    justifyContent: 'center',
    textAlign: state.textAlign,
    whiteSpace: state.whiteSpace
  })

  const inlineThree = new ThreeMeshUI.InlineBlock({
    width: 0.065,
    height: 0.065,
    backgroundTexture: threejsTex,
    backgroundSize: 'contain',
    backgroundColor: new THREE.Color(0xffffff),
    backgroundOpacity: 1
  })
  const inlineViper = new ThreeMeshUI.InlineBlock({
    width: 0.095,
    height: 0.065,
    borderRadius: 0.012,
    backgroundTexture: viperTex,
    backgroundSize: 'cover',
    backgroundOpacity: 1
  })

  typoSampleText = new ThreeMeshUI.Text({
    content:
      'MSDF typography stays crisp in VR!   AV Wa Yo  — test kerning & tracking.  ',
    fontSize: 0.031,
    interLine: 0.01,
    fontColor: new THREE.Color(COLORS.textMain)
  })

  const textMiddle = new ThreeMeshUI.Text({
    content: '  InlineBlock icons flow right inside text:  ',
    fontSize: 0.027,
    fontColor: new THREE.Color(COLORS.accent)
  })
  const textEnd = new ThreeMeshUI.Text({
    content: '  and multi-line   spaces\nrespect whiteSpace.',
    fontSize: 0.027,
    fontColor: new THREE.Color(COLORS.textMuted)
  })

  textBox.add(typoSampleText, inlineThree, textMiddle, inlineViper, textEnd)
  textBox._sample = textBox

  // BestFit showcase box
  const bestFitBox = new ThreeMeshUI.Block({
    width: 0.56,
    height: 0.61,
    padding: 0.03,
    borderRadius: 0.022,
    borderWidth: 0.004,
    borderColor: new THREE.Color(COLORS.accentAlt),
    backgroundColor: new THREE.Color(0x111827),
    backgroundOpacity: 0.92,
    justifyContent: 'center',
    alignItems: 'center',
    textAlign: 'center',
    bestFit: state.bestFit
  })

  typoBestFitText = new ThreeMeshUI.Text({
    content: 'BestFit\nautomatically scales MSDF glyphs to fill this box!',
    fontSize: 0.08,
    fontColor: new THREE.Color(0xe0e7ff)
  })
  bestFitBox.add(typoBestFitText)
  view._textBox = textBox
  view._bestFitBox = bestFitBox

  midRow.add(textBox, bestFitBox)
  view.add(controlsRow, readoutBar, midRow)
  applyTypographyDemo()

  return view
}

function applyTypographyDemo() {
  const view = tabViews.typography

  if (view) {
    view._textBox.set({
      textAlign: state.textAlign,
      whiteSpace: state.whiteSpace,
      fontKerning: state.fontKerning,
      letterSpacing: state.letterSpacing
    })
    view._bestFitBox.set({
      bestFit: state.bestFit
    })
  }

  typoReadout.set({
    content:
      `font: ${state.fontName}  |  align: ${state.textAlign}  |  `
      + `whiteSpace: ${state.whiteSpace}  |  kerning: ${state.fontKerning}  |  `
      + `tracking: ${state.letterSpacing}  |  bestFit: ${state.bestFit}`
  })
}

function buildEffectsTab() {
  const view = new ThreeMeshUI.Block({
    width: 1.6,
    height: 0.79,
    contentDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 0.015,
    backgroundOpacity: 0
  })

  const controlsRow = new ThreeMeshUI.Block({
    width: 1.58,
    height: 0.075,
    contentDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 0.014,
    backgroundOpacity: 0
  })

  controlsRow.add(
    makeButton({
      label: 'bgSize',
      width: 0.28,
      height: 0.066,
      onClick: () => {
        state.backgroundSize = cycleOption(
          BG_SIZE_OPTIONS,
          state.backgroundSize
        )
        applyEffectsDemo()
      }
    }),
    makeButton({
      label: 'Swap Texture',
      width: 0.28,
      height: 0.066,
      onClick: () => {
        state.backgroundTextureName =
          state.backgroundTextureName === 'uv_grid' ? 'viper' : 'uv_grid'
        applyEffectsDemo()
      }
    }),
    makeButton({
      label: 'Gradient Angle',
      width: 0.3,
      height: 0.066,
      onClick: () => {
        state.gradientAngle = cycleOption(
          GRADIENT_ANGLES,
          state.gradientAngle
        )
        applyEffectsDemo()
      }
    }),
    makeButton({
      label: 'Border Radius',
      width: 0.3,
      height: 0.066,
      onClick: () => {
        state.borderRadiusPreset =
          (state.borderRadiusPreset + 1) % BORDER_RADIUS_PRESETS.length
        applyEffectsDemo()
      }
    }),
    makeButton({
      label: 'Anim Border',
      width: 0.3,
      height: 0.066,
      onClick: (btn) => {
        state.animateBorder = !state.animateBorder
        setButtonActive(btn, state.animateBorder)
      }
    })
  )

  mediaReadout = new ThreeMeshUI.Text({
    content: '',
    fontSize: 0.021,
    fontColor: new THREE.Color(COLORS.accent)
  })

  const readoutBar = new ThreeMeshUI.Block({
    width: 1.58,
    height: 0.056,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 0.014,
    backgroundColor: new THREE.Color(COLORS.bgCard),
    backgroundOpacity: 0.85
  }).add(mediaReadout)

  const midRow = new ThreeMeshUI.Block({
    width: 1.58,
    height: 0.61,
    contentDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'stretch',
    gap: 0.02,
    backgroundOpacity: 0
  })

  // Background texture card
  mediaCard = new ThreeMeshUI.Block({
    width: 0.56,
    height: 0.61,
    padding: 0.025,
    borderRadius: 0.026,
    borderWidth: 0.005,
    borderColor: new THREE.Color(COLORS.accent),
    backgroundTexture: uvGridTex,
    backgroundSize: state.backgroundSize,
    backgroundColor: new THREE.Color(0xffffff),
    backgroundOpacity: 1,
    justifyContent: 'end',
    alignItems: 'center'
  })
  mediaCard.add(
    new ThreeMeshUI.Block({
      width: 0.48,
      height: 0.08,
      borderRadius: 0.016,
      backgroundColor: new THREE.Color(0x0b1220),
      backgroundOpacity: 0.82,
      justifyContent: 'center',
      alignItems: 'center'
    }).add(
      new ThreeMeshUI.Text({
        content: 'backgroundTexture + backgroundSize',
        fontSize: 0.02,
        fontColor: new THREE.Color(0xffffff)
      })
    )
  )

  // Gradient + animated border card
  mediaBorderCard = new ThreeMeshUI.Block({
    width: 0.44,
    height: 0.61,
    padding: 0.025,
    borderRadius: BORDER_RADIUS_PRESETS[state.borderRadiusPreset].value,
    borderWidth: 0.012,
    borderColor: new THREE.Color(COLORS.accent),
    borderOpacity: 1,
    backgroundGradient: {
      colors: [new THREE.Color(0x312e81), new THREE.Color(0x0284c7)],
      angle: state.gradientAngle
    },
    backgroundOpacity: 0.96,
    justifyContent: 'center',
    alignItems: 'center',
    textAlign: 'center'
  })
  mediaBorderCard.add(
    new ThreeMeshUI.Text({
      content: 'Animated\nBorder &\nGradient\nShader',
      fontSize: 0.036,
      interLine: 0.008,
      fontColor: new THREE.Color(0xffffff)
    })
  )

  // hiddenOverflow scroll viewport
  const scrollColumn = new ThreeMeshUI.Block({
    width: 0.52,
    height: 0.61,
    contentDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 0.012,
    backgroundOpacity: 0
  })

  const scrollViewport = new ThreeMeshUI.Block({
    width: 0.52,
    height: 0.51,
    padding: 0.02,
    borderRadius: 0.022,
    borderWidth: 0.004,
    borderColor: new THREE.Color(COLORS.warn),
    backgroundColor: new THREE.Color(0x0f172a),
    backgroundOpacity: 0.92,
    hiddenOverflow: true,
    justifyContent: 'start',
    alignItems: 'center'
  })

  scrollContent = new ThreeMeshUI.Block({
    width: 0.46,
    height: 0.96,
    padding: 0.018,
    contentDirection: 'column',
    justifyContent: 'start',
    alignItems: 'start',
    backgroundOpacity: 0,
    offset: 0.001
  })
  scrollContent.autoLayout = false
  scrollContent.position.set(0, -0.22, 0.001)

  const lines = []

  for (let i = 1; i <= 16; i += 1) {
    lines.push(`${String(i).padStart(2, '0')}. Clipped item via hiddenOverflow`)
  }

  scrollContent.add(
    new ThreeMeshUI.Text({
      content: lines.join('\n'),
      fontSize: 0.023,
      interLine: 0.016,
      fontColor: new THREE.Color(0xfef3c7)
    })
  )
  scrollViewport.add(scrollContent)

  const scrollBtns = new ThreeMeshUI.Block({
    width: 0.52,
    height: 0.072,
    contentDirection: 'row',
    justifyContent: 'space-between',
    gap: 0.016,
    backgroundOpacity: 0
  })

  scrollBtns.add(
    makeButton({
      label: 'Scroll Up ▲',
      width: 0.25,
      height: 0.066,
      fontSize: 0.022,
      onClick: () => {
        state.scrollIndex = Math.max(0, state.scrollIndex - 1)
        scrollContent.position.y = -0.22 + state.scrollIndex * 0.08
      }
    }),
    makeButton({
      label: 'Scroll Down ▼',
      width: 0.25,
      height: 0.066,
      fontSize: 0.022,
      onClick: () => {
        state.scrollIndex = Math.min(6, state.scrollIndex + 1)
        scrollContent.position.y = -0.22 + state.scrollIndex * 0.08
      }
    })
  )

  scrollColumn.add(scrollViewport, scrollBtns)
  midRow.add(mediaCard, mediaBorderCard, scrollColumn)
  view.add(controlsRow, readoutBar, midRow)
  applyEffectsDemo()

  return view
}

function applyEffectsDemo() {
  const tex = state.backgroundTextureName === 'uv_grid' ? uvGridTex : viperTex
  const radiusPreset = BORDER_RADIUS_PRESETS[state.borderRadiusPreset]

  mediaCard.set({
    backgroundTexture: tex,
    backgroundSize: state.backgroundSize
  })
  mediaBorderCard.set({
    backgroundGradient: {
      colors: [new THREE.Color(0x312e81), new THREE.Color(0x0284c7)],
      angle: state.gradientAngle
    },
    borderRadius: radiusPreset.value
  })
  mediaReadout.set({
    content:
      `bgSize: ${state.backgroundSize}  |  tex: ${state.backgroundTextureName}  |  `
      + `gradientAngle: ${state.gradientAngle}°  |  radius: ${radiusPreset.label}`
  })
}

function buildInputTab() {
  const view = new ThreeMeshUI.Block({
    width: 1.6,
    height: 0.79,
    contentDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 0.018,
    backgroundOpacity: 0
  })

  const langRow = new ThreeMeshUI.Block({
    width: 1.58,
    height: 0.078,
    contentDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 0.012,
    backgroundOpacity: 0
  })

  KEYBOARD_LANGS.forEach((lang) => {
    const btn = makeButton({
      label: lang.label,
      width: 0.19,
      height: 0.068,
      fontSize: 0.023,
      activeColor: COLORS.success,
      onClick: () => {
        state.keyboardLang = lang.code
        rebuildKeyboard(lang.code)
        Object.entries(langButtons).forEach(([code, b]) => {
          setButtonActive(b, code === lang.code)
        })
      },
      logName: `lang:${lang.code}`
    })

    langButtons[lang.code] = btn
    langRow.add(btn)
  })
  setButtonActive(langButtons[state.keyboardLang], true)

  const clearBtn = makeButton({
    label: 'Clear',
    width: 0.18,
    height: 0.068,
    fontSize: 0.023,
    baseColor: 0x7f1d1d,
    hoverColor: 0x991b1b,
    onClick: () => {
      state.typedText = ''
      updateInputPreview()
    }
  })

  langRow.add(clearBtn)

  const inputBox = new ThreeMeshUI.Block({
    width: 1.58,
    height: 0.56,
    padding: 0.035,
    borderRadius: 0.026,
    borderWidth: 0.004,
    borderColor: new THREE.Color(COLORS.success),
    backgroundColor: new THREE.Color(0x0f172a),
    backgroundOpacity: 0.94,
    hiddenOverflow: true,
    justifyContent: 'start',
    alignItems: 'start',
    textAlign: 'left',
    whiteSpace: 'pre-wrap'
  })

  inputPreviewText = new ThreeMeshUI.Text({
    content: state.typedText,
    fontSize: 0.044,
    interLine: 0.014,
    fontColor: new THREE.Color(COLORS.textMain)
  })
  inputBox.add(inputPreviewText)

  inputStatusText = new ThreeMeshUI.Text({
    content: `Keyboard: ${state.keyboardLang.toUpperCase()}  |  Toggle the 3D keyboard dock below to type!`,
    fontSize: 0.022,
    fontColor: new THREE.Color(COLORS.textMuted)
  })

  const statusBar = new ThreeMeshUI.Block({
    width: 1.58,
    height: 0.068,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 0.016,
    backgroundColor: new THREE.Color(COLORS.bgCard),
    backgroundOpacity: 0.85
  }).add(inputStatusText)

  view.add(langRow, inputBox, statusBar)

  return view
}

function updateInputPreview() {
  if (inputPreviewText) {
    inputPreviewText.set({
      content: state.typedText.length > 0 ? state.typedText : ' '
    })
  }

  if (inputStatusText) {
    inputStatusText.set({
      content:
        `Layout: ${state.keyboardLang.toUpperCase()}  |  `
        + `Chars: ${state.typedText.length}  |  `
        + 'Supports shift, symbols, charset, enter, backspace'
    })
  }
}

function buildRightPanel() {
  rightPanel = new ThreeMeshUI.Block({
    width: 0.78,
    height: 1.02,
    padding: 0.03,
    gap: 0.02,
    contentDirection: 'column',
    justifyContent: 'start',
    alignItems: 'center',
    fontFamily: 'Roboto',
    fontTexture: 'Roboto',
    borderRadius: [0.02, 0.05, 0.05, 0.02],
    borderWidth: 0.005,
    borderColor: new THREE.Color(COLORS.success),
    borderOpacity: 0.7,
    backgroundGradient: {
      colors: [new THREE.Color(0x0f172a), new THREE.Color(0x1e293b)],
      angle: 200
    },
    backgroundOpacity: 0.94,
    side: THREE.DoubleSide
  })
  rightPanel.position.set(1.37, 1.12, -1.62)
  rightPanel.rotation.y = -0.38
  scene.add(rightPanel)

  rightPanel.add(
    new ThreeMeshUI.Block({
      width: 0.7,
      height: 0.1,
      contentDirection: 'column',
      justifyContent: 'center',
      alignItems: 'start',
      backgroundOpacity: 0
    }).add(
      new ThreeMeshUI.Text({
        content: 'Diagnostics',
        fontSize: 0.044,
        fontColor: new THREE.Color(COLORS.success)
      }),
      new ThreeMeshUI.Text({
        content: '\nonAfterUpdate & InteractionManager log',
        fontSize: 0.019,
        fontColor: new THREE.Color(COLORS.textMuted)
      })
    )
  )

  onAfterCounterText = new ThreeMeshUI.Text({
    content: 'onAfterUpdate calls: 0',
    fontSize: 0.025,
    fontColor: new THREE.Color(COLORS.warn)
  })
  rightPanel.add(
    new ThreeMeshUI.Block({
      width: 0.7,
      height: 0.072,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 0.018,
      backgroundColor: new THREE.Color(COLORS.bgPanelAlt),
      backgroundOpacity: 0.9
    }).add(onAfterCounterText)
  )

  diagStatsText = new ThreeMeshUI.Text({
    content: '',
    fontSize: 0.021,
    interLine: 0.01,
    fontColor: new THREE.Color(COLORS.textMain)
  })
  rightPanel.add(
    new ThreeMeshUI.Block({
      width: 0.7,
      height: 0.28,
      padding: 0.022,
      borderRadius: 0.02,
      backgroundColor: new THREE.Color(COLORS.bgPanelAlt),
      backgroundOpacity: 0.82,
      justifyContent: 'center',
      alignItems: 'start',
      textAlign: 'left'
    }).add(diagStatsText)
  )

  const logBox = new ThreeMeshUI.Block({
    width: 0.7,
    height: 0.41,
    padding: 0.02,
    borderRadius: 0.02,
    borderWidth: 0.003,
    borderColor: new THREE.Color(COLORS.borderSubtle),
    backgroundColor: new THREE.Color(0x020617),
    backgroundOpacity: 0.92,
    hiddenOverflow: true,
    justifyContent: 'start',
    alignItems: 'start',
    textAlign: 'left',
    whiteSpace: 'pre-wrap'
  })

  diagLogText = new ThreeMeshUI.Text({
    content: LOG_ENTRIES.join('\n'),
    fontSize: 0.019,
    interLine: 0.01,
    fontColor: new THREE.Color(0x86efac)
  })
  logBox.add(diagLogText)
  rightPanel.add(logBox)
}

function refreshDiagnostics() {
  if (!diagStatsText) {
    return
  }

  const hasFonts = ['Roboto', 'Saira', 'Rye']
    .filter((f) => ThreeMeshUI.FontLibrary.hasFont(f))
    .join(', ')

  diagStatsText.set({
    content:
      `Tab: ${state.activeTab}\n`
      + `Font: ${state.fontName} (RGSS: ${state.supersampling})\n`
      + `Fonts loaded: ${hasFonts}\n`
      + `Layout: ${state.contentDirection} / ${state.justifyContent}\n`
      + `Align: ${state.alignItems}  |  gap: ${state.gap}\n`
      + `bgSize: ${state.backgroundSize}  |  KB: ${state.keyboardLang}`
  })
}

function switchTab(tabId) {
  state.activeTab = tabId

  Object.entries(tabViews).forEach(([id, view]) => {
    view.visible = id === tabId
  })

  Object.entries(tabButtons).forEach(([id, btn]) => {
    setButtonActive(btn, id === tabId)
  })

  if (tabId === 'input') {
    setKeyboardVisible(true)
  }

  refreshDiagnostics()
}

function setKeyboardVisible(visible) {
  state.keyboardVisible = visible

  if (keyboard) {
    keyboard.visible = visible
  }

  if (keyboardToggleBtn) {
    keyboardToggleBtn._labelText.set({
      content: `Keyboard: ${visible ? 'ON' : 'OFF'}`
    })
    setButtonActive(keyboardToggleBtn, visible)
  }
}

function disposeKeyboardKeys() {
  if (!keyboard) {
    return
  }

  keyboard.keys.forEach((key) => {
    interaction.remove(key)
  })
  scene.remove(keyboard)
  keyboard.traverse((child) => {
    if (child.dispose && child !== keyboard) {
      child.dispose()
    }
  })
  keyboard = null
}

function rebuildKeyboard(lang) {
  disposeKeyboardKeys()
  buildKeyboard(lang)
  pushLog(`keyboard: ${lang}`)
  updateInputPreview()
}

function buildKeyboard(language) {
  keyboard = new ThreeMeshUI.Keyboard({
    language,
    fontFamily: 'Roboto',
    fontTexture: 'Roboto',
    fontSize: 0.032,
    backgroundColor: new THREE.Color(0x0f172a),
    backgroundOpacity: 0.96,
    borderRadius: 0.03,
    borderWidth: 0.004,
    borderColor: new THREE.Color(COLORS.accent),
    backspaceTexture: BackspaceIcon,
    shiftTexture: ShiftIcon,
    enterTexture: EnterIcon
  })
  keyboard.position.set(0, 0.42, -1.26)
  keyboard.rotation.x = -0.58
  keyboard.visible = state.keyboardVisible
  scene.add(keyboard)

  keyboard.keys.forEach((key) => {
    key.setupState({
      state: 'idle',
      attributes: {
        offset: 0.001,
        backgroundColor: new THREE.Color(COLORS.btnIdle),
        backgroundOpacity: 1
      }
    })
    key.setupState({
      state: 'hovered',
      attributes: {
        offset: 0.003,
        backgroundColor: new THREE.Color(COLORS.btnHover),
        backgroundOpacity: 1
      }
    })
    key.setupState({
      state: 'selected',
      attributes: {
        offset: 0,
        backgroundColor: new THREE.Color(COLORS.success),
        backgroundOpacity: 1
      }
    })
    key.setState('idle')

    interaction.add(key, {
      onClick: () => {
        if (key.info.command) {
          switch (key.info.command) {
            case 'switch':
              keyboard.setNextPanel()
              break
            case 'switch-set':
              keyboard.setNextCharset()
              break
            case 'enter':
              state.typedText += '\n'
              break
            case 'space':
              state.typedText += ' '
              break
            case 'backspace':
              state.typedText = state.typedText.slice(0, -1)
              break
            case 'shift':
              keyboard.toggleCase()
              break
          }
        } else if (key.info.input) {
          state.typedText += key.info.input
        }

        updateInputPreview()
      }
    })
  })
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
}

let lastCounterRefresh = 0

function loop() {
  const now = performance.now() / 1000

  if (startTime === 0) {
    startTime = now
    lastTime = now
  }

  const delta = Math.min(now - lastTime, 0.1)
  const elapsed = now - startTime

  lastTime = now

  if (!state.paused) {
    stageGroup.rotation.y += delta * 0.85
    stageGroup.rotation.x += delta * 0.4
  }

  if (state.occluderEnabled) {
    occluderMesh.position.x = Math.sin(elapsed * 0.9) * 0.85
  }

  if (state.animateBorder && tabViews.effects && tabViews.effects.visible) {
    const wave = Math.sin(elapsed * 2.2)

    mediaBorderCard.set({
      borderWidth: 0.012 + 0.008 * wave,
      borderColor: new THREE.Color(
        0.35 + 0.45 * wave,
        0.65 + 0.25 * Math.cos(elapsed * 1.5),
        1
      )
    })
  }

  if (elapsed - lastCounterRefresh > 0.25) {
    lastCounterRefresh = elapsed

    if (onAfterCounterText) {
      onAfterCounterText.set({
        content: `onAfterUpdate calls: ${state.updateCount}`
      })
    }
  }

  ThreeMeshUI.update(delta)
  controls.update()
  renderer.render(scene, camera)

  if (renderer.xr.isPresenting) {
    vrControl.setFromController(0, controllerRay)

    const hit = interaction.updateFromRay(controllerRay, vrSelectState)

    if (hit) {
      vrControl.setPointerAt(0, hit.point)
    }
  } else {
    interaction.update()
  }
}
