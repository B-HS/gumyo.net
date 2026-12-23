import type { ScanMode } from '@shared/constants/scanner'
import { MAX_OUTPUT_PIXELS, MIN_OUTPUT_SIDE } from '@shared/constants/scanner'
import { toBlackAndWhite, toGrayscale } from '@shared/lib/enhance'
import { ScanError } from '@shared/lib/errors'
import { measureQuad, orderPoints, type Point, type Quad, type QuadSize } from '@shared/lib/geometry'
import { warpPerspective } from '@shared/lib/warp'
import type { RgbaImage } from '@shared/types/image'

const CONVEXITY_EPSILON = 0.5

const crossProduct = (a: Point, b: Point, c: Point) => (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)

const assertValidQuad = (quad: Quad) => {
    for (const point of quad) {
        if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
            throw new ScanError('invalid')
        }
    }

    const [topLeft, topRight, bottomRight, bottomLeft] = quad
    const crosses = [
        crossProduct(topLeft, topRight, bottomRight),
        crossProduct(topRight, bottomRight, bottomLeft),
        crossProduct(bottomRight, bottomLeft, topLeft),
        crossProduct(bottomLeft, topLeft, topRight),
    ]
    const isConvex = crosses.every((value) => value > CONVEXITY_EPSILON) || crosses.every((value) => value < -CONVEXITY_EPSILON)

    if (!isConvex) {
        throw new ScanError('not-convex')
    }
}

const fitOutputSize = (size: QuadSize): QuadSize => {
    const pixels = size.width * size.height

    if (pixels <= MAX_OUTPUT_PIXELS) {
        return size
    }

    const scale = Math.sqrt(MAX_OUTPUT_PIXELS / pixels)

    return {
        width: Math.max(1, Math.floor(size.width * scale)),
        height: Math.max(1, Math.floor(size.height * scale)),
    }
}

export const scanImage = (image: RgbaImage, points: readonly Point[], mode: ScanMode): RgbaImage => {
    try {
        const quad = orderPoints(points)
        assertValidQuad(quad)

        const measuredSize = measureQuad(quad)

        if (measuredSize.width < MIN_OUTPUT_SIDE || measuredSize.height < MIN_OUTPUT_SIDE) {
            throw new ScanError('too-small')
        }

        const warped = warpPerspective(image, quad, fitOutputSize(measuredSize))

        if (mode === 'color') {
            return warped
        }

        if (mode === 'grayscale') {
            return toGrayscale(warped)
        }

        return toBlackAndWhite(warped)
    } catch (error) {
        if (error instanceof ScanError) {
            throw error
        }

        throw new ScanError('invalid')
    }
}
