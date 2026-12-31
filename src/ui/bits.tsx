import type { FloorId } from '@/lib/config'
import { icons } from '@/lib/icons'
export function FloorIcon({ id, size = 36, tone = '#fff' }: { id: FloorId; size?: number; tone?: string }) {
  return <svg width={size} height={size} viewBox="0 0 64 64" fill="none" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[id].w} stroke={tone} /><path d={icons[id].g} stroke="#5be04e" /></svg>
}
export function Logo({ size = 1 }: { size?: number }) {
  return (
    <span className="relative inline-block leading-none" dir="ltr" lang="en" style={{ fontSize: `${size}rem` }}>
      <span style={{ fontFamily: 'Yellowtail, cursive', fontSize: '2.5em', color: '#f9b233', display: 'block', transform: 'rotate(-5deg)' }}>Happy</span>
      <svg viewBox="0 0 32 28" aria-hidden="true" style={{ position: 'absolute', width: '1.15em', right: '-0.75em', top: '-0.1em' }}><path fill="#54d248" d="M4 22C2 8 12 1 30 1c0 14-8 24-20 24zM0 26c0-7-4-12-9-14 0 8 3 13 9 14z" /></svg>
      <span style={{ display: 'block', fontWeight: 600, fontSize: '.78em', letterSpacing: '.5em', color: '#5be04e', textAlign: 'center', paddingInlineStart: '.9em', marginTop: '.1em', borderBottom: '2px solid #f5a81c', paddingBottom: '.2em' }}>LAND</span>
    </span>
  )
}
const p = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
export const SoundIcon = ({ on }: { on: boolean }) => <svg {...p}><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" />{on ? <path d="M15.500 9a4.500 4.500 0 0 1 0 6M18.300 6.500a8.500 8.500 0 0 1 0 11" /> : <path d="m16 9.500 5 5m0-5-5 5" />}</svg>
export const Down = () => <svg {...p}><path d="M12 5v14m-6-6 6 6 6-6" /></svg>
export const Pin = () => <svg {...p}><path d="M12 21s7-6.200 7-11.500a7 7 0 1 0-14 0C5 14.800 12 21 12 21z" /><circle cx="12" cy="9.500" r="2.500" /></svg>
export const Cross = () => <svg {...p}><path d="m6 6 12 12M18 6 6 18" /></svg>
