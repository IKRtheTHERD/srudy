import d from '../../tools/blender/dims.json'
/** One source of truth for the building, shared with the Blender scripts. Provisional until the client confirms. */
export const dims = d
export const { W, D, FH, FRONT, CEIL } = d
export const BACK = FRONT - D
export const BAY = (d.GLASS_X1 - d.GLASS_X0) / 9
/** x range of the glazing that slides open, per floor */
export const opening = (i: number): [number, number] => i === 0 ? [d.GLASS_X0 + (d.GROUND_GLASS_X1 - d.GLASS_X0) / 3, d.GLASS_X0 + (d.GROUND_GLASS_X1 - d.GLASS_X0) * 2 / 3] : [d.GLASS_X0 + 2 * BAY, d.GLASS_X0 + 6 * BAY]
