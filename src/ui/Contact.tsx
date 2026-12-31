'use client'
import { useEffect, useRef, useState } from 'react'
import { mapsUrl, site } from '@/lib/config'
import { dict } from '@/lib/i18n'
import { set, useApp } from '@/lib/store'
import { Cross, FloorIcon, Pin } from './bits'

export default function Contact() {
  const { contact, lang } = useApp(), ref = useRef<HTMLDialogElement>(null), d = dict[lang]
  const [topic, setTopic] = useState(0), [name, setName] = useState('')
  const floor = contact ?? 'gym', number = site.whatsapp[floor]
  useEffect(() => { if (contact) { setTopic(0); ref.current?.showModal() } else ref.current?.close() }, [contact])
  const text = `${d.dialog.hello} ${d.floors[floor].name}: ${d.topics[floor][topic]}.${name.trim() ? ` ${d.dialog.from} ${name.trim()}.` : ''}`
  return (
    <dialog ref={ref} className="card w-[min(29rem,calc(100vw-2rem))]" data-lenis-prevent aria-labelledby="contact-title"
      onClose={() => set({ contact: null })} onClick={(e) => { if (e.target === ref.current) ref.current.close() }}>
      <form method="dialog" className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 id="contact-title" className="text-[1.75rem] font-semibold leading-tight">{d.contact[floor]}</h2>
          <button className="round shrink-0" aria-label={d.dialog.close} value="close"><Cross /></button>
        </div>
        {number ? (
          <>
            <fieldset className="mt-6"><legend className="mb-3 font-medium">{d.dialog.about}</legend>
              <div className="flex flex-wrap gap-2">{d.topics[floor].map((x, i) => <label key={x} className="chip"><input type="radio" name="topic" id={`topic-${i}`} checked={topic === i} onChange={() => setTopic(i)} /><span>{x}</span></label>)}</div>
            </fieldset>
            <label className="mt-6 block font-medium" htmlFor="contact-name">{d.dialog.name}</label>
            <input id="contact-name" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} className="mt-2 h-12 w-full rounded-2xl bg-white px-4 text-base ring-2 ring-[#d9d2c4]" />
            <a className="btn btn-gold mt-6 w-full" target="_blank" rel="noopener" href={`https://wa.me/${number}?text=${encodeURIComponent(text)}`}>{d.dialog.send}</a>
          </>
        ) : (
          <>
            <div className="mt-5 flex items-center gap-4"><span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-coal"><FloorIcon id={floor} size={44} /></span><p className="text-[1.05rem] leading-relaxed">{d.dialog.noNumber}</p></div>
            <a className="btn btn-gold mt-6 w-full" target="_blank" rel="noopener" href={mapsUrl}><Pin />{d.end.directions}</a>
          </>
        )}
      </form>
    </dialog>
  )
}
