import type { FloorId } from './config'
/** Line icons redrawn from the signs on the building. 64x64 view box; `w` is white, `g` is green. */
export const icons: Record<FloorId, { w: string; g: string }> = {
  cafe: {
    w: 'M13 25h31v10c0 10-6 16-15.500 16S13 45 13 35zM44 29h5a6 6 0 0 1 0 12h-6M8 57h42M20 32c6 2 12 2 17 0',
    g: 'M21 19c-4-4 3-6 0-12M29 19c-4-4 3-6 0-12M37 19c-4-4 3-6 0-12',
  },
  gym: {
    w: 'M19 50C10 43 9 32 13 20c2-8 8-13 14-11 5 2 6 8 2 11-3 2-6 1-7-1 1 6-1 10 0 15 6-7 15-7 19-1 8-2 14 6 14 22M19 50c8 6 19 7 28 5',
    g: 'M31 42c3 4 8 4 11 0',
  },
  gymnastic: {
    w: 'M29 25a5 5 0 1 0-.1 0M19 17c-5 15 5 25 14 33 5 4 11 7 17 8M23 33c6 3 14 2 21-4M30 47c-1 4-5 8-10 10',
    g: 'M36 7c14-3 18 12 10 29C39 50 26 60 12 55',
  },
  playground: {
    w: 'M13 25l9-14 9 14zM15 25v25h6M29 25v10M22 36a3.500 3.500 0 1 0-.1 0M27 37h11l7 20H20zM25 43h15M23 50h19',
    g: 'M32 29c4-9 11-7 13 1s4 14 13 15M46 45c3 4 8 4 11 2M8 53c3-2 5-2 8 0',
  },
}
export const leaf = 'M2 20C2 8 12 1 30 1c0 14-8 23-20 22M2 27C5 18 12 12 20 8'
