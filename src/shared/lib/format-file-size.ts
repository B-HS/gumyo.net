import { BYTES_PER_KILOBYTE } from '@shared/constants/file-size'

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const
const FRACTION_DIGITS = 1

const formatSize = (bytes: number, exponent: number) =>
    exponent === 0 ? String(Math.floor(bytes)) : (bytes / BYTES_PER_KILOBYTE ** exponent).toFixed(FRACTION_DIGITS)

export const formatFileSize = (bytes: number) => {
    if (bytes < 0) return '0 B'

    const fittingExponent = UNITS.findIndex((_, exponent) => Number(formatSize(bytes, exponent)) < BYTES_PER_KILOBYTE)
    const exponent = fittingExponent === -1 ? UNITS.length - 1 : fittingExponent

    return `${formatSize(bytes, exponent)} ${UNITS[exponent]}`
}
