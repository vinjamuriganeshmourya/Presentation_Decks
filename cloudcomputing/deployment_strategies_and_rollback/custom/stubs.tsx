import type { ReactNode } from 'react'
/** Placeholders so the deck renders while a builder's figure is missing. Every name here is replaced by a builder file. */
const Stub = (name: string) => () => (
  <div style={{ width: '100%', height: '100%', minHeight: 120, display: 'grid', placeItems: 'center', border: '2px dashed #c9d3e6', borderRadius: 14, color: '#8a97b3', fontSize: 14 }}>{name}</div>
)
export const figures: Record<string, (p: Record<string, unknown>) => ReactNode> = {
  H_T02Everyday: Stub('H_T02Everyday'),
  H_T02Concept: Stub('H_T02Concept'),
  H_T03Everyday: Stub('H_T03Everyday'),
  H_T03Concept: Stub('H_T03Concept'),
  H_T07Everyday: Stub('H_T07Everyday'),
  H_T07Concept: Stub('H_T07Concept'),
  H_T12Everyday: Stub('H_T12Everyday'),
  H_T12Concept: Stub('H_T12Concept'),
  I_T13Everyday: Stub('I_T13Everyday'),
  I_T13Concept: Stub('I_T13Concept'),
  I_T15Everyday: Stub('I_T15Everyday'),
  I_T15Concept: Stub('I_T15Concept'),
  I_T19Everyday: Stub('I_T19Everyday'),
  I_T19Concept: Stub('I_T19Concept'),
}
