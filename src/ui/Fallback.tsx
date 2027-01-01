'use client'
import { type ReactNode } from 'react'
import { floors, mapsUrl, type ContactFloor, type FloorId } from '@/lib/config'
import { dict } from '@/lib/i18n'
import { set, useApp } from '@/lib/store'
import { FloorIcon, Logo, Pin } from './bits'
import Contact from './Contact'

/** The complete visit as a page, for browsers that cannot draw the 3D building */
export default function Fallback({ picker }: { picker: ReactNode }) {
  const lang = useApp((s) => s.lang), d = dict[lang]
  const visit = <a className="btn btn-gold" href={mapsUrl} target="_blank" rel="noopener"><Pin />{d.end.directions}</a>
  return (
    <main lang={lang} className="min-h-dvh bg-paper">
      <section className="relative grid min-h-[92svh] content-end overflow-hidden bg-coal text-white">
        <img src="./still/outside.webp" alt={d.brand} className="absolute inset-0 size-full object-cover" /><div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[rgb(16_24_54/.96)] via-[rgb(16_24_54/.62)] via-45% to-transparent to-85%" />
        <header className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 sm:p-5"><span className="rounded-2xl bg-coal px-5 pb-2 pt-2.5"><Logo size={0.8} /></span>{picker}</header>
        <div className="relative mx-auto w-full max-w-6xl px-5 pb-12">
          <h1 className="max-w-[16ch] text-[clamp(2.6rem,6vw,4.8rem)] font-semibold leading-[1.02] tracking-[-.025em]">{d.tagline}</h1>
          <p className="mt-4 max-w-[34rem] text-xl leading-relaxed">{d.intro}</p>
          <div className="mt-6 flex flex-wrap gap-3">{visit}</div>
          <nav aria-label={d.floorsNav} className="mt-8 flex flex-wrap gap-2">{floors.map((f) => <a key={f} href={`#${f}`} className="btn btn-line !px-4"><FloorIcon id={f} size={28} />{d.floors[f].name}</a>)}</nav>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-5 py-16">
        <p className="max-w-[40rem] text-lg leading-relaxed">{d.noWebgl} {d.concept}</p>
        {floors.map((f: FloorId, i) => (
          <section key={f} id={f} className={`mt-16 grid scroll-mt-6 items-center gap-6 lg:grid-cols-[1.7fr_1fr] lg:gap-12 ${i % 2 ? 'lg:[&>img]:order-2 lg:grid-cols-[1fr_1.7fr]' : ''}`}>
            <img src={`./still/${f}.webp`} loading="lazy" width={1440} height={810} alt={`${d.floors[f].name}, ${d.conceptAlt}`} className="aspect-video w-full rounded-[26px] object-cover" />
            <div><h2 className="text-4xl font-semibold">{d.floors[f].name}</h2><p className="mt-4 text-lg leading-relaxed">{d.floors[f].text}</p>
              {f !== 'cafe' && <button className="btn btn-dark mt-6" onClick={() => set({ contact: f as ContactFloor })}>{d.contact[f as ContactFloor]}</button>}</div>
          </section>
        ))}
        <section className="mt-20 rounded-[26px] bg-coal p-8 text-white sm:p-12"><h2 className="text-4xl font-semibold">{d.end.title}</h2><p className="mt-3 text-lg">{d.end.text}</p><p className="mt-4 flex items-center gap-3 text-lg font-medium"><Pin />{d.end.address}</p><div className="mt-6">{visit}</div></section>
      </div>
      <p className="px-5 pb-10 text-center text-[15px]"><a className="underline underline-offset-4" href="./credits.html">{d.credits}</a></p>
      <Contact />
    </main>
  )
}
