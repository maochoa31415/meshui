import * as THREE from 'three'
import { Block, Keyboard, Text, UINode } from 'three-vr-ui'
import Backspace from './assets/backspace.png'
import Enter from './assets/enter.png'
import Shift from './assets/shift.png'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'
import ShadowedLight from './utils/ShadowedLight.ts'
import VRControl from './utils/VRControl.ts'

const COLORS = {
  keyboardBack: 0x858585,
  panelBack: 0x262626,
  button: 0x363636,
  hovered: 0x1c1c1c,
  selected: 0x109c5d,
} as const

const LAYOUT_SPECS: ReadonlyArray<readonly [string, string]> = [
  ['English', 'eng'],
  ['Nordic', 'nord'],
  ['German', 'de'],
  ['Spanish', 'es'],
  ['French', 'fr'],
  ['Russian', 'ru'],
  ['Greek', 'el'],
]

window.addEventListener('load', init)

function isUINode(obj: THREE.Object3D): obj is UINode {
  return obj instanceof UINode
}

function init(): void {
  const { scene, camera, renderer, start } = createDemoScene({
    controlsTarget: [0, 1.2, -1],
    outputColorSpace: THREE.SRGBColorSpace,
  })

  renderer.shadowMap.enabled = true

  const { light } = ShadowedLight({
    z: 10,
    width: 6,
    bias: -0.0001,
  })

  const hemLight = new THREE.HemisphereLight(0x808080, 0x606060)

  scene.add(light, hemLight)

  const vrControl = VRControl(renderer)

  scene.add(vrControl.controllerGrips[0], vrControl.controllers[0])

  const objsToTest: THREE.Object3D[] = []
  const raycaster = new THREE.Raycaster()
  const mouse = new THREE.Vector2()

  let pointerActive = false
  let selectState = false
  let touchState = false

  vrControl.controllers[0].addEventListener('selectstart', () => {
    selectState = true
  })
  vrControl.controllers[0].addEventListener('selectend', () => {
    selectState = false
  })

  window.addEventListener('pointermove', (event) => {
    pointerActive = true
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1
  })

  window.addEventListener('pointerdown', () => {
    selectState = true
  })

  window.addEventListener('pointerup', () => {
    selectState = false
  })

  window.addEventListener('touchstart', (event) => {
    touchState = true
    pointerActive = true
    mouse.x = (event.touches[0].clientX / window.innerWidth) * 2 - 1
    mouse.y = -(event.touches[0].clientY / window.innerHeight) * 2 + 1
  })

  window.addEventListener('touchend', () => {
    touchState = false
    pointerActive = false
  })

  const intersectionRoom = new THREE.Mesh(
    new THREE.BoxGeometry(6, 6, 6, 10, 10, 10).translate(0, 3, 0),
    new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      transparent: true,
      opacity: 0,
    }),
  )

  scene.add(intersectionRoom)
  objsToTest.push(intersectionRoom)

  const container = new THREE.Group()

  container.position.set(0, 1.4, -1.2)
  container.rotation.x = -0.15
  scene.add(container)

  const textPanel = new Block({
    ...ROBOTO_FONT,
    width: 1,
    height: 0.35,
    backgroundColor: new THREE.Color(COLORS.panelBack),
    backgroundOpacity: 1,
  })

  textPanel.position.set(0, -0.15, 0)
  container.add(textPanel)

  const title = new Block({
    width: 1,
    height: 0.1,
    justifyContent: 'center',
    fontSize: 0.045,
    backgroundOpacity: 0,
  }).add(new Text({ content: 'Type some text on the keyboard' }))

  const userText = new Text({ content: '' })

  const textField = new Block({
    width: 1,
    height: 0.4,
    fontSize: 0.033,
    padding: 0.02,
    backgroundOpacity: 0,
  }).add(userText)

  textPanel.add(title, textField)

  let keyboard: Keyboard | null = null
  let currentLayoutButton: Block | null = null

  const clearComponent = (uiComponent: UINode): void => {
    scene.remove(uiComponent)
    uiComponent.clear()

    uiComponent.traverse((child) => {
      const idx = objsToTest.indexOf(child)

      if (idx !== -1) {
        objsToTest.splice(idx, 1)
      }
    })
  }

  const makeKeyboard = (language: string): void => {
    const nextKeyboard = new Keyboard({
      language,
      ...ROBOTO_FONT,
      fontSize: 0.035,
      backgroundColor: new THREE.Color(COLORS.keyboardBack),
      backgroundOpacity: 1,
      backspaceTexture: Backspace,
      shiftTexture: Shift,
      enterTexture: Enter,
    })

    nextKeyboard.position.set(0, 0.88, -1)
    nextKeyboard.rotation.x = -0.55
    scene.add(nextKeyboard)
    keyboard = nextKeyboard

    for (const key of nextKeyboard.keys) {
      objsToTest.push(key)

      key.setupState({
        state: 'idle',
        attributes: {
          offset: 0,
          backgroundColor: new THREE.Color(COLORS.button),
          backgroundOpacity: 1,
        },
      })

      key.setupState({
        state: 'hovered',
        attributes: {
          offset: 0,
          backgroundColor: new THREE.Color(COLORS.hovered),
          backgroundOpacity: 1,
        },
      })

      key.setupState({
        state: 'selected',
        attributes: {
          offset: -0.009,
          backgroundColor: new THREE.Color(COLORS.selected),
          backgroundOpacity: 1,
        },
        onSet: () => {
          if (key.info.command) {
            switch (key.info.command) {
              case 'switch':
                nextKeyboard.setNextPanel()
                break
              case 'switch-set':
                nextKeyboard.setNextCharset()
                break
              case 'enter':
                userText.set({ content: `${userText.content ?? ''}\n` })
                break
              case 'space':
                userText.set({ content: `${userText.content ?? ''} ` })
                break
              case 'backspace': {
                const current = userText.content ?? ''

                if (!current.length) {
                  break
                }

                userText.set({
                  content: current.substring(0, current.length - 1),
                })
                break
              }
              case 'shift':
                nextKeyboard.toggleCase()
                break
            }
          } else if (key.info.input) {
            userText.set({
              content: `${userText.content ?? ''}${key.info.input}`,
            })
          }
        },
      })
    }
  }

  const layoutButtons = LAYOUT_SPECS.map(([label, langCode]) => {
    const button = new Block({
      height: 0.06,
      width: 0.2,
      margin: 0.012,
      justifyContent: 'center',
      backgroundColor: new THREE.Color(COLORS.button),
      backgroundOpacity: 1,
    }).add(
      new Text({
        offset: 0,
        fontSize: 0.035,
        content: label,
      }),
    )

    button.setupState({
      state: 'idle',
      attributes: {
        offset: 0.02,
        backgroundColor: new THREE.Color(COLORS.button),
        backgroundOpacity: 1,
      },
    })

    button.setupState({
      state: 'hovered',
      attributes: {
        offset: 0.02,
        backgroundColor: new THREE.Color(COLORS.hovered),
        backgroundOpacity: 1,
      },
    })

    button.setupState({
      state: 'selected',
      attributes: {
        offset: 0.01,
        backgroundColor: new THREE.Color(COLORS.selected),
        backgroundOpacity: 1,
      },
      onSet: () => {
        if (currentLayoutButton) {
          objsToTest.push(currentLayoutButton)
        }

        if (keyboard) {
          clearComponent(keyboard)

          for (const panel of keyboard.panels) {
            clearComponent(panel)
          }
        }

        currentLayoutButton = button
        makeKeyboard(langCode)
      },
    })

    objsToTest.push(button)

    if (langCode === 'eng') {
      button.setState('selected')
      currentLayoutButton = button
    }

    return button
  })

  const layoutOptions = new Block({
    ...ROBOTO_FONT,
    height: 0.25,
    width: 1,
    offset: 0,
    backgroundColor: new THREE.Color(COLORS.panelBack),
    backgroundOpacity: 1,
  }).add(
    new Block({
      height: 0.1,
      width: 0.6,
      offset: 0,
      justifyContent: 'center',
      backgroundOpacity: 0,
    }).add(
      new Text({
        fontSize: 0.04,
        content: 'Select a keyboard layout :',
      }),
    ),

    new Block({
      height: 0.075,
      width: 1,
      offset: 0,
      contentDirection: 'row',
      justifyContent: 'center',
      backgroundOpacity: 0,
    }).add(
      layoutButtons[0],
      layoutButtons[1],
      layoutButtons[2],
      layoutButtons[3],
    ),

    new Block({
      height: 0.075,
      width: 1,
      offset: 0,
      contentDirection: 'row',
      justifyContent: 'center',
      backgroundOpacity: 0,
    }).add(layoutButtons[4], layoutButtons[5], layoutButtons[6]),
  )

  layoutOptions.position.set(0, 0.2, 0)
  container.add(layoutOptions)
  objsToTest.push(layoutOptions)

  const raycast = (): THREE.Intersection<THREE.Object3D> | null => {
    let closest: THREE.Intersection<THREE.Object3D> | null = null

    for (const obj of objsToTest) {
      if (
        !layoutOptions.getObjectById(obj.id)
        && !keyboard?.getObjectById(obj.id)
        && intersectionRoom !== obj
      ) {
        continue
      }

      const hits = raycaster.intersectObject(obj, true)

      if (!hits[0]) {
        continue
      }

      if (!closest || hits[0].distance < closest.distance) {
        hits[0].object = obj
        closest = hits[0]
      }
    }

    return closest
  }

  const updateButtons = (): void => {
    let intersect: THREE.Intersection<THREE.Object3D> | null = null

    if (renderer.xr.isPresenting) {
      vrControl.setFromController(0, raycaster.ray)
      intersect = raycast()

      if (intersect) {
        vrControl.setPointerAt(0, intersect.point)
      }
    } else if (pointerActive) {
      raycaster.setFromCamera(mouse, camera)
      intersect = raycast()
    }

    if (intersect && isUINode(intersect.object)) {
      if (
        (selectState && intersect.object.currentState === 'hovered')
        || touchState
      ) {
        if (intersect.object.states['selected']) {
          intersect.object.setState('selected')
        }
      } else if (!selectState && !touchState) {
        if (intersect.object.states['hovered']) {
          intersect.object.setState('hovered')
        }
      }
    }

    for (const obj of objsToTest) {
      if ((!intersect || obj !== intersect.object) && isUINode(obj)) {
        if (obj.states['idle']) {
          obj.setState('idle')
        }
      }
    }
  }

  start({
    beforeRender: () => {
      updateButtons()
    },
  })
}
