export type ConfettiPiece = {
    x: number
    y: number
    speedX: number
    speedY: number
    angle: number
    turn: number
    spin: number
    size: number
    /** Stands for the place in the list of colors. */
    color: number
}

const COUNT = 120
const GRAVITY = 900
/** The air holds paper back, so that it floats down. */
const DRAG = 1.6
const SPREAD = Math.PI / 3
const SLOWEST = 0.9
const SIZE = 8

/** Paper that starts from both lower corners and flies to the middle. `random` gives a number from 0 to 1. */
export const createPieces = ({ width, height }: { width: number; height: number }, colorCount: number, random: () => number) =>
    Array.from({ length: COUNT }, (_, index): ConfettiPiece => {
        const isLeft = index % 2 === 0
        const direction = Math.PI / 3 + (random() - 0.5) * SPREAD
        const speed = height * (SLOWEST + random() * 1.1)
        return {
            x: isLeft ? 0 : width,
            y: height * 0.8,
            speedX: Math.cos(direction) * speed * (isLeft ? 1 : -1),
            speedY: -Math.sin(direction) * speed,
            angle: random() * Math.PI,
            turn: random() * Math.PI,
            spin: 4 + random() * 8,
            size: SIZE + random() * SIZE,
            color: colorCount === 0 ? 0 : index % colorCount,
        }
    })

export const movePiece = (piece: ConfettiPiece, seconds: number): ConfettiPiece => {
    const rest = Math.exp(-DRAG * seconds)
    return {
        ...piece,
        x: piece.x + piece.speedX * seconds,
        y: piece.y + piece.speedY * seconds,
        speedX: piece.speedX * rest,
        speedY: piece.speedY * rest + GRAVITY * seconds,
        angle: piece.angle + (piece.spin * seconds) / 2,
        turn: piece.turn + piece.spin * seconds,
    }
}

export const isFalling = ({ y, size }: ConfettiPiece, height: number) => y < height + size
