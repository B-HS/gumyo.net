import type { DrawingColor, DrawingPen, DrawingShape } from '@features/memo/drawing/drawing'

export const DRAWING_MODES = ['select', 'pen', 'eraser', 'shape', 'text', 'space'] as const

export type DrawingMode = (typeof DRAWING_MODES)[number]

export const DRAWING_ERASERS = ['whole', 'part'] as const

export type DrawingEraser = (typeof DRAWING_ERASERS)[number]

/** What a press on the paper does. */
export type DrawingTool = { mode: DrawingMode; pen: DrawingPen; eraser: DrawingEraser; shape: DrawingShape; color: DrawingColor; size: number }
