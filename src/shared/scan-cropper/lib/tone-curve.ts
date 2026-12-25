import type { CurvePoints, ParametricAdjustments } from '@shared/scan-cropper/lib/color-adjustments'

export const TONE_LUT_SIZE = 256

export const clamp01 = (value: number) => {
    if (value < 0) {
        return 0
    }

    return value > 1 ? 1 : value
}

export const createParametricCurvePoints = (parametric: ParametricAdjustments): CurvePoints => [
    { x: 0, y: 0 },
    { x: 0.25, y: clamp01(0.25 + (parametric.shadows / 100) * 0.2) },
    { x: 0.5, y: clamp01(0.5 + (parametric.darks / 100) * 0.2) },
    { x: 0.75, y: clamp01(0.75 + (parametric.lights / 100) * 0.2) },
    { x: 1, y: clamp01(1 + (parametric.highlights / 100) * 0.15) },
]

export const createCurveLut = (points: CurvePoints) => {
    const lut = new Uint8ClampedArray(TONE_LUT_SIZE)
    const sorted = [...points].sort((left, right) => left.x - right.x)
    const count = sorted.length

    if (count < 2) {
        for (let value = 0; value < TONE_LUT_SIZE; value += 1) {
            lut[value] = value
        }

        return lut
    }

    const xs = sorted.map((point) => point.x)
    const ys = sorted.map((point) => clamp01(point.y))
    const slopes = new Array<number>(count - 1)

    for (let index = 0; index < count - 1; index += 1) {
        const span = xs[index + 1] - xs[index]
        slopes[index] = span <= 0 ? 0 : (ys[index + 1] - ys[index]) / span
    }

    const tangents = new Array<number>(count)
    tangents[0] = slopes[0] ?? 0
    tangents[count - 1] = slopes[count - 2] ?? 0

    for (let index = 1; index < count - 1; index += 1) {
        const before = slopes[index - 1]
        const after = slopes[index]
        tangents[index] = before * after <= 0 ? 0 : (before + after) / 2
    }

    for (let index = 0; index < count - 1; index += 1) {
        const slope = slopes[index]

        if (slope === 0) {
            tangents[index] = 0
            tangents[index + 1] = 0
            continue
        }

        const alpha = tangents[index] / slope
        const beta = tangents[index + 1] / slope
        const magnitude = alpha * alpha + beta * beta

        if (magnitude > 9) {
            const scale = 3 / Math.sqrt(magnitude)
            tangents[index] = scale * alpha * slope
            tangents[index + 1] = scale * beta * slope
        }
    }

    for (let value = 0; value < TONE_LUT_SIZE; value += 1) {
        const x = value / 255
        let segment = 0

        while (segment < count - 2 && x > xs[segment + 1]) {
            segment += 1
        }

        const start = xs[segment]
        const end = xs[segment + 1]
        const span = end - start
        const t = span <= 0 ? 0 : clamp01((x - start) / span)
        const t2 = t * t
        const t3 = t2 * t
        const startWeight = 2 * t3 - 3 * t2 + 1
        const startTangent = t3 - 2 * t2 + t
        const endWeight = -2 * t3 + 3 * t2
        const endTangent = t3 - t2
        const interpolated =
            startWeight * ys[segment] +
            startTangent * span * tangents[segment] +
            endWeight * ys[segment + 1] +
            endTangent * span * tangents[segment + 1]

        lut[value] = clamp01(interpolated) * 255
    }

    return lut
}
