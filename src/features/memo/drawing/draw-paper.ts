import {
    type Drawing,
    DRAWING_COLORS,
    type DrawingItem,
    type DrawingShapeItem,
    type DrawingStroke,
    type DrawingText,
    PAPER_WIDTH,
} from '@features/memo/drawing/drawing'
import { getStrokeWidth, listPoints, type Place, TEXT_LINE_HEIGHT } from '@features/memo/drawing/drawing-items'

/** The opened pictures of a drawing by their data. */
export type OpenedPictures = ReadonlyMap<string, HTMLImageElement>

export const DRAWING_FONT = "'Pretendard Variable', Pretendard, system-ui, sans-serif"

const MARKER_ALPHA = 0.35
const PENCIL_ALPHA = 0.7
const CRAYON_ALPHA = 0.45
const CRAYON_PASSES = [0, 1, 2]
const PRESSURE_FLOOR = 0.4
const PRESSURE_SCALE = 1.2
const NIB_ANGLE = Math.PI / 4
const NIB_FLOOR = 0.35
const NIB_SCALE = 1.6
const ARROW_LENGTH = 6
const ARROW_FLOOR = 14
const ARROW_ANGLE = Math.PI / 7
const PAPER_COLOR = '#ffffff'

type Point = ReturnType<typeof listPoints>[number]

/** The same uneven edge each time that the stroke is drawn. */
const getWobble = (index: number, pass: number) => Math.sin((index + 1) * 12.9898 + pass * 78.233)

const getMiddle = (from: Place, to: Place) => ({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 })

/** How wide a stroke is at one of its points. The pressure counts for a pen, and the direction for a fountain pen. */
const getWidthAt = ({ tool, size }: DrawingStroke, point: Point, next: Place) => {
    const pressed = PRESSURE_FLOOR + PRESSURE_SCALE * point.pressure
    if (tool === 'fountain')
        return size * pressed * (NIB_FLOOR + NIB_SCALE * Math.abs(Math.sin(Math.atan2(next.y - point.y, next.x - point.x) - NIB_ANGLE)))
    if (tool === 'pen' || tool === 'pencil') return size * pressed
    return getStrokeWidth(tool, size)
}

const drawPath = (context: CanvasRenderingContext2D, stroke: DrawingStroke, points: readonly Point[]) => {
    const [first] = points
    if (first === undefined) return
    if (points.length === 1) {
        context.beginPath()
        context.arc(first.x, first.y, getWidthAt(stroke, first, first) / 2, 0, Math.PI * 2)
        context.fill()
        return
    }
    /** What shines through must be one line, because its parts would show where they meet. */
    const isOneLine = context.globalAlpha < 1
    context.beginPath()
    context.moveTo(first.x, first.y)
    points.slice(1).forEach((point, index) => {
        const last = points[index] ?? first
        const next = getMiddle(last, point)
        context.lineWidth = getWidthAt(stroke, last, point)
        context.quadraticCurveTo(last.x, last.y, next.x, next.y)
        if (isOneLine) return
        context.stroke()
        context.beginPath()
        context.moveTo(next.x, next.y)
    })
    const end = points.at(-1) ?? first
    context.lineTo(end.x, end.y)
    context.stroke()
}

const drawStroke = (context: CanvasRenderingContext2D, stroke: DrawingStroke) => {
    const points = listPoints(stroke)
    if (stroke.tool !== 'crayon') {
        context.globalAlpha = { marker: MARKER_ALPHA, pencil: PENCIL_ALPHA }[stroke.tool as string] ?? 1
        drawPath(context, stroke, points)
        return
    }
    context.globalAlpha = CRAYON_ALPHA
    CRAYON_PASSES.forEach((pass) => {
        const reach = stroke.size * 0.4
        drawPath(
            context,
            stroke,
            points.map((point, index) => ({
                ...point,
                x: point.x + getWobble(index, pass) * reach,
                y: point.y + getWobble(index, pass + 1) * reach,
            })),
        )
    })
}

const drawShape = (context: CanvasRenderingContext2D, { shape, size, x, y, width, height }: DrawingShapeItem) => {
    context.lineWidth = size
    context.beginPath()
    if (shape === 'rectangle') context.rect(x, y, width, height)
    else if (shape === 'ellipse') context.ellipse(x + width / 2, y + height / 2, Math.abs(width / 2), Math.abs(height / 2), 0, 0, Math.PI * 2)
    else {
        const end = { x: x + width, y: y + height }
        context.moveTo(x, y)
        context.lineTo(end.x, end.y)
        if (shape === 'arrow') {
            const angle = Math.atan2(height, width)
            const length = Math.min(Math.hypot(width, height), ARROW_FLOOR + size * ARROW_LENGTH)
            ;[-ARROW_ANGLE, ARROW_ANGLE].forEach((turn) => {
                context.moveTo(end.x, end.y)
                context.lineTo(end.x - length * Math.cos(angle + turn), end.y - length * Math.sin(angle + turn))
            })
        }
    }
    context.stroke()
}

const drawText = (context: CanvasRenderingContext2D, { text, size, x, y }: DrawingText) => {
    context.font = `${size}px ${DRAWING_FONT}`
    context.textBaseline = 'middle'
    text.split('\n').forEach((line, index) => context.fillText(line, x, y + (index + 0.5) * size * TEXT_LINE_HEIGHT))
}

const drawItem = (context: CanvasRenderingContext2D, item: DrawingItem, pictures: OpenedPictures) => {
    context.save()
    if (item.type === 'picture') {
        const picture = pictures.get(item.data)
        if (picture !== undefined) context.drawImage(picture, item.x, item.y, item.width, item.height)
        context.restore()
        return
    }
    context.strokeStyle = DRAWING_COLORS[item.color]
    context.fillStyle = DRAWING_COLORS[item.color]
    context.lineCap = 'round'
    context.lineJoin = 'round'
    if (item.type === 'stroke') drawStroke(context, item)
    else if (item.type === 'shape') drawShape(context, item)
    else drawText(context, item)
    context.restore()
}

/** Draws everything onto the paper, which is white, a picture, or nothing at all. The paper is as wide as the canvas. */
export const drawPaper = (
    canvas: HTMLCanvasElement,
    items: Drawing['items'],
    pictures: OpenedPictures,
    background: CanvasImageSource | 'white' | 'none' = 'white',
) => {
    const context = canvas.getContext('2d')
    if (context === null) return
    const scale = canvas.width / PAPER_WIDTH
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, canvas.width, canvas.height)
    if (background === 'white') {
        context.fillStyle = PAPER_COLOR
        context.fillRect(0, 0, canvas.width, canvas.height)
    } else if (background !== 'none') context.drawImage(background, 0, 0, canvas.width, canvas.height)
    context.setTransform(scale, 0, 0, scale, 0, 0)
    items.forEach((item) => drawItem(context, item, pictures))
}
