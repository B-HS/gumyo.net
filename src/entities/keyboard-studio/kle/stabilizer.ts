import { isEncoderKey } from '@entities/keyboard-studio/kle/encoder'
import { KleKey } from '@entities/keyboard-studio/kle/types'
import { STAB_BASE_OFFSET_MM } from '@entities/keyboard-studio/pcb/constants'

const STABILIZER_SIZES = [
    { sizeU: 8, spacingMm: 66.675 },
    { sizeU: 7, spacingMm: 57.15 },
    { sizeU: 6.5, spacingMm: 52.38 },
    { sizeU: 6.25, spacingMm: 50 },
    { sizeU: 6, spacingMm: 47.625 },
    { sizeU: 4, spacingMm: 28.575 },
    { sizeU: 3, spacingMm: 19.05 },
    { sizeU: 2, spacingMm: STAB_BASE_OFFSET_MM },
]

const findStabilizerSize = (lengthU: number) => STABILIZER_SIZES.find(({ sizeU }) => lengthU >= sizeU)

export const getStabilizer = (key: KleKey) => {
    if (isEncoderKey(key)) return null
    const horizontal = findStabilizerSize(key.width)
    if (horizontal) return { ...horizontal, isVertical: false }
    const vertical = findStabilizerSize(key.height)
    return vertical ? { ...vertical, isVertical: true } : null
}
