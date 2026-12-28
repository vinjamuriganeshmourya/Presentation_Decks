/** Service Communication with Feign's figures: c (every 2D figure), h (the two 3D analogies). */
import { icons3dCss } from '@/engine/icons3d'
import { figkitCss } from '@/engine/figkit'
import { kitCss } from './kit'
import * as c from './c'
import * as h from './h'

export const figures = { ...c.figures, ...h.figures }
export const css = [icons3dCss, figkitCss, kitCss()].join('\n')
/** no custom slide in this deck; the engine reads this name */
export const slides = {}
