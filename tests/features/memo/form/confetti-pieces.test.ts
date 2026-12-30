import { expect, test } from 'bun:test'
import { type ConfettiPiece, createPieces, isFalling, movePiece } from '@features/memo/form/confetti-pieces'

const SCREEN = { width: 1200, height: 800 }
const FRAME = 1 / 60

const fall = (pieces: readonly ConfettiPiece[], seconds: number) =>
    Array.from({ length: Math.round(seconds / FRAME) }).reduce<readonly ConfettiPiece[]>(
        (current) => current.map((piece) => movePiece(piece, FRAME)).filter((piece) => isFalling(piece, SCREEN.height)),
        pieces,
    )

test('양쪽 아래에서 안쪽 위로 날아오르고, 몇 초 뒤에는 하나도 남지 않는다', () => {
    const pieces = createPieces(SCREEN, 9, () => 0.5)
    expect(pieces.every(({ x, speedX, speedY }) => speedY < 0 && (x === 0 ? speedX > 0 : speedX < 0))).toBe(true)
    expect(new Set(pieces.map(({ color }) => color)).size).toBe(9)
    expect(fall(pieces, 0.5)).toHaveLength(pieces.length)
    expect(
        fall(
            createPieces(SCREEN, 9, () => 1),
            8,
        ),
    ).toEqual([])
})
