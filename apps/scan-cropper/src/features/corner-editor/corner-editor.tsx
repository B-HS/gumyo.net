'use client'

import { useEffect, useRef, useState, type FC, type KeyboardEvent, type PointerEvent } from 'react'
import { useI18n } from '@shared/i18n/use-i18n'
import type { Point } from '@shared/lib/geometry'
import { clamp } from '@shared/lib/math'
import { cn } from '@shared/lib/utils'

type CornerEditorProps = {
    image: HTMLCanvasElement
    imageWidth: number
    imageHeight: number
    points: readonly Point[]
    onChange: (points: Point[]) => void
}

const HANDLE_SIZE = 14
const ACTIVE_HANDLE_SIZE = 16
const HANDLE_HIT_RADIUS = 24
const HANDLE_ACCENT = '#e4572e'
const DIM_COLOR = 'rgba(12, 10, 8, 0.58)'
const LINE_WIDTH = 1.5
const LINE_HALO_WIDTH = 3
const LOUPE_MIN_SIZE = 88
const LOUPE_MAX_SIZE = 144
const LOUPE_WIDTH_RATIO = 0.34
const LOUPE_OFFSET = 18
const LOUPE_ZOOM = 3
const LOUPE_BACKGROUND = '#0b0a08'
const MAX_DEVICE_PIXEL_RATIO = 2
const MAX_EDITOR_HEIGHT = 680
const MAX_EDITOR_VIEWPORT_RATIO = 0.62
const NUDGE_STEP = 1
const FAST_NUDGE_STEP = 10

const KEY_DELTAS: Record<string, { x: number; y: number }> = {
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
}

export const CornerEditor: FC<CornerEditorProps> = ({ image, imageWidth, imageHeight, points, onChange }) => {
    const { t } = useI18n()
    const wrapperRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const backgroundRef = useRef<HTMLCanvasElement>(null)
    const dragIndexRef = useRef<number | null>(null)
    const pendingPointsRef = useRef<Point[] | null>(null)
    const frameRef = useRef<number | null>(null)
    const [displaySize, setDisplaySize] = useState({ width: 0, height: 0 })
    const [activeIndex, setActiveIndex] = useState<number | null>(null)
    const [isDragging, setIsDragging] = useState(false)

    const schedulePoints = (nextPoints: Point[]) => {
        pendingPointsRef.current = nextPoints

        if (frameRef.current !== null) {
            return
        }

        frameRef.current = window.requestAnimationFrame(() => {
            frameRef.current = null
            const pending = pendingPointsRef.current
            pendingPointsRef.current = null

            if (pending) {
                onChange(pending)
            }
        })
    }

    const flushPoints = () => {
        if (frameRef.current !== null) {
            window.cancelAnimationFrame(frameRef.current)
            frameRef.current = null
        }

        const pending = pendingPointsRef.current
        pendingPointsRef.current = null

        if (pending) {
            onChange(pending)
        }
    }

    const findHandle = (clientX: number, clientY: number) => {
        const canvas = canvasRef.current
        if (!canvas) {
            return null
        }

        const rect = canvas.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) {
            return null
        }

        let closestIndex: number | null = null
        let closestDistance = HANDLE_HIT_RADIUS

        points.forEach((point, index) => {
            const screenX = (point.x / imageWidth) * rect.width
            const screenY = (point.y / imageHeight) * rect.height
            const distance = Math.hypot(clientX - rect.left - screenX, clientY - rect.top - screenY)

            if (distance <= closestDistance) {
                closestIndex = index
                closestDistance = distance
            }
        })

        return closestIndex
    }

    const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current
        if (!canvas) {
            return
        }

        const index = findHandle(event.clientX, event.clientY)
        if (index === null) {
            return
        }

        event.preventDefault()
        dragIndexRef.current = index
        setActiveIndex(index)
        setIsDragging(true)
        canvas.focus({ preventScroll: true })
        canvas.setPointerCapture(event.pointerId)
    }

    const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current
        if (!canvas) {
            return
        }

        const dragIndex = dragIndexRef.current

        if (dragIndex === null) {
            canvas.style.cursor = findHandle(event.clientX, event.clientY) === null ? 'crosshair' : 'grab'
            return
        }

        const rect = canvas.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) {
            return
        }

        event.preventDefault()
        const nextPoint = {
            x: clamp(((event.clientX - rect.left) / rect.width) * imageWidth, 0, Math.max(0, imageWidth - 1)),
            y: clamp(((event.clientY - rect.top) / rect.height) * imageHeight, 0, Math.max(0, imageHeight - 1)),
        }
        const nextPoints = points.map((point, index) => (index === dragIndex ? nextPoint : point))
        canvas.style.cursor = 'grabbing'
        schedulePoints(nextPoints)
    }

    const handlePointerEnd = (event: PointerEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current
        dragIndexRef.current = null
        flushPoints()
        setIsDragging(false)

        if (canvas) {
            if (canvas.hasPointerCapture(event.pointerId)) {
                canvas.releasePointerCapture(event.pointerId)
            }
            canvas.style.cursor = 'crosshair'
        }
    }

    const handlePointerLeave = () => {
        if (dragIndexRef.current !== null) {
            return
        }

        const canvas = canvasRef.current
        if (canvas) {
            canvas.style.cursor = 'crosshair'
        }
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
        if (activeIndex === null) {
            return
        }

        const direction = KEY_DELTAS[event.key]
        if (!direction) {
            return
        }

        const point = points[activeIndex]
        if (!point) {
            return
        }

        event.preventDefault()
        const step = event.shiftKey ? FAST_NUDGE_STEP : NUDGE_STEP
        const nextPoint = {
            x: clamp(point.x + direction.x * step, 0, Math.max(0, imageWidth - 1)),
            y: clamp(point.y + direction.y * step, 0, Math.max(0, imageHeight - 1)),
        }

        onChange(points.map((current, index) => (index === activeIndex ? nextPoint : current)))
    }

    useEffect(
        () => () => {
            if (frameRef.current !== null) {
                window.cancelAnimationFrame(frameRef.current)
                frameRef.current = null
            }
        },
        [],
    )

    useEffect(() => {
        const wrapper = wrapperRef.current
        if (!wrapper) {
            return
        }

        const updateSize = () => {
            const availableWidth = wrapper.clientWidth
            if (availableWidth === 0) {
                return
            }

            const maxHeight = Math.min(window.innerHeight * MAX_EDITOR_VIEWPORT_RATIO, MAX_EDITOR_HEIGHT)
            const scale = Math.min(availableWidth / imageWidth, maxHeight / imageHeight)
            const width = Math.max(1, Math.floor(imageWidth * scale))
            const height = Math.max(1, Math.floor(imageHeight * scale))
            setDisplaySize((previous) => (previous.width === width && previous.height === height ? previous : { width, height }))
        }

        const observer = new ResizeObserver(updateSize)
        observer.observe(wrapper)
        window.addEventListener('resize', updateSize)
        updateSize()

        return () => {
            observer.disconnect()
            window.removeEventListener('resize', updateSize)
        }
    }, [imageWidth, imageHeight])

    useEffect(() => {
        const canvas = backgroundRef.current
        if (!canvas || displaySize.width === 0 || displaySize.height === 0) {
            return
        }

        const ratio = Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO)
        const pixelWidth = Math.round(displaySize.width * ratio)
        const pixelHeight = Math.round(displaySize.height * ratio)

        if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
            canvas.width = pixelWidth
            canvas.height = pixelHeight
        }

        canvas.style.width = `${displaySize.width}px`
        canvas.style.height = `${displaySize.height}px`

        const context = canvas.getContext('2d')
        if (!context) {
            return
        }

        context.imageSmoothingEnabled = true
        context.imageSmoothingQuality = 'high'
        context.clearRect(0, 0, pixelWidth, pixelHeight)
        context.drawImage(image, 0, 0, pixelWidth, pixelHeight)
    }, [displaySize, image])

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas || displaySize.width === 0 || displaySize.height === 0) {
            return
        }

        const ratio = Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO)
        const pixelWidth = Math.round(displaySize.width * ratio)
        const pixelHeight = Math.round(displaySize.height * ratio)

        if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
            canvas.width = pixelWidth
            canvas.height = pixelHeight
        }

        canvas.style.width = `${displaySize.width}px`
        canvas.style.height = `${displaySize.height}px`

        const context = canvas.getContext('2d')
        if (!context) {
            return
        }

        context.setTransform(ratio, 0, 0, ratio, 0, 0)
        context.clearRect(0, 0, displaySize.width, displaySize.height)
        context.imageSmoothingEnabled = true
        context.imageSmoothingQuality = 'high'

        const scaleX = displaySize.width / imageWidth
        const scaleY = displaySize.height / imageHeight
        const screenPoints = points.map((point) => ({ x: point.x * scaleX, y: point.y * scaleY }))

        if (screenPoints.length === 4) {
            context.beginPath()
            context.rect(0, 0, displaySize.width, displaySize.height)
            screenPoints.forEach((point, index) => {
                if (index === 0) {
                    context.moveTo(point.x, point.y)
                } else {
                    context.lineTo(point.x, point.y)
                }
            })
            context.closePath()
            context.fillStyle = DIM_COLOR
            context.fill('evenodd')

            context.beginPath()
            screenPoints.forEach((point, index) => {
                if (index === 0) {
                    context.moveTo(point.x, point.y)
                } else {
                    context.lineTo(point.x, point.y)
                }
            })
            context.closePath()
            context.lineJoin = 'miter'
            context.strokeStyle = 'rgba(255, 255, 255, 0.9)'
            context.lineWidth = LINE_HALO_WIDTH
            context.stroke()
            context.strokeStyle = HANDLE_ACCENT
            context.lineWidth = LINE_WIDTH
            context.stroke()
        }

        screenPoints.forEach((point, index) => {
            const size = index === activeIndex ? ACTIVE_HANDLE_SIZE : HANDLE_SIZE

            context.beginPath()
            context.rect(point.x - size / 2, point.y - size / 2, size, size)
            context.lineWidth = 2.5
            context.strokeStyle = 'rgba(255, 255, 255, 0.9)'
            context.stroke()
            context.lineWidth = 1.5
            context.strokeStyle = HANDLE_ACCENT
            context.stroke()
        })

        if (isDragging && activeIndex !== null) {
            const screenPoint = screenPoints[activeIndex]
            const imagePoint = points[activeIndex]

            if (screenPoint && imagePoint) {
                const loupeSize = clamp(displaySize.width * LOUPE_WIDTH_RATIO, LOUPE_MIN_SIZE, LOUPE_MAX_SIZE)
                const sourceWidth = loupeSize / scaleX / LOUPE_ZOOM
                const sourceHeight = loupeSize / scaleY / LOUPE_ZOOM
                const sourceX = imagePoint.x - sourceWidth / 2
                const sourceY = imagePoint.y - sourceHeight / 2
                let loupeX = screenPoint.x + LOUPE_OFFSET
                let loupeY = screenPoint.y - loupeSize - LOUPE_OFFSET

                if (loupeX + loupeSize > displaySize.width) {
                    loupeX = screenPoint.x - loupeSize - LOUPE_OFFSET
                }

                if (loupeY < 0) {
                    loupeY = screenPoint.y + LOUPE_OFFSET
                }

                loupeX = clamp(loupeX, 0, displaySize.width - loupeSize)
                loupeY = clamp(loupeY, 0, displaySize.height - loupeSize)

                context.save()
                context.fillStyle = LOUPE_BACKGROUND
                context.fillRect(loupeX, loupeY, loupeSize, loupeSize)
                context.beginPath()
                context.rect(loupeX, loupeY, loupeSize, loupeSize)
                context.clip()
                context.imageSmoothingEnabled = false
                context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, loupeX, loupeY, loupeSize, loupeSize)
                context.restore()

                context.strokeStyle = HANDLE_ACCENT
                context.lineWidth = 1
                context.strokeRect(loupeX + 0.5, loupeY + 0.5, loupeSize - 1, loupeSize - 1)

                const centerX = loupeX + loupeSize / 2
                const centerY = loupeY + loupeSize / 2
                context.beginPath()
                context.moveTo(centerX - 7, centerY)
                context.lineTo(centerX - 2, centerY)
                context.moveTo(centerX + 2, centerY)
                context.lineTo(centerX + 7, centerY)
                context.moveTo(centerX, centerY - 7)
                context.lineTo(centerX, centerY - 2)
                context.moveTo(centerX, centerY + 2)
                context.lineTo(centerX, centerY + 7)
                context.strokeStyle = 'rgba(255, 255, 255, 0.9)'
                context.lineWidth = 1
                context.stroke()

                context.fillStyle = HANDLE_ACCENT
                context.fillRect(centerX - 1, centerY - 1, 2, 2)
                context.font = '9px ui-monospace, SFMono-Regular, monospace'
                context.fillStyle = 'rgba(255, 255, 255, 0.85)'
                context.fillText(`×${LOUPE_ZOOM}`, loupeX + 5, loupeY + 11)
            }
        }
    }, [activeIndex, displaySize, image, imageHeight, imageWidth, isDragging, points])

    return (
        <div className='relative flex w-full flex-1 items-center justify-center'>
            <div ref={wrapperRef} className='flex min-h-52 w-full items-center justify-center'>
                {displaySize.width > 0 && (
                    <div className='relative' style={{ width: displaySize.width, height: displaySize.height }}>
                        <canvas ref={backgroundRef} aria-hidden='true' className='absolute inset-0' />
                        <canvas
                            ref={canvasRef}
                            tabIndex={0}
                            role='application'
                            aria-label={t('editor.canvasAria')}
                            className={cn(
                                'relative cursor-crosshair touch-none outline-none select-none',
                                'focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-signal',
                            )}
                            onPointerDown={handlePointerDown}
                            onPointerMove={handlePointerMove}
                            onPointerUp={handlePointerEnd}
                            onPointerCancel={handlePointerEnd}
                            onPointerLeave={handlePointerLeave}
                            onKeyDown={handleKeyDown}
                        />
                    </div>
                )}
            </div>
        </div>
    )
}
