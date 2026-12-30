'use client'

import { type FC, useEffect, useRef } from 'react'
import { OPTION_COLOR_CLASS } from '@features/memo/database/option-color.constant'
import { createPieces, isFalling, movePiece } from '@features/memo/form/confetti-pieces'

const COLORS = Object.values(OPTION_COLOR_CLASS)
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const LONGEST_FRAME = 1 / 30

/** Throws paper into the air once. Whoever asks for less motion sees none, and no screen reader hears of it. */
export const Confetti: FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const swatchRef = useRef<HTMLSpanElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        const context = canvas?.getContext('2d') ?? null
        if (canvas === null || context === null || window.matchMedia(REDUCED_MOTION_QUERY).matches) return

        const width = window.innerWidth
        const height = window.innerHeight
        const scale = window.devicePixelRatio
        canvas.width = width * scale
        canvas.height = height * scale
        context.scale(scale, scale)
        const colors = [...(swatchRef.current?.children ?? [])].map((swatch) => getComputedStyle(swatch).backgroundColor)

        const state = { pieces: createPieces({ width, height }, colors.length, Math.random), at: performance.now(), frame: 0 }
        const draw = (now: number) => {
            const seconds = Math.min((now - state.at) / 1000, LONGEST_FRAME)
            state.at = now
            state.pieces = state.pieces.map((piece) => movePiece(piece, seconds)).filter((piece) => isFalling(piece, height))
            context.clearRect(0, 0, width, height)
            for (const { x, y, angle, turn, size, color } of state.pieces) {
                context.save()
                context.translate(x, y)
                context.rotate(angle)
                context.scale(1, Math.cos(turn))
                context.fillStyle = colors[color] ?? ''
                context.fillRect(-size / 2, -size / 4, size, size / 2)
                context.restore()
            }
            if (state.pieces.length > 0) state.frame = requestAnimationFrame(draw)
        }
        state.frame = requestAnimationFrame(draw)
        return () => cancelAnimationFrame(state.frame)
    }, [])

    return (
        <>
            <canvas ref={canvasRef} aria-hidden='true' data-slot='confetti' className='pointer-events-none fixed inset-0 z-50 size-full' />
            <span ref={swatchRef} hidden>
                {COLORS.map((color) => (
                    <span key={color} className={color} />
                ))}
            </span>
        </>
    )
}
