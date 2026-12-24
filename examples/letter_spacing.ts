import { Color } from 'three'
import { Block, Text } from 'three-vr-ui'
import { createDemoScene } from './utils/createDemoScene.ts'
import { ROBOTO_FONT } from './utils/fonts.ts'

window.addEventListener('load', init)

function init(): void {
  const { scene, start } = createDemoScene()

  const container = new Block({
    width: 3,
    height: 0.5,
    padding: 0.05,
    justifyContent: 'center',
    textAlign: 'center',
    alignItems: 'start',
    ...ROBOTO_FONT,
    backgroundOpacity: 0,
  })

  container.position.set(0, 1, -1.8)
  container.rotation.x = -0.55
  scene.add(container)

  for (let i = -2; i < 3; i++) {
    const letterSpace = i / 10
    const opacity = letterSpace === 0 ? 1 : 0.5

    const titleBox = new Block({
      width: 1,
      height: 0.1,
      margin: 0.01,
      padding: 0.025,
      justifyContent: 'center',
      backgroundColor: new Color(0xff9900),
      backgroundOpacity: opacity,
      textAlign: 'left',
    })

    titleBox.add(
      new Text({
        content: `.set({letterSpacing: ${letterSpace}})`,
        fontSize: 0.055,
      }),
    )

    const textBox = new Block({
      width: 3,
      height: 0.1,
      margin: 0.01,
      justifyContent: 'center',
      backgroundOpacity: opacity,
    })

    textBox.add(
      new Text({
        content:
          '.letterSpacing adds a constant space between each characters.',
        fontSize: 0.055,
        letterSpacing: letterSpace,
      }),
    )

    container.add(titleBox, textBox)
  }

  const animatedTitleBox = new Block({
    width: 1,
    height: 0.1,
    margin: 0.01,
    padding: 0.025,
    justifyContent: 'center',
    backgroundColor: new Color(0xff9900),
    backgroundOpacity: 0.5,
    textAlign: 'left',
  })

  animatedTitleBox.add(
    new Text({
      content: 'animated letterSpacing',
      fontSize: 0.055,
    }),
  )

  const animatedTextBox = new Block({
    width: 3,
    height: 0.1,
    margin: 0.01,
    justifyContent: 'center',
    backgroundOpacity: 0.5,
  })

  const animatedText = new Text({
    content: '.letterSpacing adds a constant space between each characters.',
    fontSize: 0.055,
  })

  animatedTextBox.add(animatedText)
  container.add(animatedTitleBox, animatedTextBox)

  let letterSpacingSpeed = 0.005

  start({
    afterRender: () => {
      let lspace = animatedText.getLetterSpacing()

      lspace += letterSpacingSpeed

      if (lspace < -0.6) {
        lspace = -0.6
        letterSpacingSpeed *= -1
      } else if (lspace > 0.4) {
        lspace = 0.4
        letterSpacingSpeed *= -1
      }

      animatedText.set({ letterSpacing: lspace })
    },
  })
}
