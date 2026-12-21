/** A placeholder per custom figure until its builder's file lands (never shipped: check + screenshots catch it). */
import type { ReactNode } from 'react'
const Stub = (name: string) => () => (
  <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', border: '2px dashed #CFDCF5', borderRadius: 18, fontFamily: 'DM Sans', color: '#0146C7' }}>{name}</div>
)
const NAMES: string[] = []
export const figures: Record<string, (p: Record<string, unknown>) => ReactNode> = Object.fromEntries(NAMES.map((n) => [n, Stub(n)]))
export const css = ''
