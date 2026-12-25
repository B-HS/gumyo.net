import { describe, expect, test } from 'bun:test'
import { adjustRgba } from '@shared/scan-cropper/lib/adjust-rgba'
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
    type ColorAdjustments,
    type ColorMixerAdjustments,
    type CurveAdjustments,
    type ParametricAdjustments,
    type SelectiveAdjustments,
} from '@shared/scan-cropper/lib/color-adjustments'

const withAdjustments = (overrides: Partial<ColorAdjustments>): ColorAdjustments => ({ ...DEFAULT_COLOR_ADJUSTMENTS, ...overrides })

const cloneCurves = (): CurveAdjustments => ({
    rgb: DEFAULT_CURVE_ADJUSTMENTS.rgb.map((point) => ({ ...point })),
    red: DEFAULT_CURVE_ADJUSTMENTS.red.map((point) => ({ ...point })),
    green: DEFAULT_CURVE_ADJUSTMENTS.green.map((point) => ({ ...point })),
    blue: DEFAULT_CURVE_ADJUSTMENTS.blue.map((point) => ({ ...point })),
})

const withMixer = (
    range: keyof ColorMixerAdjustments,
    overrides: Partial<ColorMixerAdjustments[keyof ColorMixerAdjustments]>,
): ColorMixerAdjustments => ({
    ...DEFAULT_COLOR_MIXER_ADJUSTMENTS,
    [range]: { ...DEFAULT_COLOR_MIXER_ADJUSTMENTS[range], ...overrides },
})

const withSelective = (
    range: keyof SelectiveAdjustments,
    overrides: Partial<SelectiveAdjustments[keyof SelectiveAdjustments]>,
): SelectiveAdjustments => ({
    ...DEFAULT_SELECTIVE_ADJUSTMENTS,
    [range]: { ...DEFAULT_SELECTIVE_ADJUSTMENTS[range], ...overrides },
})

const withParametric = (overrides: Partial<ParametricAdjustments>): ParametricAdjustments => ({ ...DEFAULT_PARAMETRIC_ADJUSTMENTS, ...overrides })

describe('color adjustments', () => {
    test('기본값은 픽셀을 바꾸지 않는다', () => {
        const data = new Uint8ClampedArray([100, 50, 25, 255])
        adjustRgba(data, 1, 1, { adjustments: DEFAULT_COLOR_ADJUSTMENTS })

        expect([...data]).toEqual([100, 50, 25, 255])
        expect(isDefaultColorAdjustments(DEFAULT_COLOR_ADJUSTMENTS)).toBe(true)
        expect(isDefaultColorAdjustments(withAdjustments({ exposure: 1 }))).toBe(false)
        expect(isDefaultPipeline({})).toBe(true)
        expect(isDefaultPipeline({ adjustments: { ...DEFAULT_COLOR_ADJUSTMENTS, exposure: 1 } })).toBe(false)
    })

    test('exposure는 픽셀을 2^EV만큼 밝힌다', () => {
        const data = new Uint8ClampedArray([100, 100, 100, 255])
        adjustRgba(data, 1, 1, { adjustments: withAdjustments({ exposure: 1 }) })

        expect(data[0]).toBe(200)
        expect(data[1]).toBe(200)
        expect(data[2]).toBe(200)
        expect(data[3]).toBe(255)
    })

    test('temperature는 R을 올리고 B를 내린다', () => {
        const data = new Uint8ClampedArray([100, 100, 100, 255])
        adjustRgba(data, 1, 1, { adjustments: withAdjustments({ temperature: 100 }) })

        expect(data[0]).toBeGreaterThan(data[1])
        expect(data[1]).toBeGreaterThan(data[2])
    })

    test('saturation -100은 회색으로 만든다', () => {
        const data = new Uint8ClampedArray([200, 50, 50, 255])
        adjustRgba(data, 1, 1, { adjustments: withAdjustments({ saturation: -100 }) })

        expect(data[0]).toBe(data[1])
        expect(data[1]).toBe(data[2])
    })

    test('vignette는 모서리를 중앙보다 어둡게 한다', () => {
        const data = new Uint8ClampedArray(3 * 3 * 4).fill(255)
        adjustRgba(data, 3, 3, { adjustments: withAdjustments({ vignette: 100 }) })

        expect(data[0]).toBeLessThan(data[(1 * 3 + 1) * 4])
    })

    test('fade는 블랙을 들어 올린다', () => {
        const data = new Uint8ClampedArray([0, 0, 0, 255])
        adjustRgba(data, 1, 1, { adjustments: withAdjustments({ fade: 100 }) })

        expect(data[0]).toBeGreaterThan(0)
        expect(data[3]).toBe(255)
    })

    test('grain은 결정적인 노이즈를 더한다', () => {
        const data = new Uint8ClampedArray([100, 100, 100, 255, 100, 100, 100, 255])
        adjustRgba(data, 2, 1, { adjustments: withAdjustments({ grain: 100 }) })

        expect(data[0] !== 100 || data[4] !== 100).toBe(true)
    })

    test('detail은 1행 이미지에서도 동작하고 알파를 유지한다', () => {
        const data = new Uint8ClampedArray([100, 100, 100, 255, 200, 200, 200, 128, 100, 100, 100, 255])
        adjustRgba(data, 3, 1, { adjustments: withAdjustments({ sharpen: 100 }) })

        expect(data[3]).toBe(255)
        expect(data[7]).toBe(128)
        expect(data[11]).toBe(255)
    })

    test('curve 기본값은 픽셀을 바꾸지 않고, 중간점을 올리면 밝아진다', () => {
        const identity = new Uint8ClampedArray([128, 128, 128, 255])
        adjustRgba(identity, 1, 1, { adjustments: DEFAULT_COLOR_ADJUSTMENTS, curves: DEFAULT_CURVE_ADJUSTMENTS })

        expect([...identity]).toEqual([128, 128, 128, 255])

        const curves = cloneCurves()
        curves.rgb[2] = { x: 0.5, y: 0.75 }
        const lifted = new Uint8ClampedArray([128, 128, 128, 255])
        adjustRgba(lifted, 1, 1, { adjustments: DEFAULT_COLOR_ADJUSTMENTS, curves })

        expect(lifted[0]).toBeGreaterThan(150)
        expect(isDefaultCurveAdjustments(curves)).toBe(false)
        expect(isDefaultCurveAdjustments(cloneCurves())).toBe(true)
    })

    test('red curve는 R 채널만 바꾼다', () => {
        const curves = cloneCurves()
        curves.red[2] = { x: 0.5, y: 0.8 }
        const data = new Uint8ClampedArray([100, 100, 100, 255])
        adjustRgba(data, 1, 1, { curves })

        expect(data[0]).toBeGreaterThan(data[1])
        expect(data[1]).toBe(100)
        expect(data[2]).toBe(100)
    })

    test('parametric curve는 shadows를 올리고 highlights를 내린다', () => {
        const lifted = new Uint8ClampedArray([40, 40, 40, 255])
        adjustRgba(lifted, 1, 1, { curveMode: 'parametric', parametric: withParametric({ shadows: 100 }) })

        expect(lifted[0]).toBeGreaterThan(40)

        const lowered = new Uint8ClampedArray([240, 240, 240, 255])
        adjustRgba(lowered, 1, 1, { curveMode: 'parametric', parametric: withParametric({ highlights: -100 }) })

        expect(lowered[0]).toBeLessThan(230)
        expect(isDefaultParametricAdjustments(withParametric({ darks: 1 }))).toBe(false)

        const identity = new Uint8ClampedArray([128, 128, 128, 255])
        adjustRgba(identity, 1, 1, { curveMode: 'parametric', parametric: DEFAULT_PARAMETRIC_ADJUSTMENTS })
        expect([...identity]).toEqual([128, 128, 128, 255])
    })

    test('points 곡선은 parametric 모드에서 적용되지 않는다', () => {
        const curves = cloneCurves()
        curves.rgb[2] = { x: 0.5, y: 0.75 }
        const data = new Uint8ClampedArray([128, 128, 128, 255])
        adjustRgba(data, 1, 1, { curves, curveMode: 'parametric' })

        expect([...data]).toEqual([128, 128, 128, 255])
        expect(isDefaultPipeline({ curves, curveMode: 'parametric' })).toBe(true)
        expect(isDefaultPipeline({ curves, curveMode: 'points' })).toBe(false)
    })

    test('mixer saturation -100은 선택 범위를 회색으로 만든다', () => {
        const data = new Uint8ClampedArray([200, 40, 40, 255])
        adjustRgba(data, 1, 1, { mixer: withMixer('red', { saturation: -100 }) })

        expect(data[0]).toBe(data[1])
        expect(data[1]).toBe(data[2])
    })

    test('mixer luminance는 선택 범위를 밝힌다', () => {
        const data = new Uint8ClampedArray([200, 40, 40, 255])
        adjustRgba(data, 1, 1, { mixer: withMixer('red', { luminance: 100 }) })

        expect(data[0]).toBeGreaterThan(200)
        expect(data[1]).toBeGreaterThan(40)
    })

    test('mixer hue는 선택 범위의 색상을 회전한다', () => {
        const data = new Uint8ClampedArray([200, 40, 40, 255])
        adjustRgba(data, 1, 1, { mixer: withMixer('red', { hue: 100 }) })

        expect(data[1]).toBeGreaterThan(40)
        expect(isDefaultColorMixer(withMixer('red', { hue: 100 }))).toBe(false)
        expect(isDefaultColorMixer(DEFAULT_COLOR_MIXER_ADJUSTMENTS)).toBe(true)
    })

    test('selective color absolute는 reds의 cyan 잉크를 더한다', () => {
        const data = new Uint8ClampedArray([200, 40, 40, 255])
        adjustRgba(data, 1, 1, { selective: withSelective('reds', { cyan: 100 }), selectiveMode: 'absolute' })

        expect(data[0]).toBeLessThan(20)
        expect(data[1]).toBe(40)
        expect(data[2]).toBe(40)
        expect(isDefaultSelectiveColor(withSelective('reds', { cyan: 1 }))).toBe(false)
        expect(isDefaultSelectiveColor(DEFAULT_SELECTIVE_ADJUSTMENTS)).toBe(true)
    })

    test('selective color relative는 기존 잉크가 없으면 바꾸지 않는다', () => {
        const data = new Uint8ClampedArray([200, 40, 40, 255])
        adjustRgba(data, 1, 1, { selective: withSelective('reds', { cyan: 100 }), selectiveMode: 'relative' })

        expect([...data]).toEqual([200, 40, 40, 255])
    })

    test('selective color blacks는 whites를 어둡게 한다', () => {
        const data = new Uint8ClampedArray([240, 240, 240, 255])
        adjustRgba(data, 1, 1, { selective: withSelective('whites', { black: 50 }), selectiveMode: 'absolute' })

        expect(data[0]).toBeLessThan(200)
        expect(data[1]).toBe(data[0])
        expect(data[2]).toBe(data[0])
    })

    test('selective color의 color range는 회색 픽셀을 건드리지 않는다', () => {
        const data = new Uint8ClampedArray([128, 128, 128, 255])
        adjustRgba(data, 1, 1, { selective: withSelective('reds', { cyan: 100 }), selectiveMode: 'absolute' })

        expect([...data]).toEqual([128, 128, 128, 255])
    })
})
