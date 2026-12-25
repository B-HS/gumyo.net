import {
    DEFAULT_COLOR_ADJUSTMENTS,
    DEFAULT_COLOR_MIXER_ADJUSTMENTS,
    DEFAULT_CURVE_ADJUSTMENTS,
    DEFAULT_PARAMETRIC_ADJUSTMENTS,
    DEFAULT_SELECTIVE_ADJUSTMENTS,
    isDefaultColorAdjustments,
    isDefaultColorMixer,
    isDefaultCurveAdjustments,
    isDefaultParametricAdjustments,
    isDefaultPipeline,
    isDefaultSelectiveColor,
    SELECTIVE_RANGES,
    type ColorAdjustments,
    type ColorMixerRange,
    type ColorPipeline,
    type CurveAdjustments,
    type CurvePoints,
    type SelectiveRange,
} from '@shared/scan-cropper/lib/color-adjustments'
import { clamp01, createCurveLut, createParametricCurvePoints, TONE_LUT_SIZE } from '@shared/scan-cropper/lib/tone-curve'

const TONE_LUT_LENGTH = TONE_LUT_SIZE * TONE_LUT_SIZE

const clamp255 = (value: number) => {
    if (value < 0) {
        return 0
    }

    return value > 255 ? 255 : value
}

const toLutIndex = (value: number) => Math.round(clamp255(value))

const smoothstep = (edge0: number, edge1: number, value: number) => {
    const t = clamp01((value - edge0) / (edge1 - edge0))
    return t * t * (3 - 2 * t)
}

const createHueRotation = (angle: number) => {
    const radians = (angle * Math.PI) / 180
    const cos = Math.cos(radians)
    const sin = Math.sin(radians)

    return {
        rr: 0.213 + cos * 0.787 - sin * 0.213,
        rg: 0.715 - cos * 0.715 - sin * 0.715,
        rb: 0.072 - cos * 0.072 + sin * 0.928,
        gr: 0.213 - cos * 0.213 + sin * 0.143,
        gg: 0.715 + cos * 0.285 + sin * 0.14,
        gb: 0.072 - cos * 0.072 - sin * 0.283,
        br: 0.213 - cos * 0.213 - sin * 0.787,
        bg: 0.715 - cos * 0.715 + sin * 0.715,
        bb: 0.072 + cos * 0.928 + sin * 0.072,
    }
}

const HUE_ROTATIONS = Array.from({ length: 361 }, (_, angle) => createHueRotation(angle))

const computeHue = (r: number, g: number, b: number, max: number, delta: number) => {
    let hue: number

    if (max === r) {
        hue = ((g - b) / delta) % 6
    } else if (max === g) {
        hue = (b - r) / delta + 2
    } else {
        hue = (r - g) / delta + 4
    }

    hue *= 60

    return hue < 0 ? hue + 360 : hue
}

const buildCompositeCurveLuts = (curves: CurveAdjustments) => {
    const rgb = createCurveLut(curves.rgb)
    const compose = (points: CurvePoints) => {
        const channel = createCurveLut(points)
        const lut = new Uint8ClampedArray(TONE_LUT_SIZE)

        for (let value = 0; value < TONE_LUT_SIZE; value += 1) {
            lut[value] = channel[rgb[value]]
        }

        return lut
    }

    return {
        red: compose(curves.red),
        green: compose(curves.green),
        blue: compose(curves.blue),
    }
}

const MIXER_INTERVALS: { left: ColorMixerRange; right: ColorMixerRange; start: number; end: number }[] = [
    { left: 'red', right: 'orange', start: 0, end: 30 },
    { left: 'orange', right: 'yellow', start: 30, end: 60 },
    { left: 'yellow', right: 'green', start: 60, end: 120 },
    { left: 'green', right: 'aqua', start: 120, end: 180 },
    { left: 'aqua', right: 'blue', start: 180, end: 240 },
    { left: 'blue', right: 'purple', start: 240, end: 280 },
    { left: 'purple', right: 'magenta', start: 280, end: 320 },
    { left: 'magenta', right: 'red', start: 320, end: 360 },
]

const MIXER_WEIGHTS = Array.from({ length: 360 }, (_, hue) => {
    const interval = MIXER_INTERVALS.find((candidate) => hue >= candidate.start && hue < candidate.end) ?? MIXER_INTERVALS[0]
    const t = clamp01((hue - interval.start) / (interval.end - interval.start))

    return {
        left: interval.left,
        right: interval.right,
        leftWeight: 1 - t,
        rightWeight: t,
    }
})

const SELECTIVE_HUE_CENTERS: Record<Exclude<SelectiveRange, 'whites' | 'neutrals' | 'blacks'>, number> = {
    reds: 0,
    yellows: 60,
    greens: 120,
    cyans: 180,
    blues: 240,
    magentas: 300,
}

const getSelectiveWeight = (range: SelectiveRange, hue: number, saturation: number, luma: number) => {
    if (range === 'whites') {
        return smoothstep(0.6, 0.95, luma) * Math.max(0, 1 - saturation * 0.8)
    }

    if (range === 'blacks') {
        return (1 - smoothstep(0.05, 0.4, luma)) * Math.max(0, 1 - saturation * 0.8)
    }

    if (range === 'neutrals') {
        return Math.max(0, 1 - Math.abs(luma - 0.5) * 2) * Math.max(0, 1 - saturation * 0.7)
    }

    if (saturation <= 0.02) {
        return 0
    }

    const distance = Math.abs(((hue - SELECTIVE_HUE_CENTERS[range] + 540) % 360) - 180)

    return Math.max(0, 1 - distance / 70) * smoothstep(0.02, 0.2, saturation)
}

const buildToneLut = (adjustments: ColorAdjustments) => {
    const lut = new Uint8ClampedArray(TONE_LUT_LENGTH)
    const contrast = adjustments.contrast / 100
    const highlights = adjustments.highlights / 100
    const shadows = adjustments.shadows / 100
    const whites = adjustments.whites / 100
    const blacks = adjustments.blacks / 100
    const brightness = adjustments.brightness / 100
    const gamma = adjustments.gamma
    const fade = adjustments.fade / 100

    for (let value = 0; value < TONE_LUT_SIZE; value += 1) {
        const channel = value / 255

        for (let luma = 0; luma < TONE_LUT_SIZE; luma += 1) {
            const luminance = luma / 255
            let adjusted = channel
            adjusted += shadows * 0.35 * (1 - smoothstep(0, 0.55, luminance))
            adjusted += highlights * 0.35 * smoothstep(0.45, 1, luminance)
            adjusted += whites * 0.35 * smoothstep(0.65, 1, luminance)
            adjusted += blacks * 0.35 * (1 - smoothstep(0, 0.35, luminance))
            adjusted = (adjusted - 0.5) * (1 + contrast) + 0.5
            adjusted += brightness * 0.25
            adjusted = Math.pow(clamp01(adjusted), gamma)
            adjusted += (0.5 - adjusted) * fade * 0.6
            lut[value * TONE_LUT_SIZE + luma] = clamp01(adjusted) * 255
        }
    }

    return lut
}

const applyUnsharpMask = (data: Uint8ClampedArray<ArrayBuffer>, width: number, height: number, strength: number) => {
    const rowLength = width * 4
    const rows = [new Float32Array(rowLength), new Float32Array(rowLength), new Float32Array(rowLength)]

    const fillHorizontal = (row: number, target: Float32Array) => {
        const base = row * rowLength

        for (let x = 0; x < width; x += 1) {
            const left = x === 0 ? 0 : x - 1
            const right = x === width - 1 ? width - 1 : x + 1
            const offset = x * 4
            target[offset] = (data[base + left * 4] + data[base + offset] + data[base + right * 4]) / 3
            target[offset + 1] = (data[base + left * 4 + 1] + data[base + offset + 1] + data[base + right * 4 + 1]) / 3
            target[offset + 2] = (data[base + left * 4 + 2] + data[base + offset + 2] + data[base + right * 4 + 2]) / 3
        }
    }

    fillHorizontal(0, rows[0])

    if (height > 1) {
        fillHorizontal(1, rows[1])
    }

    for (let y = 0; y < height; y += 1) {
        if (y > 0 && y + 1 < height) {
            fillHorizontal(y + 1, rows[(y + 1) % 3])
        }

        const mid = rows[y % 3]
        const top = rows[(y === 0 ? 0 : y - 1) % 3]
        const bottom = rows[(y === height - 1 ? y : y + 1) % 3]
        const base = y * rowLength

        for (let offset = 0; offset < rowLength; offset += 4) {
            const blurredR = (top[offset] + mid[offset] + bottom[offset]) / 3
            const blurredG = (top[offset + 1] + mid[offset + 1] + bottom[offset + 1]) / 3
            const blurredB = (top[offset + 2] + mid[offset + 2] + bottom[offset + 2]) / 3
            data[base + offset] = data[base + offset] + (data[base + offset] - blurredR) * strength
            data[base + offset + 1] = data[base + offset + 1] + (data[base + offset + 1] - blurredG) * strength
            data[base + offset + 2] = data[base + offset + 2] + (data[base + offset + 2] - blurredB) * strength
        }
    }
}

export const adjustRgba = (data: Uint8ClampedArray<ArrayBuffer>, width: number, height: number, pipeline: ColorPipeline = {}) => {
    const adjustments = pipeline.adjustments ?? DEFAULT_COLOR_ADJUSTMENTS
    const curves = pipeline.curves ?? DEFAULT_CURVE_ADJUSTMENTS
    const curveMode = pipeline.curveMode ?? 'points'
    const parametric = pipeline.parametric ?? DEFAULT_PARAMETRIC_ADJUSTMENTS
    const mixer = pipeline.mixer ?? DEFAULT_COLOR_MIXER_ADJUSTMENTS
    const selective = pipeline.selective ?? DEFAULT_SELECTIVE_ADJUSTMENTS
    const selectiveMode = pipeline.selectiveMode ?? 'relative'
    const hasCurve = curveMode === 'points' ? !isDefaultCurveAdjustments(curves) : !isDefaultParametricAdjustments(parametric)
    const hasMixer = !isDefaultColorMixer(mixer)
    const hasSelective = !isDefaultSelectiveColor(selective)
    const hasAdjustments = !isDefaultColorAdjustments(adjustments)

    if (width <= 0 || height <= 0 || data.length < width * height * 4 || (!hasAdjustments && !hasCurve && !hasMixer && !hasSelective)) {
        return
    }

    const detailAmount = (adjustments.sharpen / 100) * 0.8 + (adjustments.clarity / 100) * 0.5

    if (detailAmount > 0) {
        applyUnsharpMask(data, width, height, Math.min(1.4, detailAmount))
    }

    const curveLuts = hasCurve && curveMode === 'points' ? buildCompositeCurveLuts(curves) : null
    const parametricLut = hasCurve && curveMode === 'parametric' ? createCurveLut(createParametricCurvePoints(parametric)) : null
    const toneLut = buildToneLut(adjustments)
    const exposureFactor = 2 ** adjustments.exposure
    const temperature = adjustments.temperature / 100
    const tint = adjustments.tint / 100
    const whiteBalanceR = (1 + temperature * 0.25) * (1 + tint * 0.05)
    const whiteBalanceG = 1 - tint * 0.1
    const whiteBalanceB = (1 - temperature * 0.25) * (1 + tint * 0.05)
    const saturation = adjustments.saturation / 100
    const vibrance = adjustments.vibrance / 100
    const hasSaturation = saturation !== 0 || vibrance !== 0
    const hueRotation = Math.abs(adjustments.hue) > 0.001 ? HUE_ROTATIONS[Math.round(((adjustments.hue % 360) + 360) % 360)] : null
    const vignette = adjustments.vignette / 100
    const grain = adjustments.grain / 100
    const halfWidth = width / 2
    const halfHeight = height / 2
    const activeSelective = hasSelective
        ? SELECTIVE_RANGES.map((range) => ({ range, value: selective[range] })).filter(
              ({ value }) => value.cyan !== 0 || value.magenta !== 0 || value.yellow !== 0 || value.black !== 0,
          )
        : []
    const hasSelectiveColorRanges = activeSelective.some(({ range }) => range !== 'whites' && range !== 'neutrals' && range !== 'blacks')
    const hasSelectiveToneRanges = activeSelective.some(({ range }) => range === 'whites' || range === 'neutrals' || range === 'blacks')

    for (let y = 0; y < height; y += 1) {
        const normalizedY = halfHeight === 0 ? 0 : (y - halfHeight) / halfHeight

        for (let x = 0; x < width; x += 1) {
            const index = (y * width + x) * 4
            let r = clamp255(data[index] * whiteBalanceR * exposureFactor)
            let g = clamp255(data[index + 1] * whiteBalanceG * exposureFactor)
            let b = clamp255(data[index + 2] * whiteBalanceB * exposureFactor)
            const luma = Math.min(255, Math.max(0, Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b)))
            r = toneLut[Math.round(r) * TONE_LUT_SIZE + luma]
            g = toneLut[Math.round(g) * TONE_LUT_SIZE + luma]
            b = toneLut[Math.round(b) * TONE_LUT_SIZE + luma]

            if (hasSaturation) {
                const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
                const max = Math.max(r, g, b)
                const min = Math.min(r, g, b)
                const currentSaturation = max <= 0 ? 0 : (max - min) / max
                const vibranceAmount = vibrance * (1 - currentSaturation) * 0.8
                const factor = Math.max(0, 1 + saturation + vibranceAmount)
                r = clamp255(luminance + (r - luminance) * factor)
                g = clamp255(luminance + (g - luminance) * factor)
                b = clamp255(luminance + (b - luminance) * factor)
            }

            if (hueRotation) {
                const rotatedR = hueRotation.rr * r + hueRotation.rg * g + hueRotation.rb * b
                const rotatedG = hueRotation.gr * r + hueRotation.gg * g + hueRotation.gb * b
                const rotatedB = hueRotation.br * r + hueRotation.bg * g + hueRotation.bb * b
                r = clamp255(rotatedR)
                g = clamp255(rotatedG)
                b = clamp255(rotatedB)
            }

            if (hasMixer) {
                const max = Math.max(r, g, b)
                const min = Math.min(r, g, b)
                const delta = max - min

                if (max > 0 && delta / max > 0.01) {
                    const weights = MIXER_WEIGHTS[Math.round(computeHue(r, g, b, max, delta)) % 360]
                    const left = mixer[weights.left]
                    const right = mixer[weights.right]
                    const hueShift = (left.hue * weights.leftWeight + right.hue * weights.rightWeight) * 0.4
                    const saturationShift = (left.saturation * weights.leftWeight + right.saturation * weights.rightWeight) / 100
                    const luminanceShift = (left.luminance * weights.leftWeight + right.luminance * weights.rightWeight) / 100

                    if (Math.abs(hueShift) > 0.01) {
                        const rotation = HUE_ROTATIONS[Math.round(((hueShift % 360) + 360) % 360)]
                        const rotatedR = rotation.rr * r + rotation.rg * g + rotation.rb * b
                        const rotatedG = rotation.gr * r + rotation.gg * g + rotation.gb * b
                        const rotatedB = rotation.br * r + rotation.bg * g + rotation.bb * b
                        r = clamp255(rotatedR)
                        g = clamp255(rotatedG)
                        b = clamp255(rotatedB)
                    }

                    if (saturationShift !== 0) {
                        const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
                        const factor = Math.max(0, 1 + saturationShift)
                        r = clamp255(luminance + (r - luminance) * factor)
                        g = clamp255(luminance + (g - luminance) * factor)
                        b = clamp255(luminance + (b - luminance) * factor)
                    }

                    if (luminanceShift !== 0) {
                        const offset = luminanceShift * 0.35 * 255
                        r = clamp255(r + offset)
                        g = clamp255(g + offset)
                        b = clamp255(b + offset)
                    }
                }
            }

            if (hasSelective) {
                const max = Math.max(r, g, b)
                const min = Math.min(r, g, b)
                const delta = max - min
                const currentSaturation = hasSelectiveColorRanges && max > 0 ? delta / max : 0
                const hue = hasSelectiveColorRanges && currentSaturation > 0.02 ? computeHue(r, g, b, max, delta) : 0
                const luminance = hasSelectiveToneRanges ? (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 : 0
                let cyanTotal = 0
                let magentaTotal = 0
                let yellowTotal = 0
                let blackTotal = 0
                let matched = false

                for (let entryIndex = 0; entryIndex < activeSelective.length; entryIndex += 1) {
                    const entry = activeSelective[entryIndex]
                    const weight = getSelectiveWeight(entry.range, hue, currentSaturation, luminance)

                    if (weight <= 0) {
                        continue
                    }

                    matched = true
                    cyanTotal += entry.value.cyan * weight
                    magentaTotal += entry.value.magenta * weight
                    yellowTotal += entry.value.yellow * weight
                    blackTotal += entry.value.black * weight
                }

                if (matched) {
                    const cyanDelta = cyanTotal / 100
                    const magentaDelta = magentaTotal / 100
                    const yellowDelta = yellowTotal / 100
                    const blackDelta = blackTotal / 100
                    let c = 1 - r / 255
                    let m = 1 - g / 255
                    let y = 1 - b / 255
                    let k = Math.min(c, m, y)
                    const inkBase = 1 - k

                    if (inkBase > 0.0001) {
                        c = (c - k) / inkBase
                        m = (m - k) / inkBase
                        y = (y - k) / inkBase
                    } else {
                        c = 0
                        m = 0
                        y = 0
                    }

                    if (selectiveMode === 'relative') {
                        c += c * cyanDelta
                        m += m * magentaDelta
                        y += y * yellowDelta
                        k += k * blackDelta
                    } else {
                        c += cyanDelta
                        m += magentaDelta
                        y += yellowDelta
                        k += blackDelta
                    }

                    const blackInk = 1 - clamp01(k)
                    r = (1 - clamp01(c)) * blackInk * 255
                    g = (1 - clamp01(m)) * blackInk * 255
                    b = (1 - clamp01(y)) * blackInk * 255
                }
            }

            if (parametricLut) {
                r = parametricLut[toLutIndex(r)]
                g = parametricLut[toLutIndex(g)]
                b = parametricLut[toLutIndex(b)]
            } else if (curveLuts) {
                r = curveLuts.red[toLutIndex(r)]
                g = curveLuts.green[toLutIndex(g)]
                b = curveLuts.blue[toLutIndex(b)]
            }

            if (vignette !== 0) {
                const normalizedX = halfWidth === 0 ? 0 : (x - halfWidth) / halfWidth
                const distanceSquared = Math.min(1, normalizedX * normalizedX + normalizedY * normalizedY)
                const factor = Math.max(0, 1 - vignette * distanceSquared * 0.85)
                r *= factor
                g *= factor
                b *= factor
            }

            if (grain > 0) {
                const seed = Math.imul(x + 1, 374761393) + Math.imul(y + 1, 668265263)
                const noise = ((((seed ^ (seed >>> 13)) >>> 0) % 1000) / 1000 - 0.5) * grain * 40
                r += noise
                g += noise
                b += noise
            }

            data[index] = r
            data[index + 1] = g
            data[index + 2] = b
        }
    }
}

export const applyColorAdjustments = (context: CanvasRenderingContext2D, width: number, height: number, pipeline: ColorPipeline = {}) => {
    if (width <= 0 || height <= 0 || isDefaultPipeline(pipeline)) {
        return
    }

    const imageData = context.getImageData(0, 0, width, height)
    adjustRgba(imageData.data, width, height, pipeline)
    context.putImageData(imageData, 0, 0)
}
