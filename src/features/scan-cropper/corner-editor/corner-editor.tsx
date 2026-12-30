'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState, type FC } from 'react'
import { drawCornerOverlay, drawPhoto, type DisplaySize } from '@features/scan-cropper/corner-editor/draw-corner-overlay'
import { useCornerDrag } from '@features/scan-cropper/corner-editor/use-corner-drag'
import type { Point } from '@shared/lib/document-scan/geometry'

type CornerEditorProps = {
    image: HTMLCanvasElement
    imageWidth: number
    imageHeight: number
    points: readonly Point[]
    onChange: (points: Point[]) => void
}

const MAX_EDITOR_HEIGHT = 680
const MAX_EDITOR_VIEWPORT_RATIO = 0.62

export const CornerEditor: FC<CornerEditorProps> = ({ image, imageWidth, imageHeight, points, onChange }) => {
    const wrapperRef = useRef<HTMLDivElement>(null)
    const photoRef = useRef<HTMLCanvasElement>(null)
    const overlayRef = useRef<HTMLCanvasElement>(null)
    const [displaySize, setDisplaySize] = useState<DisplaySize | null>(null)

    const t = useTranslations()
    const { activeIndex, isDragging, canvasHandlers } = useCornerDrag({ imageWidth, imageHeight, points, onChange })
    const activePoint = activeIndex === null || isDragging ? null : points[activeIndex]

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
            setDisplaySize((previous) => (previous?.width === width && previous.height === height ? previous : { width, height }))
        }

        const observer = new ResizeObserver(updateSize)
        observer.observe(wrapper)
        window.addEventListener('resize', updateSize)

        return () => {
            observer.disconnect()
            window.removeEventListener('resize', updateSize)
        }
    }, [imageWidth, imageHeight])

    useEffect(() => {
        if (photoRef.current && displaySize) {
            drawPhoto(photoRef.current, image, displaySize)
        }
    }, [displaySize, image])

    useEffect(() => {
        if (overlayRef.current && displaySize) {
            drawCornerOverlay(overlayRef.current, { image, imageWidth, imageHeight, points, displaySize, activeIndex, isDragging })
        }
    }, [activeIndex, displaySize, image, imageHeight, imageWidth, isDragging, points])

    return (
        <div className='relative flex w-full flex-1 items-center justify-center'>
            <div ref={wrapperRef} className='flex min-h-52 w-full items-center justify-center'>
                {displaySize ? (
                    <div className='relative ring-1 ring-border' style={displaySize}>
                        <canvas ref={photoRef} aria-hidden='true' className='absolute inset-0 size-full' />
                        <canvas
                            ref={overlayRef}
                            tabIndex={0}
                            role='application'
                            aria-label={t('editor.canvasAria')}
                            className='relative block size-full cursor-crosshair touch-none select-none'
                            {...canvasHandlers}
                        />
                    </div>
                ) : null}
            </div>
            <span role='status' className='sr-only'>
                {activePoint && activeIndex !== null
                    ? t('editor.corner', {
                          count: points.length,
                          index: activeIndex + 1,
                          x: Math.round(activePoint.x),
                          y: Math.round(activePoint.y),
                      })
                    : null}
            </span>
        </div>
    )
}
