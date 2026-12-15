import * as THREE from 'three'
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js'
import { BoxLineGeometry } from 'three/examples/jsm/geometries/BoxLineGeometry.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

import ThreeMeshUI from 'three-mesh-ui'
import VRControl from './utils/VRControl.js'
import ShadowedLight from './utils/ShadowedLight.js'

import FontJSON from './assets/Roboto-msdf.json'
import FontImage from './assets/Roboto-msdf.png'

let scene, camera, renderer, controls, vrControl
let meshContainer, meshes, currentMesh, interaction
let vrSelectState = false
const controllerRay = new THREE.Ray()

window.addEventListener('load', init)
window.addEventListener('resize', onWindowResize)

function init() {
  ////////////////////////
  //  Basic Three Setup
  ////////////////////////

  scene = new THREE.Scene()
  scene.background = new THREE.Color(0x505050)

  const aspect = window.innerWidth / window.innerHeight

  camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000)

  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.xr.enabled = true
  document.body.appendChild(VRButton.createButton(renderer))
  document.body.appendChild(renderer.domElement)

  // Orbit controls for no-vr

  controls = new OrbitControls(camera, renderer.domElement)
  camera.position.set(0, 1.6, 0)
  controls.target = new THREE.Vector3(0, 1, -1.8)

  /////////
  // Room
  /////////

  const room = new THREE.LineSegments(
    new BoxLineGeometry(6, 6, 6, 10, 10, 10).translate(0, 3, 0),
    new THREE.LineBasicMaterial({ color: 0x808080 })
  )

  const roomMesh = new THREE.Mesh(
    new THREE.BoxGeometry(6, 6, 6, 10, 10, 10).translate(0, 3, 0),
    new THREE.MeshBasicMaterial({ side: THREE.BackSide })
  )

  scene.add(room)

  /////////////////
  // Interaction
  /////////////////

  interaction = new ThreeMeshUI.InteractionManager({
    camera,
    domElement: renderer.domElement,
    occluders: [roomMesh]
  })

  //////////
  // Light
  //////////

  const light = ShadowedLight({
    z: 10,
    width: 6,
    bias: -0.0001
  })

  const hemLight = new THREE.HemisphereLight(0x808080, 0x606060)

  scene.add(light, hemLight)

  ////////////////
  // Controllers
  ////////////////

  vrControl = VRControl(renderer, camera, scene)

  scene.add(vrControl.controllerGrips[0], vrControl.controllers[0])

  vrControl.controllers[0].addEventListener('selectstart', () => {
    vrSelectState = true
  })
  vrControl.controllers[0].addEventListener('selectend', () => {
    vrSelectState = false
  })

  ////////////////////
  // Primitive Meshes
  ////////////////////

  meshContainer = new THREE.Group()
  meshContainer.position.set(0, 1, -1.9)
  scene.add(meshContainer)

  const sphere = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.3, 1),
    new THREE.MeshStandardMaterial({ color: 0x3de364, flatShading: true })
  )

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.45, 0.45),
    new THREE.MeshStandardMaterial({ color: 0x643de3, flatShading: true })
  )

  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.5, 10),
    new THREE.MeshStandardMaterial({ color: 0xe33d4e, flatShading: true })
  )

  sphere.visible = box.visible = cone.visible = false

  meshContainer.add(sphere, box, cone)

  meshes = [sphere, box, cone]
  currentMesh = 0

  showMesh(currentMesh)

  //////////
  // Panel
  //////////

  makePanel()

  renderer.setAnimationLoop(loop)
}

// Shows the primitive mesh with the passed ID and hides the others

function showMesh(id) {
  meshes.forEach((mesh, i) => {
    mesh.visible = i === id
  })
}

///////////////////
// UI construction
///////////////////

function makePanel() {
  const container = new ThreeMeshUI.Block({
    justifyContent: 'center',
    contentDirection: 'row-reverse',
    fontFamily: FontJSON,
    fontTexture: FontImage,
    fontSize: 0.07,
    padding: 0.04,
    gap: 0.04,
    borderRadius: 0.11
  })

  container.position.set(0, 0.6, -1.2)
  container.rotation.x = -0.55
  scene.add(container)

  // BUTTONS

  const buttonOptions = {
    width: 0.4,
    height: 0.15,
    justifyContent: 'center',
    offset: 0.035,
    borderRadius: 0.075
  }

  const hoverTransition = {
    duration: 0.15,
    easing: ThreeMeshUI.Easings.easeOutCubic
  }

  const pressTransition = {
    duration: 0.08,
    easing: ThreeMeshUI.Easings.easeOutQuad
  }

  const hoveredStateAttributes = {
    state: 'hovered',
    attributes: {
      offset: 0.045,
      backgroundColor: new THREE.Color(0x999999),
      backgroundOpacity: 1,
      fontColor: new THREE.Color(0xffffff)
    },
    transition: hoverTransition
  }

  const idleStateAttributes = {
    state: 'idle',
    attributes: {
      offset: 0.035,
      backgroundColor: new THREE.Color(0x666666),
      backgroundOpacity: 0.3,
      fontColor: new THREE.Color(0xffffff)
    },
    transition: hoverTransition
  }

  const selectedStateAttributes = {
    state: 'selected',
    attributes: {
      offset: 0.015,
      backgroundColor: new THREE.Color(0x777777),
      backgroundOpacity: 1,
      fontColor: new THREE.Color(0x222222)
    },
    transition: pressTransition
  }

  const buttonNext = new ThreeMeshUI.Block(buttonOptions)
  const buttonPrevious = new ThreeMeshUI.Block(buttonOptions)

  buttonNext.add(new ThreeMeshUI.Text({ content: 'next' }))
  buttonPrevious.add(new ThreeMeshUI.Text({ content: 'previous' }))

  buttonNext.setupState(selectedStateAttributes)
  buttonNext.setupState(hoveredStateAttributes)
  buttonNext.setupState(idleStateAttributes)
  buttonNext.setState('idle')

  buttonPrevious.setupState(selectedStateAttributes)
  buttonPrevious.setupState(hoveredStateAttributes)
  buttonPrevious.setupState(idleStateAttributes)
  buttonPrevious.setState('idle')

  container.add(buttonNext, buttonPrevious)

  interaction.add(buttonNext, {
    onClick: () => {
      currentMesh = (currentMesh + 1) % 3
      showMesh(currentMesh)
    }
  })

  interaction.add(buttonPrevious, {
    onClick: () => {
      currentMesh = (currentMesh + 2) % 3
      showMesh(currentMesh)
    }
  })
}

// Handle resizing the viewport

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
}

function loop() {
  ThreeMeshUI.update()

  controls.update()

  meshContainer.rotation.z += 0.01
  meshContainer.rotation.y += 0.01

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
