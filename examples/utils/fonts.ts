import type { FontJson } from 'three-vr-ui'
import robotoJson from '../assets/Roboto-msdf.json'
import robotoImage from '../assets/Roboto-msdf.png'
import ryeJson from '../assets/Rye.json'
import ryeImage from '../assets/Rye.png'
import sairaJson from '../assets/Saira.json'
import sairaImage from '../assets/Saira.png'

export interface DemoFontPair {
  readonly fontFamily: FontJson
  readonly fontTexture: string
}

export const ROBOTO_FONT: DemoFontPair = {
  fontFamily: robotoJson as unknown as FontJson,
  fontTexture: robotoImage,
}

export const SAIRA_FONT: DemoFontPair = {
  fontFamily: sairaJson as unknown as FontJson,
  fontTexture: sairaImage,
}

export const RYE_FONT: DemoFontPair = {
  fontFamily: ryeJson as unknown as FontJson,
  fontTexture: ryeImage,
}
