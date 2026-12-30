import { z } from 'zod'

/** The pens that leave ink. */
export const DRAWING_PENS = ['pen', 'fountain', 'monoline', 'pencil', 'crayon', 'marker'] as const

export type DrawingPen = (typeof DRAWING_PENS)[number]

export const DRAWING_SHAPES = ['line', 'arrow', 'rectangle', 'ellipse'] as const

export type DrawingShape = (typeof DRAWING_SHAPES)[number]

/** Inks on white paper. The dark theme turns the finished picture around, so black shows as white there. */
export const DRAWING_COLORS = { black: '#171717', gray: '#737373', red: '#dc2626', orange: '#ea580c', green: '#15803d', blue: '#1d4ed8' } as const

export type DrawingColor = keyof typeof DRAWING_COLORS

export const DRAWING_SIZES = [3, 6, 12] as const

const VERSION = 2
const STROKES_VERSION = 1
const MAX_LENGTH = 20_000

const colorSchema = z.enum(['black', 'gray', 'red', 'orange', 'green', 'blue']).catch('black')
const sizeSchema = z.number().positive()
const lengthSchema = z.number().positive().max(MAX_LENGTH)
/** Pictures are part of the drawing, so that it stays whole when their own files are gone. */
const pictureDataSchema = z.string().regex(/^data:image\/(?:png|jpeg|webp);base64,/)

const strokeSchema = z.object({
    tool: z.enum(DRAWING_PENS),
    color: colorSchema,
    size: sizeSchema,
    /** One after the other: x, y and the pressure from 0 to 1. */
    points: z.array(z.number()),
})

/** Things with the same `group` are chosen and moved as one. */
const groupSchema = z.string().optional()

const itemSchema = z.discriminatedUnion('type', [
    strokeSchema.extend({ type: z.literal('stroke'), group: groupSchema }),
    z.object({
        type: z.literal('shape'),
        shape: z.enum(DRAWING_SHAPES),
        color: colorSchema,
        size: sizeSchema,
        x: z.number(),
        y: z.number(),
        /** From the first corner to the last. Both can be negative. */
        width: z.number(),
        height: z.number(),
        group: groupSchema,
    }),
    z.object({
        type: z.literal('text'),
        text: z.string(),
        color: colorSchema,
        /** How tall a line is. */
        size: sizeSchema,
        x: z.number(),
        y: z.number(),
        group: groupSchema,
    }),
    z.object({
        type: z.literal('picture'),
        data: pictureDataSchema,
        x: z.number(),
        y: z.number(),
        width: sizeSchema,
        height: sizeSchema,
        group: groupSchema,
    }),
])

const drawingSchema = z.object({
    version: z.literal(VERSION),
    width: lengthSchema,
    height: lengthSchema,
    items: z.array(itemSchema),
})

/** What the first version wrote. */
const strokesSchema = z.object({
    version: z.literal(STROKES_VERSION),
    width: lengthSchema,
    height: lengthSchema,
    strokes: z.array(strokeSchema),
})

export type DrawingItem = z.output<typeof itemSchema>
export type DrawingStroke = Extract<DrawingItem, { type: 'stroke' }>
export type DrawingShapeItem = Extract<DrawingItem, { type: 'shape' }>
export type DrawingText = Extract<DrawingItem, { type: 'text' }>
export type DrawingPicture = Extract<DrawingItem, { type: 'picture' }>
export type Drawing = Omit<z.output<typeof drawingSchema>, 'version'>

/** Every paper is this wide, whatever screen it was drawn on. */
export const PAPER_WIDTH = 1000

export const writeDrawing = (drawing: Drawing) => JSON.stringify({ version: VERSION, ...drawing })

/** Reads a drawing, or returns `null` for what a newer version has written. */
export const readDrawing = (text: string): Drawing | null => {
    try {
        const value: unknown = JSON.parse(text)
        const old = strokesSchema.safeParse(value)
        if (old.success) {
            const { width, height, strokes } = old.data
            return { width, height, items: strokes.map((stroke) => ({ type: 'stroke', ...stroke })) }
        }
        const { width, height, items } = drawingSchema.parse(value)
        return { width, height, items }
    } catch {
        return null
    }
}
