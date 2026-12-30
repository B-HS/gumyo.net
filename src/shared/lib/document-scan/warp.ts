import type { Quad, QuadSize } from '@shared/lib/document-scan/geometry'
import { solveHomography } from '@shared/lib/document-scan/geometry'
import type { RgbaImage } from '@shared/lib/document-scan/rgba-image.type'

const MIN_DENOMINATOR = 1e-9
const CHANNEL_COUNT = 4

export const warpPerspective = (image: RgbaImage, quad: Quad, size: QuadSize): RgbaImage => {
    const destinationQuad: Quad = [
        { x: 0, y: 0 },
        { x: size.width - 1, y: 0 },
        { x: size.width - 1, y: size.height - 1 },
        { x: 0, y: size.height - 1 },
    ]

    const matrix = solveHomography(destinationQuad, quad)
    const [m0, m1, m2, m3, m4, m5, m6, m7, m8] = matrix
    const source = image.data
    const output = new Uint8ClampedArray(size.width * size.height * CHANNEL_COUNT)
    const maxSourceX = image.width - 1
    const maxSourceY = image.height - 1
    let outputIndex = 0

    for (let y = 0; y < size.height; y += 1) {
        let xNumerator = m1 * y + m2
        let yNumerator = m4 * y + m5
        let denominator = m7 * y + m8

        for (let x = 0; x < size.width; x += 1) {
            const divisor = Math.abs(denominator) < MIN_DENOMINATOR ? MIN_DENOMINATOR : denominator
            const sourceX = xNumerator / divisor
            const sourceY = yNumerator / divisor
            const floorX = Math.floor(sourceX)
            const floorY = Math.floor(sourceY)
            const fractionX = sourceX - floorX
            const fractionY = sourceY - floorY

            const leftX = floorX < 0 ? 0 : floorX > maxSourceX ? maxSourceX : floorX
            const rightX = floorX + 1 < 0 ? 0 : floorX + 1 > maxSourceX ? maxSourceX : floorX + 1
            const topY = floorY < 0 ? 0 : floorY > maxSourceY ? maxSourceY : floorY
            const bottomY = floorY + 1 < 0 ? 0 : floorY + 1 > maxSourceY ? maxSourceY : floorY + 1

            const topLeftIndex = (topY * image.width + leftX) * CHANNEL_COUNT
            const topRightIndex = (topY * image.width + rightX) * CHANNEL_COUNT
            const bottomLeftIndex = (bottomY * image.width + leftX) * CHANNEL_COUNT
            const bottomRightIndex = (bottomY * image.width + rightX) * CHANNEL_COUNT

            for (let channel = 0; channel < CHANNEL_COUNT; channel += 1) {
                const top = source[topLeftIndex + channel] * (1 - fractionX) + source[topRightIndex + channel] * fractionX
                const bottom = source[bottomLeftIndex + channel] * (1 - fractionX) + source[bottomRightIndex + channel] * fractionX
                output[outputIndex + channel] = top * (1 - fractionY) + bottom * fractionY
            }

            outputIndex += CHANNEL_COUNT
            xNumerator += m0
            yNumerator += m3
            denominator += m6
        }
    }

    return {
        width: size.width,
        height: size.height,
        data: output,
    }
}
