/** Service Discovery with Eureka's figures: d (every 2D figure), h (the 3D analogy pair). */
import { icons3dCss } from '@/engine/icons3d'
import { figkitCss } from '@/engine/figkit'
import { kitCss } from './kit'
import * as d from './d'
import * as h from './h'

export const figures = { ...d.figures, ...h.figures }
export const css = [icons3dCss, figkitCss, kitCss()].join('\n')
/** no custom slide in this deck; the engine reads this name */
export const slides = {}
