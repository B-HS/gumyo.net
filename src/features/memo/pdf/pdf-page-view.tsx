'use client'

import { type FC, useEffect, useEffectEvent, useRef, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { drawPaper } from '@features/memo/drawing/draw-paper'
import { openPlacedPictures } from '@features/memo/drawing/open-picture'
import { drawPage, type OpenedPdf } from '@entities/memo/file/open-pdf'
import { getShownSize, type PageMarks } from '@features/memo/pdf/pdf-pages'
import { useHasBeenSeen } from '@shared/hooks/use-has-been-seen'

type PdfPageViewProps = {
    label: string
    pdf: OpenedPdf
    /** The place of the page in the file, or `null` for an empty one. */
    source: number | null
    /** The size without a turn, in points. */
    width: number
    height: number
    /** How the page stands, and how it stands in the file itself. */
    turn?: number
    ownTurn?: number
    marks?: PageMarks | null
    className?: string
}

const FULL_TURN = 360
const MAX_RATIO = 2

/** One page of a PDF. It is drawn once it comes onto the screen. */
export const PdfPageView: FC<PdfPageViewProps> = ({ label, pdf, source, width, height, turn = 0, ownTurn = turn, marks = null, className }) => {
    const pageRef = useRef<HTMLCanvasElement>(null)
    const marksRef = useRef<HTMLCanvasElement>(null)
    const [hasFailed, setHasFailed] = useState(false)

    const { ref, hasBeenSeen } = useHasBeenSeen()

    const size = getShownSize({ width, height }, turn)
    const added = (turn - ownTurn + FULL_TURN) % FULL_TURN

    const getPixels = (canvas: HTMLCanvasElement) => Math.max(1, Math.round(canvas.clientWidth * Math.min(MAX_RATIO, window.devicePixelRatio || 1)))
    const handleFailure = useEffectEvent(() => setHasFailed(true))

    useEffect(() => {
        const canvas = pageRef.current
        if (!hasBeenSeen || canvas === null || source === null) return
        const work: { isStopped: boolean; stop: () => void } = { isStopped: false, stop: () => undefined }
        const draw = async () => {
            const page = await pdf.document.getPage(source + 1)
            if (work.isStopped) return
            const task = drawPage(page, canvas, getPixels(canvas), added)
            work.stop = () => task.cancel()
            await task.promise
        }
        draw().catch(() => {
            if (!work.isStopped) handleFailure()
        })
        return () => {
            work.isStopped = true
            work.stop()
        }
    }, [hasBeenSeen, pdf, source, added])

    useEffect(() => {
        const canvas = marksRef.current
        if (!hasBeenSeen || canvas === null || marks === null) return
        const work = { isStopped: false }
        void openPlacedPictures(marks.drawing.items).then((pictures) => {
            if (work.isStopped) return
            canvas.width = getPixels(canvas)
            canvas.height = Math.round((canvas.width * marks.drawing.height) / marks.drawing.width)
            drawPaper(canvas, marks.drawing.items, pictures, 'none')
        })
        return () => {
            work.isStopped = true
        }
    }, [hasBeenSeen, marks])

    const marksTurn = marks === null ? 0 : (turn - marks.turn + FULL_TURN) % FULL_TURN
    const isMarksSideways = marksTurn % (FULL_TURN / 2) !== 0

    return (
        <div
            ref={ref}
            role='img'
            aria-label={label}
            data-failed={hasFailed || undefined}
            style={{ aspectRatio: `${size.width} / ${size.height}` }}
            className={cn('@container-size relative w-full overflow-hidden border border-border bg-white', className)}>
            {source === null ? null : <canvas ref={pageRef} className='absolute inset-0 size-full' />}
            {marks === null ? null : (
                <canvas
                    ref={marksRef}
                    style={{
                        width: isMarksSideways ? '100cqh' : '100cqw',
                        height: isMarksSideways ? '100cqw' : '100cqh',
                        transform: `translate(-50%, -50%) rotate(${marksTurn}deg)`,
                    }}
                    className='absolute start-1/2 top-1/2 max-w-none'
                />
            )}
        </div>
    )
}
