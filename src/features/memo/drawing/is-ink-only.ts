import { PAPER_WIDTH } from '@features/memo/drawing/drawing'

/** Whether the dark theme may turn the colors of a finished drawing around. `width` is what its block says: a drawing with pictures in it says more than the width of the paper. */
export const isInkOnly = (width: unknown) => typeof width !== 'number' || width <= PAPER_WIDTH
