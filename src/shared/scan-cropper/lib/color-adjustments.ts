const ADJUSTMENT_KEYS = [
    'exposure',
    'contrast',
    'highlights',
    'shadows',
    'whites',
    'blacks',
    'brightness',
    'gamma',
    'temperature',
    'tint',
    'vibrance',
    'saturation',
    'hue',
    'sharpen',
    'clarity',
    'vignette',
    'grain',
    'fade',
] as const

export type ColorAdjustments = Record<(typeof ADJUSTMENT_KEYS)[number], number>

export const DEFAULT_COLOR_ADJUSTMENTS: ColorAdjustments = {
    exposure: 0,
    contrast: 0,
    highlights: 0,
    shadows: 0,
    whites: 0,
    blacks: 0,
    brightness: 0,
    gamma: 1,
    temperature: 0,
    tint: 0,
    vibrance: 0,
    saturation: 0,
    hue: 0,
    sharpen: 0,
    clarity: 0,
    vignette: 0,
    grain: 0,
    fade: 0,
}

export const CURVE_CHANNELS = ['rgb', 'red', 'green', 'blue'] as const

export type CurveChannel = (typeof CURVE_CHANNELS)[number]
export type CurvePoint = { x: number; y: number }
export type CurvePoints = CurvePoint[]
export type CurveAdjustments = Record<CurveChannel, CurvePoints>
export type CurveMode = 'points' | 'parametric'

const createDefaultCurvePoints = (): CurvePoints => [
    { x: 0, y: 0 },
    { x: 0.25, y: 0.25 },
    { x: 0.5, y: 0.5 },
    { x: 0.75, y: 0.75 },
    { x: 1, y: 1 },
]

export const DEFAULT_CURVE_ADJUSTMENTS: CurveAdjustments = {
    rgb: createDefaultCurvePoints(),
    red: createDefaultCurvePoints(),
    green: createDefaultCurvePoints(),
    blue: createDefaultCurvePoints(),
}

export const PARAMETRIC_KEYS = ['highlights', 'lights', 'darks', 'shadows'] as const

export type ParametricAdjustments = Record<(typeof PARAMETRIC_KEYS)[number], number>

export const DEFAULT_PARAMETRIC_ADJUSTMENTS: ParametricAdjustments = {
    highlights: 0,
    lights: 0,
    darks: 0,
    shadows: 0,
}

export const COLOR_MIXER_RANGES = ['red', 'orange', 'yellow', 'green', 'aqua', 'blue', 'purple', 'magenta'] as const

export type ColorMixerRange = (typeof COLOR_MIXER_RANGES)[number]
export type ColorMixerValue = {
    hue: number
    saturation: number
    luminance: number
}
export type ColorMixerAdjustments = Record<ColorMixerRange, ColorMixerValue>

const createMixerValue = (): ColorMixerValue => ({ hue: 0, saturation: 0, luminance: 0 })

export const DEFAULT_COLOR_MIXER_ADJUSTMENTS: ColorMixerAdjustments = {
    red: createMixerValue(),
    orange: createMixerValue(),
    yellow: createMixerValue(),
    green: createMixerValue(),
    aqua: createMixerValue(),
    blue: createMixerValue(),
    purple: createMixerValue(),
    magenta: createMixerValue(),
}

export const SELECTIVE_RANGES = ['reds', 'yellows', 'greens', 'cyans', 'blues', 'magentas', 'whites', 'neutrals', 'blacks'] as const

export type SelectiveRange = (typeof SELECTIVE_RANGES)[number]
export type SelectiveValue = {
    cyan: number
    magenta: number
    yellow: number
    black: number
}
export type SelectiveAdjustments = Record<SelectiveRange, SelectiveValue>
export type SelectiveMode = 'relative' | 'absolute'

const createSelectiveValue = (): SelectiveValue => ({ cyan: 0, magenta: 0, yellow: 0, black: 0 })

export const DEFAULT_SELECTIVE_ADJUSTMENTS: SelectiveAdjustments = {
    reds: createSelectiveValue(),
    yellows: createSelectiveValue(),
    greens: createSelectiveValue(),
    cyans: createSelectiveValue(),
    blues: createSelectiveValue(),
    magentas: createSelectiveValue(),
    whites: createSelectiveValue(),
    neutrals: createSelectiveValue(),
    blacks: createSelectiveValue(),
}

export type ColorPipeline = {
    adjustments?: ColorAdjustments
    curves?: CurveAdjustments
    curveMode?: CurveMode
    parametric?: ParametricAdjustments
    mixer?: ColorMixerAdjustments
    selective?: SelectiveAdjustments
    selectiveMode?: SelectiveMode
}

const isSameCurvePoints = (left: CurvePoints, right: CurvePoints) =>
    left.length === right.length &&
    left.every((point, index) => Math.abs(point.x - right[index].x) < 1e-3 && Math.abs(point.y - right[index].y) < 1e-3)

export const isDefaultCurveAdjustments = (curves: CurveAdjustments) =>
    CURVE_CHANNELS.every((channel) => isSameCurvePoints(curves[channel], DEFAULT_CURVE_ADJUSTMENTS[channel]))

export const isDefaultParametricAdjustments = (parametric: ParametricAdjustments) =>
    PARAMETRIC_KEYS.every((key) => parametric[key] === DEFAULT_PARAMETRIC_ADJUSTMENTS[key])

export const isDefaultColorMixer = (mixer: ColorMixerAdjustments) =>
    COLOR_MIXER_RANGES.every((range) => {
        const value = mixer[range]
        return value.hue === 0 && value.saturation === 0 && value.luminance === 0
    })

export const isDefaultSelectiveColor = (selective: SelectiveAdjustments) =>
    SELECTIVE_RANGES.every((range) => {
        const value = selective[range]
        return value.cyan === 0 && value.magenta === 0 && value.yellow === 0 && value.black === 0
    })

export const isDefaultColorAdjustments = (adjustments: ColorAdjustments) =>
    ADJUSTMENT_KEYS.every((key) => adjustments[key] === DEFAULT_COLOR_ADJUSTMENTS[key])

export const isDefaultPipeline = (pipeline: ColorPipeline) => {
    const curveMode = pipeline.curveMode ?? 'points'
    const hasCurve =
        curveMode === 'points'
            ? !isDefaultCurveAdjustments(pipeline.curves ?? DEFAULT_CURVE_ADJUSTMENTS)
            : !isDefaultParametricAdjustments(pipeline.parametric ?? DEFAULT_PARAMETRIC_ADJUSTMENTS)

    return (
        !hasCurve &&
        isDefaultColorAdjustments(pipeline.adjustments ?? DEFAULT_COLOR_ADJUSTMENTS) &&
        isDefaultColorMixer(pipeline.mixer ?? DEFAULT_COLOR_MIXER_ADJUSTMENTS) &&
        isDefaultSelectiveColor(pipeline.selective ?? DEFAULT_SELECTIVE_ADJUSTMENTS)
    )
}
