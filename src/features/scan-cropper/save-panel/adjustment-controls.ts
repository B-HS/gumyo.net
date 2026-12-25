import type { ScanCropperMessageKey } from '@shared/scan-cropper/i18n/message-key'
import type { ColorAdjustments } from '@shared/scan-cropper/lib/color-adjustments'
import type { ExportTransform } from '@shared/scan-cropper/lib/export-image'

export type AdjustmentTab = 'light' | 'color' | 'curve' | 'mixer' | 'selective' | 'detail' | 'effects' | 'output'
export type AdjustmentControlTab = 'light' | 'color' | 'detail' | 'effects'

export type AdjustmentControl = {
    key: keyof ColorAdjustments
    labelKey: ScanCropperMessageKey
    min: number
    max: number
    step: number
}

export type OutputSettings = ExportTransform & { customWidth: string; fileName: string }

export const MIN_EXPORT_WIDTH = 64

export const ADJUSTMENT_TABS = [
    { value: 'light', labelKey: 'adjust.tab.light' },
    { value: 'color', labelKey: 'adjust.tab.color' },
    { value: 'curve', labelKey: 'adjust.tab.curve' },
    { value: 'mixer', labelKey: 'adjust.tab.mixer' },
    { value: 'selective', labelKey: 'adjust.tab.selective' },
    { value: 'detail', labelKey: 'adjust.tab.detail' },
    { value: 'effects', labelKey: 'adjust.tab.effects' },
    { value: 'output', labelKey: 'adjust.tab.output' },
] as const satisfies readonly { value: AdjustmentTab; labelKey: ScanCropperMessageKey }[]

const LIGHT_CONTROLS = [
    { key: 'exposure', labelKey: 'adjust.exposure', min: -2, max: 2, step: 0.05 },
    { key: 'contrast', labelKey: 'adjust.contrast', min: -100, max: 100, step: 1 },
    { key: 'highlights', labelKey: 'adjust.highlights', min: -100, max: 100, step: 1 },
    { key: 'shadows', labelKey: 'adjust.shadows', min: -100, max: 100, step: 1 },
    { key: 'whites', labelKey: 'adjust.whites', min: -100, max: 100, step: 1 },
    { key: 'blacks', labelKey: 'adjust.blacks', min: -100, max: 100, step: 1 },
    { key: 'brightness', labelKey: 'adjust.brightness', min: -100, max: 100, step: 1 },
    { key: 'gamma', labelKey: 'adjust.gamma', min: 0.5, max: 2, step: 0.05 },
] as const satisfies readonly AdjustmentControl[]

const COLOR_CONTROLS = [
    { key: 'temperature', labelKey: 'adjust.temperature', min: -100, max: 100, step: 1 },
    { key: 'tint', labelKey: 'adjust.tint', min: -100, max: 100, step: 1 },
    { key: 'vibrance', labelKey: 'adjust.vibrance', min: -100, max: 100, step: 1 },
    { key: 'saturation', labelKey: 'adjust.saturation', min: -100, max: 100, step: 1 },
    { key: 'hue', labelKey: 'adjust.hue', min: -180, max: 180, step: 1 },
] as const satisfies readonly AdjustmentControl[]

const DETAIL_CONTROLS = [
    { key: 'sharpen', labelKey: 'adjust.sharpen', min: 0, max: 100, step: 1 },
    { key: 'clarity', labelKey: 'adjust.clarity', min: 0, max: 100, step: 1 },
] as const satisfies readonly AdjustmentControl[]

const EFFECT_CONTROLS = [
    { key: 'vignette', labelKey: 'adjust.vignette', min: -100, max: 100, step: 1 },
    { key: 'grain', labelKey: 'adjust.grain', min: 0, max: 100, step: 1 },
    { key: 'fade', labelKey: 'adjust.fade', min: 0, max: 100, step: 1 },
] as const satisfies readonly AdjustmentControl[]

export const ADJUSTMENT_CONTROLS: Record<AdjustmentControlTab, readonly AdjustmentControl[]> = {
    light: LIGHT_CONTROLS,
    color: COLOR_CONTROLS,
    detail: DETAIL_CONTROLS,
    effects: EFFECT_CONTROLS,
}

const formatWithSign = (value: number, text: string) => (value > 0 ? `+${text}` : text)

export const formatSigned = (value: number) => formatWithSign(value, `${Math.round(value)}`)

export const formatAdjustmentValue = (key: keyof ColorAdjustments, value: number) => {
    if (key === 'exposure') return formatWithSign(value, value.toFixed(2))
    if (key === 'gamma') return value.toFixed(2)
    if (key === 'hue') return `${formatSigned(value)}°`

    return formatSigned(value)
}
