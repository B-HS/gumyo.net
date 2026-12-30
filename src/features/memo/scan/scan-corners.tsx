'use client'

import { useTranslations } from 'next-intl'
import { type FC, type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'
import type { ScanPage } from '@features/memo/scan/scan-page'
import type { Quad } from '@shared/lib/document-scan/geometry'
import { clamp } from '@shared/lib/math'

type ScanCornersProps = { page: ScanPage; onChange: (corners: Quad) => void }

const PERCENT = 100
const KEY_STEP = 0.005
const FRAME_SELECTOR = '[data-slot=scan-corners]'
const CORNERS = ['nw', 'ne', 'se', 'sw'] as const
const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
    ArrowLeft: [-KEY_STEP, 0],
    ArrowRight: [KEY_STEP, 0],
    ArrowUp: [0, -KEY_STEP],
    ArrowDown: [0, KEY_STEP],
}

/** The photo of a page with its four corners, which can be put right by hand. */
export const ScanCorners: FC<ScanCornersProps> = ({ page: { photo, corners }, onChange }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const [draft, setDraft] = useState<Quad | null>(null)

    const t = useTranslations('memo')

    const shown = draft ?? corners

    const move = (from: Quad, index: number, x: number, y: number): Quad => {
        const [topLeft, topRight, bottomRight, bottomLeft] = from.map((corner, place) =>
            place === index ? { x: clamp(x, 0, 1), y: clamp(y, 0, 1) } : corner,
        )
        return topLeft && topRight && bottomRight && bottomLeft ? [topLeft, topRight, bottomRight, bottomLeft] : from
    }

    const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
        if (event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        setDraft(corners)
    }

    const handlePointerMove = (event: PointerEvent<HTMLButtonElement>, index: number) => {
        const rect = event.currentTarget.closest(FRAME_SELECTOR)?.getBoundingClientRect()
        if (draft === null || rect === undefined) return
        setDraft(move(draft, index, (event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height))
    }

    const handlePointerEnd = () => {
        if (draft !== null) onChange(draft)
        setDraft(null)
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
        const step = ARROWS[event.key]
        const corner = corners[index]
        if (step === undefined || corner === undefined) return
        event.preventDefault()
        onChange(move(corners, index, corner.x + step[0], corner.y + step[1]))
    }

    useEffect(() => {
        const canvas = canvasRef.current
        if (canvas === null) return
        canvas.width = photo.width
        canvas.height = photo.height
        canvas.getContext('2d')?.drawImage(photo, 0, 0)
    }, [photo])

    return (
        <div data-slot='scan-corners' className='relative touch-none select-none'>
            <canvas ref={canvasRef} role='img' aria-label={t('scanPhoto')} className='block w-full' />
            <svg aria-hidden='true' viewBox={`0 0 ${PERCENT} ${PERCENT}`} preserveAspectRatio='none' className='absolute inset-0 size-full'>
                <polygon
                    points={shown.map(({ x, y }) => `${x * PERCENT},${y * PERCENT}`).join(' ')}
                    vectorEffect='non-scaling-stroke'
                    className='fill-signal/15 stroke-signal stroke-2'
                />
            </svg>
            {CORNERS.map((name, index) => (
                <button
                    key={name}
                    type='button'
                    aria-label={t(`pictureHandles.${name}`)}
                    style={{ left: `${(shown[index]?.x ?? 0) * PERCENT}%`, top: `${(shown[index]?.y ?? 0) * PERCENT}%` }}
                    onPointerDown={handlePointerDown}
                    onPointerMove={(event) => handlePointerMove(event, index)}
                    onPointerUp={handlePointerEnd}
                    onPointerCancel={() => setDraft(null)}
                    onKeyDown={(event) => handleKeyDown(event, index)}
                    className='absolute grid size-10 -translate-1/2 cursor-move place-items-center after:size-4 after:border-2 after:border-signal after:bg-background focus-visible:outline-none focus-visible:after:bg-signal'
                />
            ))}
        </div>
    )
}
