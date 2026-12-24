import * as THREE from 'three'
import {
  type AlignItemsValue,
  type BackgroundSizeValue,
  type BestFitValue,
  Block,
  type BorderRadiusValue,
  type ContentDirectionValue,
  type Disposable,
  type EasingFunction,
  Easings,
  type FontKerningValue,
  FontLibrary,
  InlineBlock,
  InteractionManager,
  type JustifyContentValue,
  Keyboard,
  Text,
  type TextAlignValue,
  update,
  type WhitespaceValue,
} from 'three-vr-ui'
import BackspaceIcon from './assets/backspace.png'
import EnterIcon from './assets/enter.png'
import ShiftIcon from './assets/shift.png'
import ViperTexUrl from './assets/spiny_bush_viper.jpg'
import ThreejsTexUrl from './assets/threejs.png'
import UvGridTexUrl from './assets/uv_grid.jpg'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT, RYE_FONT, SAIRA_FONT } from './utils/fonts.ts'
import ShadowedLight from './utils/ShadowedLight.ts'
import VRControl from './utils/VRControl.ts'

type TabId = 'layout' | 'typography' | 'effects' | 'input'
type FontName = 'Roboto' | 'Saira' | 'Rye'
type BackgroundTextureName = 'uv_grid' | 'viper'

interface ShowcaseState {
  activeTab: TabId
  fontName: FontName
  supersampling: boolean
  keyboardVisible: boolean
  keyboardLang: string
  shapeIndex: number
  wireframe: boolean
  paused: boolean
  occluderEnabled: boolean
  contentDirection: ContentDirectionValue
  justifyContent: JustifyContentValue
  alignItems: AlignItemsValue
  gap: number
  textAlign: TextAlignValue
  whiteSpace: WhitespaceValue
  fontKerning: FontKerningValue
  letterSpacing: number
  bestFit: BestFitValue
  backgroundSize: BackgroundSizeValue
  backgroundTextureName: BackgroundTextureName
  gradientAngle: number
  borderRadiusPreset: number
  animateBorder: boolean
  scrollIndex: number
  updateCount: number
  typedText: string
}

interface LabeledButton {
  block: Block
  label: Text
}

interface MakeButtonOptions {
  label: string
  width?: number
  height?: number
  fontSize?: number
  borderRadius?: BorderRadiusValue
  baseColor?: number
  activeColor?: number
  hoverColor?: number
  onClick?: (btn: LabeledButton) => void
  easing?: EasingFunction
  logName?: string
}

interface BorderRadiusPreset {
  readonly label: string
  readonly value: BorderRadiusValue
}

interface KeyboardLangOption {
  readonly label: string
  readonly code: string
}

const FONT_NAMES: readonly FontName[] = ['Roboto', 'Saira', 'Rye']
const CONTENT_DIRECTIONS: readonly ContentDirectionValue[] = [
  'row',
  'row-reverse',
  'column',
  'column-reverse',
]
const JUSTIFY_OPTIONS: readonly JustifyContentValue[] = [
  'start',
  'center',
  'end',
  'space-around',
  'space-between',
  'space-evenly',
]
const ALIGN_OPTIONS: readonly AlignItemsValue[] = [
  'start',
  'center',
  'end',
  'stretch',
]
const GAP_OPTIONS: readonly number[] = [0.008, 0.025, 0.045]
const TEXT_ALIGN_OPTIONS: readonly TextAlignValue[] = [
  'left',
  'center',
  'right',
  'justify',
  'justify-left',
  'justify-right',
  'justify-center',
]
const WHITESPACE_OPTIONS: readonly WhitespaceValue[] = [
  'normal',
  'pre-line',
  'pre-wrap',
  'nowrap',
]
const LETTER_SPACING_OPTIONS: readonly number[] = [0, 0.006, 0.015]
const BEST_FIT_OPTIONS: readonly BestFitValue[] = [
  'auto',
  'shrink',
  'grow',
  'none',
]
const BG_SIZE_OPTIONS: readonly BackgroundSizeValue[] = [
  'cover',
  'contain',
  'stretch',
]
const GRADIENT_ANGLES: readonly number[] = [0, 45, 90, 135, 180, 270]
const BORDER_RADIUS_PRESETS: readonly BorderRadiusPreset[] = [
  { label: 'Asym', value: [0.06, 0.01, 0.06, 0.01] },
  { label: 'Pill', value: 0.08 },
  { label: 'Sharp', value: 0 },
]
const KEYBOARD_LANGS: readonly KeyboardLangOption[] = [
  { label: 'EN', code: 'eng' },
  { label: 'ES', code: 'es' },
  { label: 'FR', code: 'fr' },
  { label: 'DE', code: 'de' },
  { label: 'RU', code: 'ru' },
  { label: 'EL', code: 'el' },
  { label: 'NORD', code: 'nord' },
]
const SHAPES: readonly string[] = ['Icosahedron', 'TorusKnot', 'Box', 'Cone']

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
  borderSubtle: 0x475569,
} as const

function cycleOption<T>(list: readonly T[], current: T): T {
  const idx = list.indexOf(current)

  return list[(idx + 1) % list.length]
}

function isDisposable(obj: THREE.Object3D): obj is THREE.Object3D & Disposable {
  return 'dispose' in obj && typeof obj.dispose === 'function'
}

window.addEventListener('load', init)

function init(): void {
  const { scene, camera, renderer, controls, room, start } = createDemoScene({
    backgroundColor: 0x111827,
    fov: 58,
    far: 50,
    cameraPosition: [0, 1.25, 1.25],
    controlsTarget: [0, 1.05, -1.75],
    outputColorSpace: THREE.SRGBColorSpace,
    roomSize: [8, 5, 8],
    roomSegments: [12, 8, 12],
    autoUpdateUI: false,
  })

  scene.fog = new THREE.Fog(0x111827, 4.5, 14)

  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.minDistance = 0.6
  controls.maxDistance = 6
  controls.update()

  if (room && room.material instanceof THREE.LineBasicMaterial) {
    room.material.color.setHex(0x334155)
    room.material.transparent = true
    room.material.opacity = 0.6
  }

  const { light } = ShadowedLight({
    z: 6,
    y: 5,
    width: 6,
    bias: -0.0001,
  })
  const hemLight = new THREE.HemisphereLight(0x94a3b8, 0x1e293b, 0.9)

  scene.add(light, hemLight)

  const vrControl = VRControl(renderer)

  scene.add(vrControl.controllerGrips[0], vrControl.controllers[0])

  let vrSelectState = false
  const controllerRay = new THREE.Ray()

  vrControl.controllers[0].addEventListener('selectstart', () => {
    vrSelectState = true
  })
  vrControl.controllers[0].addEventListener('selectend', () => {
    vrSelectState = false
  })

  const state: ShowcaseState = {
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
    typedText: 'Hello VR UI!\nType with the 3D keyboard.',
  }

  const logEntries: string[] = [
    'Ready — hover or click any control',
    'FontLibrary: Roboto, Saira, Rye loaded',
    'InteractionManager active (mouse + XR)',
    'Tip: toggle Keyboard or Occluder',
  ]

  const textureLoader = new THREE.TextureLoader()
  const threejsTex = textureLoader.load(ThreejsTexUrl)
  const viperTex = textureLoader.load(ViperTexUrl)
  const uvGridTex = textureLoader.load(UvGridTexUrl)

  threejsTex.colorSpace = THREE.SRGBColorSpace
  viperTex.colorSpace = THREE.SRGBColorSpace
  uvGridTex.colorSpace = THREE.SRGBColorSpace

  const robotoTex = textureLoader.load(ROBOTO_FONT.fontTexture)
  const sairaTex = textureLoader.load(SAIRA_FONT.fontTexture)
  const ryeTex = textureLoader.load(RYE_FONT.fontTexture)

  FontLibrary.addFont('Roboto', ROBOTO_FONT.fontFamily, robotoTex)
  FontLibrary.addFont('Saira', SAIRA_FONT.fontFamily, sairaTex)
  FontLibrary.addFont('Rye', RYE_FONT.fontFamily, ryeTex)

  const occluderMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.45, 0.06),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.55,
      roughness: 0.25,
      metalness: 0.2,
    }),
  )

  occluderMesh.position.set(0, 1.25, -1.1)
  occluderMesh.visible = false
  scene.add(occluderMesh)

  const interaction = new InteractionManager({
    camera,
    domElement: renderer.domElement,
    occluders: [occluderMesh],
  })

  let diagStatsText: Text | null = null
  let diagLogText: Text | null = null
  let onAfterCounterText: Text | null = null
  let keyboard: Keyboard | null = null
  let keyboardToggleBtn: LabeledButton | null = null
  let inputPreviewText: Text | null = null
  let inputStatusText: Text | null = null

  const pushLog = (message: string): void => {
    const now = new Date()
    const hh = String(now.getMinutes()).padStart(2, '0')
    const ss = String(now.getSeconds()).padStart(2, '0')

    logEntries.unshift(`[${hh}:${ss}] ${message}`)

    if (logEntries.length > 9) {
      logEntries.length = 9
    }

    if (diagLogText) {
      diagLogText.set({ content: logEntries.join('\n') })
    }
  }

  const refreshDiagnostics = (): void => {
    if (!diagStatsText) {
      return
    }

    const hasFonts = FONT_NAMES.filter((f) => FontLibrary.hasFont(f)).join(', ')

    diagStatsText.set({
      content:
        `Tab: ${state.activeTab}\n`
        + `Font: ${state.fontName} (RGSS: ${state.supersampling})\n`
        + `Fonts loaded: ${hasFonts}\n`
        + `Layout: ${state.contentDirection} / ${state.justifyContent}\n`
        + `Align: ${state.alignItems}  |  gap: ${state.gap}\n`
        + `bgSize: ${state.backgroundSize}  |  KB: ${state.keyboardLang}`,
    })
  }

  const setButtonActive = (
    button: LabeledButton | null,
    isActive: boolean,
  ): void => {
    if (!button) {
      return
    }

    button.block.setState(isActive ? 'active' : 'idle')
  }

  const makeButton = (options: MakeButtonOptions): LabeledButton => {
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
      easing = Easings.easeOutCubic,
      logName,
    } = options

    const block = new Block({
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
      offset: 0.001,
    })

    const labelText = new Text({
      content: label,
      fontSize,
      fontColor: new THREE.Color(COLORS.textMain),
    })

    block.add(labelText)

    const labeledButton: LabeledButton = { block, label: labelText }
    const transition = { duration: 0.14, easing }

    block.setupState({
      state: 'idle',
      attributes: {
        offset: 0.001,
        backgroundColor: new THREE.Color(baseColor),
        backgroundOpacity: 0.92,
        borderColor: new THREE.Color(COLORS.borderSubtle),
        borderOpacity: 0.75,
        fontColor: new THREE.Color(COLORS.textMain),
      },
      transition,
    })

    block.setupState({
      state: 'hovered',
      attributes: {
        offset: 0.004,
        backgroundColor: new THREE.Color(hoverColor),
        backgroundOpacity: 1,
        borderColor: new THREE.Color(COLORS.accent),
        borderOpacity: 1,
        fontColor: new THREE.Color(0xffffff),
      },
      transition,
    })

    block.setupState({
      state: 'selected',
      attributes: {
        offset: 0,
        backgroundColor: new THREE.Color(COLORS.btnPress),
        backgroundOpacity: 1,
        borderColor: new THREE.Color(0xbae6fd),
        borderOpacity: 1,
        fontColor: new THREE.Color(0xffffff),
      },
      transition: { duration: 0.07, easing: Easings.easeOutQuad },
    })

    block.setupState({
      state: 'active',
      attributes: {
        offset: 0.003,
        backgroundColor: new THREE.Color(activeColor),
        backgroundOpacity: 1,
        borderColor: new THREE.Color(0xe0f2fe),
        borderOpacity: 1,
        fontColor: new THREE.Color(0x0b1220),
      },
      transition,
    })

    block.setState('idle')

    const tag = logName ?? label

    interaction.add(block, {
      onHover: () => pushLog(`hover: ${tag}`),
      onClick: () => {
        pushLog(`click: ${tag}`)
        onClick?.(labeledButton)
        refreshDiagnostics()
      },
    })

    return labeledButton
  }

  // 3D Stage Meshes
  const stageGroup = new THREE.Group()

  stageGroup.position.set(-1.35, 1.82, -1.62)
  scene.add(stageGroup)

  const stageMaterials: THREE.MeshStandardMaterial[] = [
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      flatShading: true,
      roughness: 0.25,
      metalness: 0.35,
    }),
    new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      roughness: 0.2,
      metalness: 0.55,
    }),
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      roughness: 0.3,
      metalness: 0.25,
    }),
    new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      roughness: 0.25,
      metalness: 0.3,
    }),
  ]

  const stageMeshes: THREE.Mesh[] = [
    new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), stageMaterials[0]),
    new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.11, 0.036, 96, 16),
      stageMaterials[1],
    ),
    new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), stageMaterials[2]),
    new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.28, 16), stageMaterials[3]),
  ]

  stageMeshes.forEach((mesh, i) => {
    mesh.visible = i === 0
    stageGroup.add(mesh)
  })

  // Left Panel
  const leftPanel = new Block({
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
      angle: 160,
    },
    backgroundOpacity: 0.94,
    side: THREE.DoubleSide,
  })

  leftPanel.position.set(-1.35, 1.12, -1.62)
  leftPanel.rotation.y = 0.38
  scene.add(leftPanel)

  const badgeNode = new Block({
    width: 0.19,
    height: 0.052,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 0.026,
    borderWidth: 0.003,
    borderColor: new THREE.Color(0xfef08a),
    backgroundColor: new THREE.Color(0xca8a04),
    backgroundOpacity: 0.95,
    offset: 0.006,
  })

  badgeNode.autoLayout = false
  badgeNode.position.set(0.24, 0.49, 0.008)
  badgeNode.add(
    new Text({
      content: 'autoLayout: false',
      fontSize: 0.017,
      fontColor: new THREE.Color(0x0b1220),
    }),
  )
  leftPanel.add(badgeNode)

  leftPanel.add(
    new Block({
      width: 0.64,
      height: 0.11,
      justifyContent: 'center',
      alignItems: 'start',
      backgroundOpacity: 0,
      contentDirection: 'column',
      gap: 0.006,
    }).add(
      new Text({
        content: '3D Stage',
        fontSize: 0.044,
        fontColor: new THREE.Color(COLORS.accent),
      }),
      new Text({
        content: '\nInteractive primitive & XR occluder',
        fontSize: 0.021,
        fontColor: new THREE.Color(COLORS.textMuted),
      }),
    ),
  )

  const shapeReadout = new Text({
    content: `Shape: ${SHAPES[state.shapeIndex]}`,
    fontSize: 0.026,
    fontColor: new THREE.Color(COLORS.textMain),
  })

  leftPanel.add(
    new Block({
      width: 0.64,
      height: 0.07,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 0.018,
      backgroundColor: new THREE.Color(COLORS.bgPanelAlt),
      backgroundOpacity: 0.85,
    }).add(shapeReadout),
  )

  const nextShapeBtn = makeButton({
    label: 'Next 3D Shape',
    width: 0.64,
    height: 0.075,
    onClick: () => {
      state.shapeIndex = (state.shapeIndex + 1) % stageMeshes.length
      stageMeshes.forEach((m, i) => {
        m.visible = i === state.shapeIndex
      })
      shapeReadout.set({ content: `Shape: ${SHAPES[state.shapeIndex]}` })
    },
  })

  const wireToggleBtn = makeButton({
    label: 'Wireframe: OFF',
    width: 0.64,
    height: 0.075,
    onClick: (btn) => {
      state.wireframe = !state.wireframe

      for (const mat of stageMaterials) {
        mat.wireframe = state.wireframe
      }

      btn.label.set({
        content: `Wireframe: ${state.wireframe ? 'ON' : 'OFF'}`,
      })
      setButtonActive(btn, state.wireframe)
    },
  })

  const pauseToggleBtn = makeButton({
    label: 'Pause Rotation',
    width: 0.64,
    height: 0.075,
    onClick: (btn) => {
      state.paused = !state.paused
      btn.label.set({
        content: state.paused ? 'Resume Rotation' : 'Pause Rotation',
      })
      setButtonActive(btn, state.paused)
    },
  })

  const occluderToggleBtn = makeButton({
    label: '3D Occluder: OFF',
    width: 0.64,
    height: 0.075,
    easing: Easings.easeInOutQuad,
    onClick: (btn) => {
      state.occluderEnabled = !state.occluderEnabled
      occluderMesh.visible = state.occluderEnabled
      btn.label.set({
        content: `3D Occluder: ${state.occluderEnabled ? 'ON' : 'OFF'}`,
      })
      setButtonActive(btn, state.occluderEnabled)
    },
  })

  const featureNote = new Block({
    width: 0.64,
    height: 0.27,
    padding: 0.02,
    borderRadius: 0.02,
    backgroundColor: new THREE.Color(COLORS.bgPanelAlt),
    backgroundOpacity: 0.78,
    justifyContent: 'center',
    alignItems: 'start',
    textAlign: 'left',
  })

  featureNote.add(
    new Text({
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
      fontColor: new THREE.Color(COLORS.textMuted),
    }),
  )

  leftPanel.add(
    nextShapeBtn.block,
    wireToggleBtn.block,
    pauseToggleBtn.block,
    occluderToggleBtn.block,
    featureNote,
  )

  // Center Hub
  const hubPanel = new Block({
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
      angle: 135,
    },
    backgroundOpacity: 0.94,
    side: THREE.DoubleSide,
  })

  hubPanel.position.set(0, 1.16, -1.85)
  scene.add(hubPanel)

  hubPanel.onAfterUpdate = () => {
    state.updateCount += 1
  }

  const setKeyboardVisible = (visible: boolean): void => {
    state.keyboardVisible = visible

    if (keyboard) {
      keyboard.visible = visible
    }

    if (keyboardToggleBtn) {
      keyboardToggleBtn.label.set({
        content: `Keyboard: ${visible ? 'ON' : 'OFF'}`,
      })
      setButtonActive(keyboardToggleBtn, visible)
    }
  }

  const updateInputPreview = (): void => {
    if (inputPreviewText) {
      inputPreviewText.set({
        content: state.typedText.length > 0 ? state.typedText : ' ',
      })
    }

    if (inputStatusText) {
      inputStatusText.set({
        content:
          `Layout: ${state.keyboardLang.toUpperCase()}  |  `
          + `Chars: ${state.typedText.length}  |  `
          + 'Supports shift, symbols, charset, enter, backspace',
      })
    }
  }

  const disposeKeyboardKeys = (): void => {
    if (!keyboard) {
      return
    }

    const activeKeyboard = keyboard

    for (const key of activeKeyboard.keys) {
      interaction.remove(key)
    }

    scene.remove(activeKeyboard)
    activeKeyboard.traverse((child) => {
      if (child !== activeKeyboard && isDisposable(child)) {
        child.dispose()
      }
    })
    keyboard = null
  }

  const buildKeyboard = (language: string): void => {
    const nextKeyboard = new Keyboard({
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
      enterTexture: EnterIcon,
    })

    nextKeyboard.position.set(0, 0.42, -1.26)
    nextKeyboard.rotation.x = -0.58
    nextKeyboard.visible = state.keyboardVisible
    scene.add(nextKeyboard)
    keyboard = nextKeyboard

    for (const key of nextKeyboard.keys) {
      key.setupState({
        state: 'idle',
        attributes: {
          offset: 0.001,
          backgroundColor: new THREE.Color(COLORS.btnIdle),
          backgroundOpacity: 1,
        },
      })
      key.setupState({
        state: 'hovered',
        attributes: {
          offset: 0.003,
          backgroundColor: new THREE.Color(COLORS.btnHover),
          backgroundOpacity: 1,
        },
      })
      key.setupState({
        state: 'selected',
        attributes: {
          offset: 0,
          backgroundColor: new THREE.Color(COLORS.success),
          backgroundOpacity: 1,
        },
      })
      key.setState('idle')

      interaction.add(key, {
        onClick: () => {
          if (key.info.command) {
            switch (key.info.command) {
              case 'switch':
                nextKeyboard.setNextPanel()
                break
              case 'switch-set':
                nextKeyboard.setNextCharset()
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
                nextKeyboard.toggleCase()
                break
            }
          } else if (key.info.input) {
            state.typedText += key.info.input
          }

          updateInputPreview()
        },
      })
    }
  }

  const rebuildKeyboard = (lang: string): void => {
    disposeKeyboardKeys()
    buildKeyboard(lang)
    pushLog(`keyboard: ${lang}`)
    updateInputPreview()
  }

  // Header Bar
  const header = new Block({
    width: 1.65,
    height: 0.11,
    contentDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: [0, 0.02, 0, 0.02],
    borderRadius: 0.022,
    backgroundColor: new THREE.Color(COLORS.bgPanelAlt),
    backgroundOpacity: 0.85,
  })

  const titleGroup = new Block({
    width: 0.82,
    height: 0.09,
    contentDirection: 'column',
    justifyContent: 'center',
    alignItems: 'start',
    backgroundOpacity: 0,
  })

  titleGroup.add(
    new Text({
      content: 'ThreeVRUI — Full Feature Showcase',
      fontSize: 0.036,
      fontColor: new THREE.Color(COLORS.textMain),
    }),
    new Text({
      content: '\nLayout  ·  Typography  ·  Effects  ·  VR Keyboard',
      fontSize: 0.019,
      fontColor: new THREE.Color(COLORS.accent),
    }),
  )

  const headerActions = new Block({
    width: 0.74,
    height: 0.08,
    contentDirection: 'row',
    justifyContent: 'end',
    alignItems: 'center',
    gap: 0.018,
    backgroundOpacity: 0,
  })

  const headerFontBadge = new Block({
    width: 0.21,
    height: 0.06,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 0.015,
    borderWidth: 0.002,
    borderColor: new THREE.Color(COLORS.accentAlt),
    backgroundColor: new THREE.Color(0x1e1b4b),
    backgroundOpacity: 0.9,
  })

  const headerFontLabel = new Text({
    content: 'Font: Roboto',
    fontSize: 0.02,
    fontColor: new THREE.Color(0xc7d2fe),
  })

  headerFontBadge.add(headerFontLabel)

  const aaToggleBtn = makeButton({
    label: 'RGSS AA: OFF',
    width: 0.23,
    height: 0.06,
    fontSize: 0.02,
    onClick: (btn) => {
      state.supersampling = !state.supersampling
      hubPanel.set({ fontSupersampling: state.supersampling })
      btn.label.set({
        content: `RGSS AA: ${state.supersampling ? 'ON' : 'OFF'}`,
      })
      setButtonActive(btn, state.supersampling)
    },
  })

  keyboardToggleBtn = makeButton({
    label: 'Keyboard: OFF',
    width: 0.23,
    height: 0.06,
    fontSize: 0.02,
    onClick: () => {
      setKeyboardVisible(!state.keyboardVisible)
    },
  })

  headerActions.add(headerFontBadge, aaToggleBtn.block, keyboardToggleBtn.block)
  header.add(titleGroup, headerActions)
  hubPanel.add(header)

  // Layout Tab
  const layoutReadout = new Text({
    content: '',
    fontSize: 0.022,
    fontColor: new THREE.Color(COLORS.accent),
  })

  const layoutStage = new Block({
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
    backgroundOpacity: 0.9,
  })

  const applyLayoutDemo = (): void => {
    layoutStage.set({
      contentDirection: state.contentDirection,
      justifyContent: state.justifyContent,
      alignItems: state.alignItems,
      gap: state.gap,
    })
    layoutReadout.set({
      content:
        `contentDirection: '${state.contentDirection}'  |  `
        + `justifyContent: '${state.justifyContent}'  |  `
        + `alignItems: '${state.alignItems}'  |  `
        + `gap: ${state.gap}`,
    })
  }

  const buildLayoutTab = (): Block => {
    const view = new Block({
      width: 1.6,
      height: 0.79,
      contentDirection: 'column',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 0.018,
      backgroundOpacity: 0,
    })

    const controlsRow = new Block({
      width: 1.58,
      height: 0.075,
      contentDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 0.016,
      backgroundOpacity: 0,
    })

    controlsRow.add(
      makeButton({
        label: 'Direction',
        width: 0.37,
        height: 0.068,
        onClick: () => {
          state.contentDirection = cycleOption(
            CONTENT_DIRECTIONS,
            state.contentDirection,
          )
          applyLayoutDemo()
        },
      }).block,
      makeButton({
        label: 'Justify',
        width: 0.37,
        height: 0.068,
        onClick: () => {
          state.justifyContent = cycleOption(
            JUSTIFY_OPTIONS,
            state.justifyContent,
          )
          applyLayoutDemo()
        },
      }).block,
      makeButton({
        label: 'Align Items',
        width: 0.37,
        height: 0.068,
        onClick: () => {
          state.alignItems = cycleOption(ALIGN_OPTIONS, state.alignItems)
          applyLayoutDemo()
        },
      }).block,
      makeButton({
        label: 'Cycle Gap',
        width: 0.37,
        height: 0.068,
        onClick: () => {
          state.gap = cycleOption(GAP_OPTIONS, state.gap)
          applyLayoutDemo()
        },
      }).block,
    )

    const readoutBar = new Block({
      width: 1.58,
      height: 0.058,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 0.014,
      backgroundColor: new THREE.Color(COLORS.bgCard),
      backgroundOpacity: 0.85,
    }).add(layoutReadout)

    const cardSpecs: ReadonlyArray<{
      title: string
      sub: string
      w: number
      h: number
      bg: number
      r: BorderRadiusValue
    }> = [
      {
        title: 'Card A',
        sub: 'margin + radius',
        w: 0.34,
        h: 0.16,
        bg: 0x0284c7,
        r: [0.04, 0.01, 0.04, 0.01],
      },
      {
        title: 'Card B',
        sub: 'nested flex',
        w: 0.28,
        h: 0.12,
        bg: 0x6366f1,
        r: 0.025,
      },
      {
        title: 'Card C',
        sub: 'borderWidth',
        w: 0.38,
        h: 0.14,
        bg: 0x059669,
        r: [0.01, 0.04, 0.01, 0.04],
      },
    ]

    for (const spec of cardSpecs) {
      const card = new Block({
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
        offset: 0.001,
      })

      card.add(
        new Text({
          content: spec.title,
          fontSize: 0.03,
          fontColor: new THREE.Color(0xffffff),
        }),
        new Text({
          content: `\n${spec.sub}`,
          fontSize: 0.019,
          fontColor: new THREE.Color(0xe2e8f0),
        }),
      )
      layoutStage.add(card)
    }

    view.add(controlsRow, readoutBar, layoutStage)
    applyLayoutDemo()

    return view
  }

  // Typography Tab
  const typoReadout = new Text({
    content: '',
    fontSize: 0.02,
    fontColor: new THREE.Color(COLORS.accent),
  })

  const typoTextBox = new Block({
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
    whiteSpace: state.whiteSpace,
  })

  const typoBestFitBox = new Block({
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
    bestFit: state.bestFit,
  })

  const applyTypographyDemo = (): void => {
    typoTextBox.set({
      textAlign: state.textAlign,
      whiteSpace: state.whiteSpace,
      fontKerning: state.fontKerning,
      letterSpacing: state.letterSpacing,
    })
    typoBestFitBox.set({ bestFit: state.bestFit })
    typoReadout.set({
      content:
        `font: ${state.fontName}  |  align: ${state.textAlign}  |  `
        + `whiteSpace: ${state.whiteSpace}  |  kerning: ${state.fontKerning}  |  `
        + `tracking: ${state.letterSpacing}  |  bestFit: ${state.bestFit}`,
    })
  }

  const buildTypographyTab = (): Block => {
    const view = new Block({
      width: 1.6,
      height: 0.79,
      contentDirection: 'column',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 0.015,
      backgroundOpacity: 0,
    })

    const controlsRow = new Block({
      width: 1.58,
      height: 0.075,
      contentDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 0.014,
      backgroundOpacity: 0,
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
            fontTexture: state.fontName,
          })
          headerFontLabel.set({ content: `Font: ${state.fontName}` })
          applyTypographyDemo()
        },
      }).block,
      makeButton({
        label: 'TextAlign',
        width: 0.25,
        height: 0.066,
        onClick: () => {
          state.textAlign = cycleOption(TEXT_ALIGN_OPTIONS, state.textAlign)
          applyTypographyDemo()
        },
      }).block,
      makeButton({
        label: 'WhiteSpace',
        width: 0.25,
        height: 0.066,
        onClick: () => {
          state.whiteSpace = cycleOption(WHITESPACE_OPTIONS, state.whiteSpace)
          applyTypographyDemo()
        },
      }).block,
      makeButton({
        label: 'Kerning',
        width: 0.25,
        height: 0.066,
        onClick: () => {
          state.fontKerning =
            state.fontKerning === 'normal' ? 'none' : 'normal'
          applyTypographyDemo()
        },
      }).block,
      makeButton({
        label: 'Tracking',
        width: 0.25,
        height: 0.066,
        onClick: () => {
          state.letterSpacing = cycleOption(
            LETTER_SPACING_OPTIONS,
            state.letterSpacing,
          )
          applyTypographyDemo()
        },
      }).block,
      makeButton({
        label: 'BestFit',
        width: 0.25,
        height: 0.066,
        onClick: () => {
          state.bestFit = cycleOption(BEST_FIT_OPTIONS, state.bestFit)
          applyTypographyDemo()
        },
      }).block,
    )

    const readoutBar = new Block({
      width: 1.58,
      height: 0.056,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 0.014,
      backgroundColor: new THREE.Color(COLORS.bgCard),
      backgroundOpacity: 0.85,
    }).add(typoReadout)

    const midRow = new Block({
      width: 1.58,
      height: 0.61,
      contentDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'stretch',
      gap: 0.02,
      backgroundOpacity: 0,
    })

    const inlineThree = new InlineBlock({
      width: 0.065,
      height: 0.065,
      backgroundTexture: threejsTex,
      backgroundSize: 'contain',
      backgroundColor: new THREE.Color(0xffffff),
      backgroundOpacity: 1,
    })

    const inlineViper = new InlineBlock({
      width: 0.095,
      height: 0.065,
      borderRadius: 0.012,
      backgroundTexture: viperTex,
      backgroundSize: 'cover',
      backgroundOpacity: 1,
    })

    typoTextBox.add(
      new Text({
        content:
          'MSDF typography stays crisp in VR!   AV Wa Yo  — test kerning & tracking.  ',
        fontSize: 0.031,
        interLine: 0.01,
        fontColor: new THREE.Color(COLORS.textMain),
      }),
      inlineThree,
      new Text({
        content: '  InlineBlock icons flow right inside text:  ',
        fontSize: 0.027,
        fontColor: new THREE.Color(COLORS.accent),
      }),
      inlineViper,
      new Text({
        content: '  and multi-line   spaces\nrespect whiteSpace.',
        fontSize: 0.027,
        fontColor: new THREE.Color(COLORS.textMuted),
      }),
    )

    typoBestFitBox.add(
      new Text({
        content: 'BestFit\nautomatically scales MSDF glyphs to fill this box!',
        fontSize: 0.08,
        fontColor: new THREE.Color(0xe0e7ff),
      }),
    )

    midRow.add(typoTextBox, typoBestFitBox)
    view.add(controlsRow, readoutBar, midRow)
    applyTypographyDemo()

    return view
  }

  // Effects Tab
  const mediaReadout = new Text({
    content: '',
    fontSize: 0.021,
    fontColor: new THREE.Color(COLORS.accent),
  })

  const mediaCard = new Block({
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
    alignItems: 'center',
  })

  const mediaBorderCard = new Block({
    width: 0.44,
    height: 0.61,
    padding: 0.025,
    borderRadius: BORDER_RADIUS_PRESETS[state.borderRadiusPreset].value,
    borderWidth: 0.012,
    borderColor: new THREE.Color(COLORS.accent),
    borderOpacity: 1,
    backgroundGradient: {
      colors: [new THREE.Color(0x312e81), new THREE.Color(0x0284c7)],
      angle: state.gradientAngle,
    },
    backgroundOpacity: 0.96,
    justifyContent: 'center',
    alignItems: 'center',
    textAlign: 'center',
  })

  const applyEffectsDemo = (): void => {
    const tex = state.backgroundTextureName === 'uv_grid' ? uvGridTex : viperTex
    const radiusPreset = BORDER_RADIUS_PRESETS[state.borderRadiusPreset]

    mediaCard.set({
      backgroundTexture: tex,
      backgroundSize: state.backgroundSize,
    })
    mediaBorderCard.set({
      backgroundGradient: {
        colors: [new THREE.Color(0x312e81), new THREE.Color(0x0284c7)],
        angle: state.gradientAngle,
      },
      borderRadius: radiusPreset.value,
    })
    mediaReadout.set({
      content:
        `bgSize: ${state.backgroundSize}  |  tex: ${state.backgroundTextureName}  |  `
        + `gradientAngle: ${state.gradientAngle}°  |  radius: ${radiusPreset.label}`,
    })
  }

  const buildEffectsTab = (): Block => {
    const view = new Block({
      width: 1.6,
      height: 0.79,
      contentDirection: 'column',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 0.015,
      backgroundOpacity: 0,
    })

    const controlsRow = new Block({
      width: 1.58,
      height: 0.075,
      contentDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 0.014,
      backgroundOpacity: 0,
    })

    controlsRow.add(
      makeButton({
        label: 'bgSize',
        width: 0.28,
        height: 0.066,
        onClick: () => {
          state.backgroundSize = cycleOption(
            BG_SIZE_OPTIONS,
            state.backgroundSize,
          )
          applyEffectsDemo()
        },
      }).block,
      makeButton({
        label: 'Swap Texture',
        width: 0.28,
        height: 0.066,
        onClick: () => {
          state.backgroundTextureName =
            state.backgroundTextureName === 'uv_grid' ? 'viper' : 'uv_grid'
          applyEffectsDemo()
        },
      }).block,
      makeButton({
        label: 'Gradient Angle',
        width: 0.3,
        height: 0.066,
        onClick: () => {
          state.gradientAngle = cycleOption(
            GRADIENT_ANGLES,
            state.gradientAngle,
          )
          applyEffectsDemo()
        },
      }).block,
      makeButton({
        label: 'Border Radius',
        width: 0.3,
        height: 0.066,
        onClick: () => {
          state.borderRadiusPreset =
            (state.borderRadiusPreset + 1) % BORDER_RADIUS_PRESETS.length
          applyEffectsDemo()
        },
      }).block,
      makeButton({
        label: 'Anim Border',
        width: 0.3,
        height: 0.066,
        onClick: (btn) => {
          state.animateBorder = !state.animateBorder
          setButtonActive(btn, state.animateBorder)
        },
      }).block,
    )

    const readoutBar = new Block({
      width: 1.58,
      height: 0.056,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 0.014,
      backgroundColor: new THREE.Color(COLORS.bgCard),
      backgroundOpacity: 0.85,
    }).add(mediaReadout)

    const midRow = new Block({
      width: 1.58,
      height: 0.61,
      contentDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'stretch',
      gap: 0.02,
      backgroundOpacity: 0,
    })

    mediaCard.add(
      new Block({
        width: 0.48,
        height: 0.08,
        borderRadius: 0.016,
        backgroundColor: new THREE.Color(0x0b1220),
        backgroundOpacity: 0.82,
        justifyContent: 'center',
        alignItems: 'center',
      }).add(
        new Text({
          content: 'backgroundTexture + backgroundSize',
          fontSize: 0.02,
          fontColor: new THREE.Color(0xffffff),
        }),
      ),
    )

    mediaBorderCard.add(
      new Text({
        content: 'Animated\nBorder &\nGradient\nShader',
        fontSize: 0.036,
        interLine: 0.008,
        fontColor: new THREE.Color(0xffffff),
      }),
    )

    const scrollColumn = new Block({
      width: 0.52,
      height: 0.61,
      contentDirection: 'column',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 0.012,
      backgroundOpacity: 0,
    })

    const scrollViewport = new Block({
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
      alignItems: 'center',
    })

    const scrollContent = new Block({
      width: 0.46,
      height: 0.96,
      padding: 0.018,
      contentDirection: 'column',
      justifyContent: 'start',
      alignItems: 'start',
      backgroundOpacity: 0,
      offset: 0.001,
    })

    scrollContent.autoLayout = false
    scrollContent.position.set(0, -0.22, 0.001)

    const lines: string[] = []

    for (let i = 1; i <= 16; i += 1) {
      lines.push(
        `${String(i).padStart(2, '0')}. Clipped item via hiddenOverflow`,
      )
    }

    scrollContent.add(
      new Text({
        content: lines.join('\n'),
        fontSize: 0.023,
        interLine: 0.016,
        fontColor: new THREE.Color(0xfef3c7),
      }),
    )
    scrollViewport.add(scrollContent)

    const scrollBtns = new Block({
      width: 0.52,
      height: 0.072,
      contentDirection: 'row',
      justifyContent: 'space-between',
      gap: 0.016,
      backgroundOpacity: 0,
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
        },
      }).block,
      makeButton({
        label: 'Scroll Down ▼',
        width: 0.25,
        height: 0.066,
        fontSize: 0.022,
        onClick: () => {
          state.scrollIndex = Math.min(6, state.scrollIndex + 1)
          scrollContent.position.y = -0.22 + state.scrollIndex * 0.08
        },
      }).block,
    )

    scrollColumn.add(scrollViewport, scrollBtns)
    midRow.add(mediaCard, mediaBorderCard, scrollColumn)
    view.add(controlsRow, readoutBar, midRow)
    applyEffectsDemo()

    return view
  }

  // Input Tab
  const buildInputTab = (): Block => {
    const view = new Block({
      width: 1.6,
      height: 0.79,
      contentDirection: 'column',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 0.018,
      backgroundOpacity: 0,
    })

    const langRow = new Block({
      width: 1.58,
      height: 0.078,
      contentDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 0.012,
      backgroundOpacity: 0,
    })

    const langButtons: Record<string, LabeledButton> = {}

    for (const lang of KEYBOARD_LANGS) {
      const btn = makeButton({
        label: lang.label,
        width: 0.19,
        height: 0.068,
        fontSize: 0.023,
        activeColor: COLORS.success,
        onClick: () => {
          state.keyboardLang = lang.code
          rebuildKeyboard(lang.code)

          for (const [code, b] of Object.entries(langButtons)) {
            setButtonActive(b, code === lang.code)
          }
        },
        logName: `lang:${lang.code}`,
      })

      langButtons[lang.code] = btn
      langRow.add(btn.block)
    }

    setButtonActive(langButtons[state.keyboardLang] ?? null, true)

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
      },
    })

    langRow.add(clearBtn.block)

    const inputBox = new Block({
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
      whiteSpace: 'pre-wrap',
    })

    inputPreviewText = new Text({
      content: state.typedText,
      fontSize: 0.044,
      interLine: 0.014,
      fontColor: new THREE.Color(COLORS.textMain),
    })
    inputBox.add(inputPreviewText)

    inputStatusText = new Text({
      content: `Keyboard: ${state.keyboardLang.toUpperCase()}  |  Toggle the 3D keyboard dock below to type!`,
      fontSize: 0.022,
      fontColor: new THREE.Color(COLORS.textMuted),
    })

    const statusBar = new Block({
      width: 1.58,
      height: 0.068,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 0.016,
      backgroundColor: new THREE.Color(COLORS.bgCard),
      backgroundOpacity: 0.85,
    }).add(inputStatusText)

    view.add(langRow, inputBox, statusBar)

    return view
  }

  // Tab Bar & Content Shell
  const tabBar = new Block({
    width: 1.65,
    height: 0.075,
    contentDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 0.02,
    backgroundOpacity: 0,
  })

  const tabSpecs: ReadonlyArray<{ id: TabId; label: string }> = [
    { id: 'layout', label: '1. Layout & Flex' },
    { id: 'typography', label: '2. Typography & Inline' },
    { id: 'effects', label: '3. Media & Overflow' },
    { id: 'input', label: '4. Keyboard & Input' },
  ]

  const tabButtons: Partial<Record<TabId, LabeledButton>> = {}
  const tabViews: Record<TabId, Block> = {
    layout: buildLayoutTab(),
    typography: buildTypographyTab(),
    effects: buildEffectsTab(),
    input: buildInputTab(),
  }

  const switchTab = (tabId: TabId): void => {
    state.activeTab = tabId

    for (const [id, view] of Object.entries(tabViews)) {
      view.visible = id === tabId
    }

    for (const [id, btn] of Object.entries(tabButtons)) {
      setButtonActive(btn ?? null, id === tabId)
    }

    if (tabId === 'input') {
      setKeyboardVisible(true)
    }

    refreshDiagnostics()
  }

  for (const tab of tabSpecs) {
    const btn = makeButton({
      label: tab.label,
      width: 0.395,
      height: 0.068,
      fontSize: 0.024,
      borderRadius: 0.018,
      activeColor: COLORS.accent,
      onClick: () => switchTab(tab.id),
      logName: `tab:${tab.id}`,
    })

    tabButtons[tab.id] = btn
    tabBar.add(btn.block)
  }

  hubPanel.add(tabBar)

  const contentShell = new Block({
    width: 1.65,
    height: 0.83,
    padding: 0.02,
    borderRadius: 0.024,
    backgroundColor: new THREE.Color(COLORS.bgPanelAlt),
    backgroundOpacity: 0.65,
    justifyContent: 'center',
    alignItems: 'center',
  })

  for (const view of Object.values(tabViews)) {
    view.autoLayout = false
    view.position.set(0, 0, 0.001)
  }

  contentShell.add(
    tabViews.layout,
    tabViews.typography,
    tabViews.effects,
    tabViews.input,
  )
  hubPanel.add(contentShell)

  // Right Panel (Diagnostics)
  const rightPanel = new Block({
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
      angle: 200,
    },
    backgroundOpacity: 0.94,
    side: THREE.DoubleSide,
  })

  rightPanel.position.set(1.37, 1.12, -1.62)
  rightPanel.rotation.y = -0.38
  scene.add(rightPanel)

  rightPanel.add(
    new Block({
      width: 0.7,
      height: 0.1,
      contentDirection: 'column',
      justifyContent: 'center',
      alignItems: 'start',
      backgroundOpacity: 0,
    }).add(
      new Text({
        content: 'Diagnostics',
        fontSize: 0.044,
        fontColor: new THREE.Color(COLORS.success),
      }),
      new Text({
        content: '\nonAfterUpdate & InteractionManager log',
        fontSize: 0.019,
        fontColor: new THREE.Color(COLORS.textMuted),
      }),
    ),
  )

  onAfterCounterText = new Text({
    content: 'onAfterUpdate calls: 0',
    fontSize: 0.025,
    fontColor: new THREE.Color(COLORS.warn),
  })

  rightPanel.add(
    new Block({
      width: 0.7,
      height: 0.072,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 0.018,
      backgroundColor: new THREE.Color(COLORS.bgPanelAlt),
      backgroundOpacity: 0.9,
    }).add(onAfterCounterText),
  )

  diagStatsText = new Text({
    content: '',
    fontSize: 0.021,
    interLine: 0.01,
    fontColor: new THREE.Color(COLORS.textMain),
  })

  rightPanel.add(
    new Block({
      width: 0.7,
      height: 0.28,
      padding: 0.022,
      borderRadius: 0.02,
      backgroundColor: new THREE.Color(COLORS.bgPanelAlt),
      backgroundOpacity: 0.82,
      justifyContent: 'center',
      alignItems: 'start',
      textAlign: 'left',
    }).add(diagStatsText),
  )

  const logBox = new Block({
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
    whiteSpace: 'pre-wrap',
  })

  diagLogText = new Text({
    content: logEntries.join('\n'),
    fontSize: 0.019,
    interLine: 0.01,
    fontColor: new THREE.Color(0x86efac),
  })

  logBox.add(diagLogText)
  rightPanel.add(logBox)

  buildKeyboard(state.keyboardLang)
  switchTab('layout')
  refreshDiagnostics()

  let startTime = 0
  let lastTime = 0
  let lastCounterRefresh = 0

  start({
    beforeRender: () => {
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

      if (state.animateBorder && tabViews.effects.visible) {
        const wave = Math.sin(elapsed * 2.2)

        mediaBorderCard.set({
          borderWidth: 0.012 + 0.008 * wave,
          borderColor: new THREE.Color(
            0.35 + 0.45 * wave,
            0.65 + 0.25 * Math.cos(elapsed * 1.5),
            1,
          ),
        })
      }

      if (elapsed - lastCounterRefresh > 0.25) {
        lastCounterRefresh = elapsed
        onAfterCounterText?.set({
          content: `onAfterUpdate calls: ${state.updateCount}`,
        })
      }

      update(delta)
    },
    afterRender: () => {
      if (renderer.xr.isPresenting) {
        vrControl.setFromController(0, controllerRay)

        const hit = interaction.updateFromRay(controllerRay, vrSelectState)

        if (hit) {
          vrControl.setPointerAt(0, hit.point)
        }
      } else {
        interaction.update()
      }
    },
  })
}
