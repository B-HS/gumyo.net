import type { Point } from '@shared/lib/document-scan/geometry'
import { clamp } from '@shared/lib/math'

export type DisplaySize = {
    width: number
    height: number
}

type CornerOverlay = {
    image: HTMLCanvasElement
    imageWidth: number
    imageHeight: number
    points: readonly Point[]
    displaySize: DisplaySize
    activeIndex: number | null
    isDragging: boolean
}

type Loupe = {
    image: HTMLCanvasElement
    imagePoint: Point
    screenPoint: Point
    scale: Point
    displaySize: DisplaySize
}

const MAX_DEVICE_PIXEL_RATIO = 2
const HANDLE_SIZE = 14
const ACTIVE_HANDLE_SIZE = 16
const HANDLE_LINE_WIDTH = 1.5
const HANDLE_HALO_WIDTH = 2.5
const ACCENT_COLOR = '#e4572e'
const HALO_COLOR = 'rgba(255, 255, 255, 0.9)'
const DIM_COLOR = 'rgba(12, 10, 8, 0.58)'
const LINE_WIDTH = 1.5
const LINE_HALO_WIDTH = 3
const LOUPE_MIN_SIZE = 88
const LOUPE_MAX_SIZE = 144
const LOUPE_WIDTH_RATIO = 0.34
const LOUPE_OFFSET = 18
const LOUPE_ZOOM = 3
const LOUPE_BACKGROUND = '#0b0a08'
const LOUPE_LABEL_COLOR = 'rgba(255, 255, 255, 0.85)'
const LOUPE_LABEL_FONT = '9px ui-monospace, SFMono-Regular, monospace'
const LOUPE_LABEL_OFFSET = { x: 5, y: 11 }
const CROSSHAIR_INNER = 2
const CROSSHAIR_OUTER = 7

const prepareContext = (canvas: HTMLCanvasElement, { width, height }: DisplaySize) => {
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO)
    const pixelWidth = Math.round(width * ratio)
    const pixelHeight = Math.round(height * ratio)

    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth
        canvas.height = pixelHeight
    }

    const context = canvas.getContext('2d')

    if (!context) {
        return null
    }

    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    context.clearRect(0, 0, width, height)
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'

    return context
}

const addOutline = (context: CanvasRenderingContext2D, points: readonly Point[]) => {
    points.forEach(({ x, y }, index) => (index === 0 ? context.moveTo(x, y) : context.lineTo(x, y)))
    context.closePath()
}

const drawSelection = (context: CanvasRenderingContext2D, points: readonly Point[], { width, height }: DisplaySize) => {
    context.beginPath()
    context.rect(0, 0, width, height)
    addOutline(context, points)
    context.fillStyle = DIM_COLOR
    context.fill('evenodd')

    context.beginPath()
    addOutline(context, points)
    context.lineJoin = 'miter'
    context.strokeStyle = HALO_COLOR
    context.lineWidth = LINE_HALO_WIDTH
    context.stroke()
    context.strokeStyle = ACCENT_COLOR
    context.lineWidth = LINE_WIDTH
    context.stroke()
}

const drawHandle = (context: CanvasRenderingContext2D, { x, y }: Point, isActive: boolean) => {
    const size = isActive ? ACTIVE_HANDLE_SIZE : HANDLE_SIZE

    context.beginPath()
    context.rect(x - size / 2, y - size / 2, size, size)
    context.lineWidth = HANDLE_HALO_WIDTH
    context.strokeStyle = HALO_COLOR
    context.stroke()
    context.lineWidth = HANDLE_LINE_WIDTH
    context.strokeStyle = ACCENT_COLOR
    context.stroke()
}

const placeLoupe = (screenPoint: Point, size: number, { width, height }: DisplaySize): Point => {
    const right = screenPoint.x + LOUPE_OFFSET
    const above = screenPoint.y - size - LOUPE_OFFSET
    const x = right + size > width ? screenPoint.x - size - LOUPE_OFFSET : right
    const y = above < 0 ? screenPoint.y + LOUPE_OFFSET : above

    return { x: clamp(x, 0, width - size), y: clamp(y, 0, height - size) }
}

const drawLoupe = (context: CanvasRenderingContext2D, { image, imagePoint, screenPoint, scale, displaySize }: Loupe) => {
    const size = clamp(displaySize.width * LOUPE_WIDTH_RATIO, LOUPE_MIN_SIZE, LOUPE_MAX_SIZE)
    const sourceWidth = size / scale.x / LOUPE_ZOOM
    const sourceHeight = size / scale.y / LOUPE_ZOOM
    const { x, y } = placeLoupe(screenPoint, size, displaySize)
    const centerX = x + size / 2
    const centerY = y + size / 2

    context.save()
    context.fillStyle = LOUPE_BACKGROUND
    context.fillRect(x, y, size, size)
    context.beginPath()
    context.rect(x, y, size, size)
    context.clip()
    context.imageSmoothingEnabled = false
    context.drawImage(image, imagePoint.x - sourceWidth / 2, imagePoint.y - sourceHeight / 2, sourceWidth, sourceHeight, x, y, size, size)
    context.restore()

    context.strokeStyle = ACCENT_COLOR
    context.lineWidth = 1
    context.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1)

    context.beginPath()
    context.moveTo(centerX - CROSSHAIR_OUTER, centerY)
    context.lineTo(centerX - CROSSHAIR_INNER, centerY)
    context.moveTo(centerX + CROSSHAIR_INNER, centerY)
    context.lineTo(centerX + CROSSHAIR_OUTER, centerY)
    context.moveTo(centerX, centerY - CROSSHAIR_OUTER)
    context.lineTo(centerX, centerY - CROSSHAIR_INNER)
    context.moveTo(centerX, centerY + CROSSHAIR_INNER)
    context.lineTo(centerX, centerY + CROSSHAIR_OUTER)
    context.strokeStyle = HALO_COLOR
    context.stroke()

    context.fillStyle = ACCENT_COLOR
    context.fillRect(centerX - 1, centerY - 1, 2, 2)
    context.font = LOUPE_LABEL_FONT
    context.fillStyle = LOUPE_LABEL_COLOR
    context.fillText(`×${LOUPE_ZOOM}`, x + LOUPE_LABEL_OFFSET.x, y + LOUPE_LABEL_OFFSET.y)
}

export const drawPhoto = (canvas: HTMLCanvasElement, image: HTMLCanvasElement, displaySize: DisplaySize) =>
    prepareContext(canvas, displaySize)?.drawImage(image, 0, 0, displaySize.width, displaySize.height)

export const drawCornerOverlay = (
    canvas: HTMLCanvasElement,
    { image, imageWidth, imageHeight, points, displaySize, activeIndex, isDragging }: CornerOverlay,
) => {
    const context = prepareContext(canvas, displaySize)

    if (!context) {
        return
    }

    const scale = { x: displaySize.width / imageWidth, y: displaySize.height / imageHeight }
    const screenPoints = points.map(({ x, y }) => ({ x: x * scale.x, y: y * scale.y }))

    drawSelection(context, screenPoints, displaySize)
    screenPoints.forEach((point, index) => drawHandle(context, point, index === activeIndex))

    if (!isDragging || activeIndex === null) {
        return
    }

    drawLoupe(context, { image, imagePoint: points[activeIndex], screenPoint: screenPoints[activeIndex], scale, displaySize })
}
