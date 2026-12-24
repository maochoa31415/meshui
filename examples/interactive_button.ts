import * as THREE from 'three'
import {
  Block,
  type BlockOptions,
  type ComponentStateDefinition,
  Easings,
  InteractionManager,
  Text,
} from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'
import ShadowedLight from './utils/ShadowedLight.ts'
import VRControl from './utils/VRControl.ts'

window.addEventListener('load', init)

function init(): void {
  const { scene, camera, renderer, start } = createDemoScene({
    fov: 75,
    far: 1000,
    outputColorSpace: THREE.SRGBColorSpace,
  })

  const roomMesh = new THREE.Mesh(
    new THREE.BoxGeometry(6, 6, 6, 10, 10, 10).translate(0, 3, 0),
    new THREE.MeshBasicMaterial({ side: THREE.BackSide }),
  )

  const interaction = new InteractionManager({
    camera,
    domElement: renderer.domElement,
    occluders: [roomMesh],
  })

  const { light } = ShadowedLight({
    z: 10,
    width: 6,
    bias: -0.0001,
  })

  const hemLight = new THREE.HemisphereLight(0x808080, 0x606060)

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

  const meshContainer = new THREE.Group()

  meshContainer.position.set(0, 1, -1.9)
  scene.add(meshContainer)

  const sphere = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.3, 1),
    new THREE.MeshStandardMaterial({ color: 0x3de364, flatShading: true }),
  )

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.45, 0.45),
    new THREE.MeshStandardMaterial({ color: 0x643de3, flatShading: true }),
  )

  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.5, 10),
    new THREE.MeshStandardMaterial({ color: 0xe33d4e, flatShading: true }),
  )

  sphere.visible = box.visible = cone.visible = false
  meshContainer.add(sphere, box, cone)

  const meshes: THREE.Mesh[] = [sphere, box, cone]
  let currentMesh = 0

  const showMesh = (id: number): void => {
    meshes.forEach((mesh, i) => {
      mesh.visible = i === id
    })
  }

  showMesh(currentMesh)

  const container = new Block({
    justifyContent: 'center',
    contentDirection: 'row-reverse',
    ...ROBOTO_FONT,
    fontSize: 0.07,
    padding: 0.04,
    gap: 0.04,
    borderRadius: 0.11,
  })

  container.position.set(0, 0.6, -1.2)
  container.rotation.x = -0.55
  scene.add(container)

  const buttonOptions: BlockOptions = {
    width: 0.4,
    height: 0.15,
    justifyContent: 'center',
    offset: 0.001,
    borderRadius: 0.075,
  }

  const hoverTransition = {
    duration: 0.15,
    easing: Easings.easeOutCubic,
  }

  const pressTransition = {
    duration: 0.08,
    easing: Easings.easeOutQuad,
  }

  const hoveredStateAttributes: ComponentStateDefinition = {
    state: 'hovered',
    attributes: {
      offset: 0.004,
      backgroundColor: new THREE.Color(0x999999),
      backgroundOpacity: 1,
      fontColor: new THREE.Color(0xffffff),
    },
    transition: hoverTransition,
  }

  const idleStateAttributes: ComponentStateDefinition = {
    state: 'idle',
    attributes: {
      offset: 0.001,
      backgroundColor: new THREE.Color(0x666666),
      backgroundOpacity: 0.3,
      fontColor: new THREE.Color(0xffffff),
    },
    transition: hoverTransition,
  }

  const selectedStateAttributes: ComponentStateDefinition = {
    state: 'selected',
    attributes: {
      offset: 0,
      backgroundColor: new THREE.Color(0x777777),
      backgroundOpacity: 1,
      fontColor: new THREE.Color(0x222222),
    },
    transition: pressTransition,
  }

  const buttonNext = new Block(buttonOptions)
  const buttonPrevious = new Block(buttonOptions)

  buttonNext.add(new Text({ content: 'next' }))
  buttonPrevious.add(new Text({ content: 'previous' }))

  for (const button of [buttonNext, buttonPrevious]) {
    button.setupState(selectedStateAttributes)
    button.setupState(hoveredStateAttributes)
    button.setupState(idleStateAttributes)
    button.setState('idle')
  }

  container.add(buttonNext, buttonPrevious)

  interaction.add(buttonNext, {
    onClick: () => {
      currentMesh = (currentMesh + 1) % 3
      showMesh(currentMesh)
    },
  })

  interaction.add(buttonPrevious, {
    onClick: () => {
      currentMesh = (currentMesh + 2) % 3
      showMesh(currentMesh)
    },
  })

  start({
    beforeRender: () => {
      meshContainer.rotation.z += 0.01
      meshContainer.rotation.y += 0.01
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
