/** The session's one-off figures, merged from each builder's file (stubs first, so a missing figure shows a placeholder). */
import type { ComponentType, ReactNode } from 'react'
import { icons3dCss } from '@/engine/icons3d'
import { figkitCss } from '@/engine/figkit'
import * as stubs from './stubs'
import * as a from './a'
import * as b from './b'
import * as c from './c'
import * as d from './d'
import * as h from './h'
import * as i from './i'
import * as j from './j'

const drawn: Record<string, ComponentType<Record<string, unknown>>> = { ...stubs.figures, ...a.figures, ...b.figures, ...c.figures, ...d.figures, ...h.figures, ...i.figures, ...j.figures }

/**
 * `Zoom`: one of the figures above, drawn on its fixed w0 x h0 canvas and scaled up by k as a whole, so the aspect ratio
 * and every position inside it hold. Review 2026-12-04: slides 9, 25 and 34 (T03, T14, T20) lost their points and
 * became `lead` slides; the figure is centred and enlarged into the freed space. `figW` / `figH` on the slide = w0*k / h0*k.
 */
function Zoom(p: Record<string, unknown>): ReactNode {
  const { of, k = 1, w0 = 546, h0 = 330, w: _w, h: _h, ...rest } = p as { of: string; k?: number; w0?: number; h0?: number; w?: number; h?: number }
  void _w
  void _h
  const F = drawn[of]
  if (!F) throw new Error(`[deck] Zoom: no custom figure "${of}"`)
  return (
    <div style={{ width: w0 * k, height: h0 * k, margin: '0 auto' }}>
      <div style={{ width: w0, height: h0, transform: `scale(${k})`, transformOrigin: '0 0' }}><F {...rest} /></div>
    </div>
  )
}

export const figures = { ...drawn, Zoom }
export const css = [icons3dCss, figkitCss, a.css ?? '', b.css ?? '', c.css ?? '', d.css ?? '', h.css ?? '', i.css ?? '', j.css ?? ''].join('\n')
/** No whole-slide components in this deck. */
export const slides = {}
