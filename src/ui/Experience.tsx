'use client'
import dynamic from 'next/dynamic'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import { audio } from '@/lib/audio'
import { floors, mapsUrl, site, type ContactFloor } from '@/lib/config'
import { dict, isRtl, langs, type Lang } from '@/lib/i18n'
import { set, useApp } from '@/lib/store'
import { buildTimeline, stops, target, TOTAL, world } from '@/lib/world'
import { Down, FloorIcon, Logo, Pin, SoundIcon } from './bits'
import Contact from './Contact'
import Fallback from './Fallback'

const Scene = dynamic(() => import('@/scene/Scene'), { ssr: false })
class Guard extends Component<{ children: ReactNode }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  componentDidCatch(e: unknown) { console.error(e); set({ webgl: false, ready: true }) }
  render() { return this.state.bad ? null : this.props.children }
}

export default function Experience() {
  const { lang, entered, ready, sound, section, close, touched, webgl } = useApp()
  const d = dict[lang], rtl = isRtl(lang), track = useRef<HTMLDivElement>(null), lenis = useRef<Lenis | null>(null)
  const [boot, setBoot] = useState(false)

  useEffect(() => {
    const el = document.createElement('canvas'), gl = el.getContext('webgl2')
    const small = matchMedia('(pointer: coarse)').matches || innerWidth < 760 || (navigator.hardwareConcurrency ?? 8) < 4
    const q = new URLSearchParams(location.search)
    let saved: string | null = null
    try { saved = localStorage.getItem('lang') } catch {}
    set({ quality: q.has('hq') ? 'high' : small || q.has('lq') ? 'low' : 'high', webgl: !!gl && !q.has('nogl'), ...(saved && langs.some((l) => l.id === saved) ? { lang: saved as Lang } : {}) })
    if (!gl || q.has('nogl')) { set({ ready: true }); setBoot(true); return }
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    // Signs are painted with these fonts, so wait for them before building the scene
    Promise.race([Promise.all(['600 54px "Outfit Variable"', '270px Yellowtail'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 4000))]).catch(() => {}).then(() => setBoot(true))
    const vis = () => audio.hidden(document.hidden)
    document.addEventListener('visibilitychange', vis)
    return () => document.removeEventListener('visibilitychange', vis)
  }, [])

  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = rtl ? 'rtl' : 'ltr' }, [lang, rtl])
  useEffect(() => { document.documentElement.classList.toggle('locked', webgl && !entered); if (entered) lenis.current?.start(); else { scrollTo(0, 0); lenis.current?.stop() } }, [entered, webgl])

  useEffect(() => {
    if (!boot || !webgl || !track.current) return
    history.scrollRestoration = 'manual'
    const l = new Lenis({ lerp: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0.1, wheelMultiplier: 0.9 })
    lenis.current = l; if (!useApp.getState().entered) l.stop()
    l.on('scroll', ScrollTrigger.update)
    const raf = (t: number) => l.raf(t * 1000)
    gsap.ticker.add(raf); gsap.ticker.lagSmoothing(0)
    const kill = buildTimeline(track.current)
    return () => { gsap.ticker.remove(raf); kill(); l.destroy(); lenis.current = null }
  }, [boot, webgl])

  const veil = useRef<HTMLDivElement>(null)
  const go = (i: number) => {
    const max = document.documentElement.scrollHeight - innerHeight, to = (stops[i] / TOTAL) * max, far = Math.abs(stops[i] - target.t)
    audio.sfx('click')
    // neighbouring floors are one glide apart; anything further is a clean cut instead of a rush through every room
    if (far < 19 && !matchMedia('(prefers-reduced-motion: reduce)').matches) { lenis.current?.scrollTo(to, { duration: 3.6, easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) }); return }
    const v = veil.current; if (!v) return
    v.style.opacity = '1'; setTimeout(() => { lenis.current?.scrollTo(to, { immediate: true, force: true }); ScrollTrigger.update(); const t0 = performance.now(), show = () => { if (i > 0 && i < 5 && !world.lit[i - 1] && performance.now() - t0 < 9000) setTimeout(show, 120); else v.style.opacity = '0' }; setTimeout(show, 420) }, 330)
  }
  const enter = async (withSound: boolean) => { if (withSound) set({ sound: await audio.toggle(true) }); set({ entered: true }) }
  const setLang = (l: Lang) => { set({ lang: l }); audio.sfx('click'); try { localStorage.setItem('lang', l) } catch {} }
  const langPicker = (
    <div role="group" aria-label={d.language} className="flex rounded-full bg-coal p-1">
      {langs.map((l) => <button key={l.id} lang={l.id} aria-label={l.label} aria-pressed={lang === l.id} onClick={() => setLang(l.id)} className={`min-h-[38px] rounded-full px-3 text-[15px] font-medium sm:px-4 ${lang === l.id ? 'bg-gold text-[#241803]' : 'text-white hover:bg-white/10'}`}><span className="sm:hidden">{l.short}</span><span className="max-sm:hidden">{l.label}</span></button>)}
    </div>
  )

  if (!webgl) return <Fallback picker={langPicker} />

  const on = (i: number) => entered && section === i
  return (
    <main lang={lang}>
      <div className="scene">{boot && <Guard><Scene /></Guard>}</div>
      <div ref={track} aria-hidden="true" style={{ height: '1900vh', pointerEvents: 'none' }} />

      <div className="pointer-events-none fixed inset-0 z-20 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
        <div aria-hidden="true" className="shade absolute inset-0 transition-opacity duration-700" style={{ opacity: on(0) || on(5) ? 1 : 0 }} />
        <header className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 sm:p-5" style={{ opacity: entered ? 1 : 0, visibility: entered ? 'visible' : 'hidden', transition: 'opacity .6s' }}>
          <button onClick={() => go(0)} aria-label={`${site.name}, ${d.outside}`} className="rounded-2xl bg-coal px-5 pb-2 pt-2.5 sm:px-6"><Logo size={0.8} /></button>
          <div className="flex items-center gap-2">{langPicker}
            <button className="round" aria-pressed={sound} aria-label={sound ? d.soundOff : d.soundOn} onClick={async () => { const v = !sound; const ok = await audio.toggle(v); set({ sound: v && ok }) }}><SoundIcon on={sound} /></button></div>
        </header>

        <section className="panel inset-x-5 bottom-[13svh] max-w-[34rem] text-white sm:bottom-[12svh] sm:start-[5vw] sm:end-auto" data-on={on(0)}>
          <h1 className="text-[clamp(2.5rem,5.4vw,4.6rem)] font-semibold leading-[1.02] tracking-[-.025em] [text-shadow:0_2px_24px_rgb(20_30_60/.55)]">{d.tagline}</h1>
          <p className="mt-4 max-w-[30rem] text-lg leading-relaxed [text-shadow:0_1px_14px_rgb(20_30_60/.75)] sm:text-xl">{d.intro}</p>
          <button onClick={() => go(1)} className="btn btn-gold mt-6">{d.scroll}<span className="nudge"><Down /></span></button>
        </section>

        {([[6, d.map], [7, d.exterior]] as const).map(([n, x]) => (
          <section key={n} className="panel inset-x-3 bottom-[122px] max-w-[26rem] rounded-[26px] bg-coal p-5 text-white sm:inset-x-auto sm:bottom-[12svh] sm:start-[4vw] sm:p-7 short:max-w-[17rem] short:!p-4" data-on={on(n)}>
            <h2 className="text-[clamp(1.7rem,2.6vw,2.3rem)] font-semibold leading-[1.1] tracking-[-.02em]">{x.title}</h2>
            <p className="mt-2.5 text-[1.08rem] leading-relaxed">{x.text}</p>
          </section>
        ))}

        {floors.map((f, i) => (
          <section key={f} className="panel inset-x-3 bottom-[84px] sm:inset-x-auto sm:start-[4vw] sm:bottom-[9svh] sm:w-[21rem] short:bottom-3 short:w-[17rem]" data-on={on(i + 1)}>
            <div className="card p-5 sm:p-7 short:p-4">
              <h2 className="whitespace-nowrap text-[1.7rem] font-semibold leading-none sm:text-[1.8rem]"><span className="plate"><span className="pb-1">{d.floors[f].name}</span></span></h2>
              <div className="fold" data-shut={close}><div>
                <p className="mt-4 text-[1.05rem] leading-relaxed short:hidden sm:mt-5 sm:text-[1.12rem]">{d.floors[f].text}</p>
                {!touched && <p className="mt-4 text-[15px] leading-snug text-[#5b5f6b] max-sm:hidden short:hidden">{d.hint}</p>}
                <p className="mt-4 text-[14px] leading-snug text-[#5b5f6b]">{d.concept}</p>
              </div></div>
              {f !== 'cafe' && <button className="btn btn-gold mt-4 w-full sm:mt-5" onClick={() => { audio.sfx('click'); set({ contact: f }) }}>{d.contact[f]}</button>}
            </div>
          </section>
        ))}

        <section className="panel inset-x-5 bottom-[96px] text-white sm:bottom-[8svh] sm:start-[5vw] sm:end-auto sm:max-w-[40rem] short:bottom-3" data-on={on(5)}>
          <p className="mb-3 max-sm:hidden low:hidden"><span className="plate text-lg font-semibold"><span className="py-0.5">{d.soon}</span></span></p>
          <h2 className="text-[clamp(2.6rem,5.4vw,4.6rem)] font-semibold leading-[1.02] tracking-[-.025em] short:text-[2rem]">{d.end.title}</h2>
          <p className="mt-3 text-lg leading-relaxed short:hidden sm:text-xl">{d.end.text}</p>
          <p className="mt-4 flex flex-wrap items-center gap-x-3 short:mt-2 text-lg font-medium"><Pin /><span>{d.end.address}</span></p>
          <a className="btn btn-gold mt-5 short:mt-3" href={mapsUrl} target="_blank" rel="noopener">{d.end.directions}</a>
          <p className="mt-6 font-medium short:mt-3">{d.end.talk}</p>
          <div className="mt-2.5 flex flex-wrap gap-2.5">{(['gym', 'gymnastic', 'playground'] as ContactFloor[]).map((f) => <button key={f} className="btn btn-line !px-4 max-sm:min-h-[46px] max-sm:!px-3" aria-label={d.contact[f]} onClick={() => set({ contact: f })}><FloorIcon id={f} size={28} /><span className="max-sm:text-[15px]">{d.floors[f].name}</span></button>)}</div>
          <p className="mt-5 text-[15px] short:mt-2"><a className="underline underline-offset-4" href="./credits.html" target="_blank" rel="noopener">{d.credits}</a></p>
        </section>

        <p className="attrib" dir="ltr" lang="en" style={{ opacity: on(0) || on(6) || on(7) ? 1 : 0 }}>Map © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, Microsoft footprints. Contains modified Copernicus Sentinel data 2026. Terrain: Mapzen/AWS.</p>
        <nav aria-label={d.floorsNav} className="lift absolute inset-x-3 bottom-3 flex overflow-hidden rounded-2xl bg-coal sm:inset-x-auto sm:bottom-auto sm:end-5 sm:top-1/2 sm:-translate-y-1/2 sm:flex-col sm:overflow-visible" style={{ opacity: entered ? 1 : 0, visibility: entered ? 'visible' : 'hidden', transition: 'opacity .6s' }}>
          {[3, 2, 1, 0].map((i) => <button key={i} aria-current={section === i + 1} aria-label={d.floors[floors[i]].name} onClick={() => go(i + 1)} className={i === 3 ? 'sm:rounded-t-2xl' : i === 0 ? 'sm:rounded-b-2xl' : ''}><FloorIcon id={floors[i]} /><span className="tip">{d.floors[floors[i]].name}</span></button>)}
        </nav>
      </div>

      <div ref={veil} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[15] bg-coal opacity-0 transition-opacity duration-300" />
      <div className="scrim fixed inset-0 z-30 flex flex-col items-center justify-end px-5 pb-[9svh] text-center text-white transition-opacity duration-700" style={{ opacity: entered ? 0 : 1, visibility: entered ? 'hidden' : 'visible', transitionProperty: 'opacity, visibility', background: ready ? undefined : '#232a3a' }}>
        <div className="absolute inset-x-0 top-0 flex justify-center p-4 sm:justify-end sm:p-5">{langPicker}</div>
        <div className={'short:origin-bottom short:scale-[.6] ' + (ready ? 'rounded-[28px] bg-coal px-12 pb-6 pt-7' : 'pb-6')}><Logo size={ready ? 1.7 : 2.1} /></div>
        <p className="mt-5 text-2xl font-semibold sm:text-3xl">{d.tagline}</p>
        <p className="mt-2 max-w-[34rem] text-lg leading-relaxed sm:text-xl">{d.intro}</p>
        <div className="mt-6 flex min-h-[112px] flex-wrap items-start justify-center gap-3 sm:min-h-[50px]" aria-live="polite">
          {ready ? <><button className="btn btn-gold" onClick={() => enter(true)}><SoundIcon on />{d.enterSound}</button><button className="btn btn-line" onClick={() => enter(false)}>{d.enterQuiet}</button></> : <p className="text-lg text-white/85">{d.loading}…</p>}
        </div>
      </div>
      <Contact />
    </main>
  )
}
