import type { CSSProperties } from 'react'
import { colors } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { EASE, ORANGE, Show, heading } from '@/engine/figkit'

/*
 * A point's name drawn inside a figure (review 2026-12-11: "keep the points in the visual", the points column removed on
 * slides 6, 21, 31 and 41). A white pill with the deck's rim, the name in the heading face; lit with the orange ring
 * when its press is the one being explained. Anchored at (x, y): `align` says which edge of the pill sits on x.
 */
const RIM = 'inset 0 0 0 1.5px #D3DEF6, 0 10px 20px -12px rgba(31,64,140,0.5)'
const LIT = `inset 0 0 0 2.5px ${ORANGE}, 0 10px 22px -12px rgba(255,138,61,0.7)`

export function NameTag({ x, y, text, on = true, lit = false, align = 'center', size = 17, delay = 0 }: { x: number; y: number; text: string; on?: boolean; lit?: boolean; align?: 'left' | 'center' | 'right'; size?: number; delay?: number }) {
  const instant = useInstant()
  const shift = align === 'center' ? '-50%' : align === 'right' ? '-100%' : '0'
  const pill: CSSProperties = { display: 'inline-flex', alignItems: 'center', height: 40, padding: '0 16px', borderRadius: 12, background: '#FFFFFF', boxShadow: lit ? LIT : RIM, whiteSpace: 'nowrap', transition: instant ? 'none' : `box-shadow 420ms ${EASE}`, ...heading(size, colors.ink) }
  return (
    <Show on={on} delay={delay} style={{ position: 'absolute', left: x, top: y, width: 0, height: 0, zIndex: 4 }}>
      <span data-fk="name" style={{ position: 'absolute', left: 0, top: 0, display: 'block', transform: `translate(${shift}, -50%)` }}>
        <span style={pill}>{text}</span>
      </span>
    </Show>
  )
}
