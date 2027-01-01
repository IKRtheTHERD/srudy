import { create } from 'zustand'
import type { ContactFloor } from './config'
import type { Lang } from './i18n'

export type Quality = 'high' | 'low'
type S = {
  lang: Lang
  entered: boolean
  ready: boolean
  sound: boolean
  /** 0 outside, 1-4 floors, 5 ending; -1 while travelling between two of them */
  section: number
  /** the camera is close to someone: the text steps back */
  close: boolean
  bubble: string | null
  contact: ContactFloor | null
  touched: boolean
  quality: Quality
  webgl: boolean
}
export const useApp = create<S>(() => ({
  lang: 'en', entered: false, ready: false, sound: false, section: 0, close: false,
  bubble: null, contact: null, touched: false, quality: 'high', webgl: true,
}))
export const set = useApp.setState
