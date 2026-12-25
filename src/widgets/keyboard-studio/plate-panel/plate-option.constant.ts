import type { PlateCutout, PlateStabilizer } from '@entities/keyboard-studio/plate/types'
import type { OptionSelectOption } from '@shared/ui/option-select'

export const CUTOUT_OPTIONS: readonly OptionSelectOption<PlateCutout>[] = [
    { value: 'mx', label: 'MX' },
    { value: 'mx-open', label: 'MX Open' },
    { value: 'alps', label: 'Alps' },
    { value: 'choc', label: 'Choc' },
]

export const STABILIZER_OPTIONS: readonly OptionSelectOption<PlateStabilizer>[] = [
    { value: 'cherry', label: 'Cherry (plate mount)' },
    { value: 'mx-basic', label: 'MX basic' },
    { value: 'mx-bidirectional', label: 'MX bidirectional' },
    { value: 'mx-tight', label: 'MX tight' },
    { value: 'mx-spec', label: 'MX spec' },
    { value: 'mx-spec-narrow', label: 'MX spec narrow' },
    { value: 'none', label: 'None' },
]

export const KERF_FIELD = { min: -0.5, max: 0.5, step: 0.01, fractionDigits: 2, unit: 'mm' } as const
export const SIZE_FIELD = { min: 1, max: 30, step: 0.1, fractionDigits: 1, unit: 'mm' } as const
export const MARGIN_FIELD = { min: 0, max: 20, step: 0.1, fractionDigits: 1, unit: 'mm' } as const
export const RADIUS_FIELD = { min: 0, max: 10, step: 0.1, fractionDigits: 1, unit: 'mm' } as const
export const THICKNESS_FIELD = { min: 0.5, max: 10, step: 0.1, fractionDigits: 1, unit: 'mm' } as const
