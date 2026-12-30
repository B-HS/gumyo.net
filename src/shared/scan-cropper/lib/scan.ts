import type { ScanMode } from '@shared/scan-cropper/constants/scanner'
import { MAX_OUTPUT_PIXELS, MIN_OUTPUT_SIDE } from '@shared/scan-cropper/constants/scanner'
import { toBlackAndWhite, toGrayscale } from '@shared/lib/document-scan/enhance'
import { ScanError } from '@shared/scan-cropper/lib/errors'
import { measureQuad, orderPoints, type Point, type Quad, type QuadSize } from '@shared/lib/document-scan/geometry'
import { warpPerspective } from '@shared/lib/document-scan/warp'
import type { RgbaImage } from '@shared/lib/document-scan/rgba-image.type'

const CONVEXITY_EPSILON = 0.5

const crossProduct = (a: Point, b: Point, c: Point) => (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)

const isClockwiseConvex = ([topLeft, topRight, bottomRight, bottomLeft]: Quad) =>
    [
        crossProduct(topLeft, topRight, bottomRight),
        crossProduct(topRight, bottomRight, bottomLeft),
        crossProduct(bottomRight, bottomLeft, topLeft),
        crossProduct(bottomLeft, topLeft, topRight),
    ].every((value) => value > CONVEXITY_EPSILON)

const resolveQuad = (points: readonly Point[]): Quad => {
    if (points.some((point) => !Number.isFinite(point.x) || !Number.isFinite(point.y))) {
        throw new ScanError('invalid')
    }

    const sorted = orderPoints(points)

    if (isClockwiseConvex(sorted)) {
        return sorted
    }

    const [topLeft, topRight, bottomRight, bottomLeft] = points
    const placed: Quad = [topLeft, topRight, bottomRight, bottomLeft]

    if (isClockwiseConvex(placed)) {
        return placed
    }

    throw new ScanError('not-convex')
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
        const quad = resolveQuad(points)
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
