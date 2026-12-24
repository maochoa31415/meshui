import * as THREE from 'three'
import { type BackgroundSizeValue, Block, Text } from 'three-vr-ui'
import UVImage from './assets/uv_grid.jpg'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

interface BackgroundSectionOptions {
  texture: THREE.Texture
  backgroundSize: BackgroundSizeValue
  heading: string
  description: string
}

window.addEventListener('load', init)

function makeSection(options: BackgroundSectionOptions): Block {
  const { texture, backgroundSize, heading, description } = options

  const block = new Block({
    height: 1.6,
    width: 0.6,
    margin: 0.05,
    backgroundOpacity: 0,
  })

  const imageBlock = new Block({
    height: 1.1,
    width: 0.6,
    borderRadius: 0.05,
    backgroundTexture: texture,
    backgroundOpacity: 1,
    backgroundSize,
  })

  const textBlock = new Block({
    height: 0.45,
    width: 0.6,
    margin: 0.05,
    padding: 0.03,
    justifyContent: 'center',
    ...ROBOTO_FONT,
    backgroundOpacity: 0.7,
    fontSize: 0.04,
  })

  textBlock.add(
    new Text({
      content: `${heading}\n`,
      fontColor: new THREE.Color(0x96ffba),
    }),
    new Text({ content: description }),
  )

  block.add(imageBlock, textBlock)

  return block
}

function init(): void {
  const { scene, start } = createDemoScene()

  const container = new Block({
    height: 1.6,
    width: 2,
    contentDirection: 'row',
    justifyContent: 'center',
    backgroundOpacity: 0,
  })

  container.position.set(0, 1, -1.8)
  container.rotation.x = -0.55
  scene.add(container)

  const loader = new THREE.TextureLoader()

  loader.load(UVImage, (texture) => {
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.RepeatWrapping

    const stretchSection = makeSection({
      texture,
      backgroundSize: 'stretch',
      heading: 'backgroundSize: "stretch"',
      description:
        " stretches each size of the image's texture to fit the borders of the Block.",
    })

    const containSection = makeSection({
      texture,
      backgroundSize: 'contain',
      heading: 'backgroundSize: "contain"',
      description:
        ' fits the texture inside a Block, while keeping its aspect ratio and showing all of its surface.',
    })

    const coverSection = makeSection({
      texture,
      backgroundSize: 'cover',
      heading: 'backgroundSize: "cover"',
      description:
        ' extends the texture while keeping its aspect ratio, so that it covers the Block entirely.',
    })

    container.add(stretchSection, containSection, coverSection)
  })

  start()
}
