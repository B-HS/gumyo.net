import { z } from 'zod'

export const DRAWING_TOOLS = ['pen', 'marker', 'eraser'] as const

export type DrawingTool = (typeof DRAWING_TOOLS)[number]

/** Inks on white paper. The dark theme turns the finished picture around, so black shows as white there. */
export const DRAWING_COLORS = { black: '#171717', gray: '#737373', red: '#dc2626', orange: '#ea580c', green: '#15803d', blue: '#1d4ed8' } as const

export type DrawingColor = keyof typeof DRAWING_COLORS

export const DRAWING_SIZES = [3, 6, 12] as const

const VERSION = 1
const MAX_LENGTH = 20_000

const strokeSchema = z.object({
    tool: z.enum(['pen', 'marker']),
    color: z.enum(['black', 'gray', 'red', 'orange', 'green', 'blue']).catch('black'),
    size: z.number().positive(),
    /** One after the other: x, y and the pressure from 0 to 1. */
    points: z.array(z.number()),
})

const drawingSchema = z.object({
    version: z.literal(VERSION),
    width: z.number().positive().max(MAX_LENGTH),
    height: z.number().positive().max(MAX_LENGTH),
    strokes: z.array(strokeSchema),
})

export type DrawingStroke = z.output<typeof strokeSchema>

export type Drawing = Omit<z.output<typeof drawingSchema>, 'version'>

/** Every paper is this wide, whatever screen it was drawn on. */
export const PAPER_WIDTH = 1000

const POINT_LENGTH = 3
const MARGIN = 40
const MIN_HEIGHT = 200
const MARKER_SCALE = 4
const MARKER_ALPHA = 0.35
const PRESSURE_FLOOR = 0.4
const PRESSURE_SCALE = 1.2
const PAPER_COLOR = '#ffffff'
const PICTURE_SCALE = 2
const PICTURE_TYPE = 'image/png'
const SOURCE_TYPE = 'application/json'

type Point = { x: number; y: number; pressure: number }

export const listPoints = ({ points }: DrawingStroke): readonly Point[] =>
    Array.from({ length: Math.floor(points.length / POINT_LENGTH) }, (_, index) => ({
        x: points[index * POINT_LENGTH] ?? 0,
        y: points[index * POINT_LENGTH + 1] ?? 0,
        pressure: points[index * POINT_LENGTH + 2] ?? 1,
    }))

const getDistance = (from: Point, to: Point, x: number, y: number) => {
    const length = (to.x - from.x) ** 2 + (to.y - from.y) ** 2
    const share = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - from.x) * (to.x - from.x) + (y - from.y) * (to.y - from.y)) / length))
    return Math.hypot(x - from.x - share * (to.x - from.x), y - from.y - share * (to.y - from.y))
}

/** Takes away the strokes that a point touches, each as a whole. */
export const eraseAt = (strokes: readonly DrawingStroke[], x: number, y: number, radius: number) =>
    strokes.filter((stroke) => {
        const points = listPoints(stroke)
        return !points.some((point, index) => getDistance(points[Math.max(0, index - 1)] ?? point, point, x, y) <= radius + stroke.size / 2)
    })

/** Draws one stroke. The pressure of a pen changes its width, and a marker lets shine through what is below it. */
export const drawStroke = (context: CanvasRenderingContext2D, stroke: DrawingStroke) => {
    const points = listPoints(stroke)
    const [first] = points
    if (first === undefined) return

    const isMarker = stroke.tool === 'marker'
    const getWidth = ({ pressure }: Point) => (isMarker ? stroke.size * MARKER_SCALE : stroke.size * (PRESSURE_FLOOR + PRESSURE_SCALE * pressure))
    context.save()
    context.strokeStyle = DRAWING_COLORS[stroke.color]
    context.fillStyle = DRAWING_COLORS[stroke.color]
    context.globalAlpha = isMarker ? MARKER_ALPHA : 1
    context.lineCap = 'round'
    context.lineJoin = 'round'

    if (points.length === 1) {
        context.beginPath()
        context.arc(first.x, first.y, getWidth(first) / 2, 0, Math.PI * 2)
        context.fill()
        context.restore()
        return
    }

    const middle = (from: Point, to: Point) => ({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 })
    context.beginPath()
    context.moveTo(first.x, first.y)
    points.slice(1).forEach((point, index) => {
        const last = points[index] ?? first
        const next = middle(last, point)
        context.lineWidth = getWidth(last)
        context.quadraticCurveTo(last.x, last.y, next.x, next.y)
        if (isMarker) return
        context.stroke()
        context.beginPath()
        context.moveTo(next.x, next.y)
    })
    const end = points.at(-1) ?? first
    context.lineTo(end.x, end.y)
    context.stroke()
    context.restore()
}

/** Draws everything onto white paper that is as wide as the canvas. */
export const drawPaper = (canvas: HTMLCanvasElement, strokes: readonly DrawingStroke[]) => {
    const context = canvas.getContext('2d')
    if (context === null) return
    const scale = canvas.width / PAPER_WIDTH
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.fillStyle = PAPER_COLOR
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.setTransform(scale, 0, 0, scale, 0, 0)
    strokes.forEach((stroke) => drawStroke(context, stroke))
}

/** Cuts off the empty paper below the last stroke. */
const getUsedHeight = (strokes: readonly DrawingStroke[], height: number) => {
    const lowest = Math.max(0, ...strokes.map((stroke) => listPoints(stroke).reduce((last, { y }) => Math.max(last, y), 0)))
    return Math.round(Math.min(height, Math.max(MIN_HEIGHT, lowest + MARGIN)))
}

const toPicture = (canvas: HTMLCanvasElement) =>
    new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => (blob === null ? reject(new Error('the canvas gave no picture')) : resolve(blob)), PICTURE_TYPE)
    })

/** Makes the two files of a drawing: the picture that every screen can show, and the strokes with which it goes on. */
export const createDrawingFiles = async (strokes: readonly DrawingStroke[], paperHeight: number, name: string) => {
    const height = getUsedHeight(strokes, paperHeight)
    const canvas = document.createElement('canvas')
    canvas.width = PAPER_WIDTH * PICTURE_SCALE
    canvas.height = height * PICTURE_SCALE
    drawPaper(canvas, strokes)
    const source = JSON.stringify({ version: VERSION, width: PAPER_WIDTH, height, strokes })
    return {
        picture: new File([await toPicture(canvas)], `${name}.png`, { type: PICTURE_TYPE }),
        source: new File([source], `${name}.json`, { type: SOURCE_TYPE }),
        width: PAPER_WIDTH,
        height,
    }
}

/** Reads the strokes of a drawing, or returns `null` for what another version has written. */
export const readDrawing = (text: string): Drawing | null => {
    try {
        const { width, height, strokes } = drawingSchema.parse(JSON.parse(text))
        return { width, height, strokes }
    } catch {
        return null
    }
}
