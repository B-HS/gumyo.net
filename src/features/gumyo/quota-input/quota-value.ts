import { BYTES_PER_GIGABYTE, BYTES_PER_MEGABYTE } from '@shared/constants/file-size'

export const QUOTA_UNITS = ['MB', 'GB'] as const

export type QuotaUnit = (typeof QUOTA_UNITS)[number]

export type QuotaValue = { amount: string; unit: QuotaUnit }

const BYTES_BY_UNIT = { MB: BYTES_PER_MEGABYTE, GB: BYTES_PER_GIGABYTE } as const satisfies Record<QuotaUnit, number>
const DECIMAL_PATTERN = /^-?(\d+(\.\d*)?|\.\d+)$/
const SHORT_FRACTION_DIGITS = 3
const EXACT_FRACTION_DIGITS = 20
const TRAILING_ZEROS = /0+$/

const reject = (message: string) => ({ bytes: null, message })

/** Reads the typed quota as whole bytes. A value that must not be saved has no `bytes`, and `message` says why. */
export const readQuota = ({ amount, unit }: QuotaValue) => {
    const text = amount.trim()
    if (text === '') return reject('저장 한도를 입력하세요.')
    if (!DECIMAL_PATTERN.test(text)) return reject('숫자로 입력하세요.')

    const exactBytes = Number(text) * BYTES_BY_UNIT[unit]
    if (exactBytes < 0) return reject('0 이상으로 입력하세요.')
    if (exactBytes > 0 && exactBytes < 1) return reject('1바이트보다 작은 값은 저장할 수 없습니다.')

    const bytes = Math.round(exactBytes)
    return Number.isSafeInteger(bytes) ? { bytes, message: null } : reject('너무 큰 값입니다.')
}

/** Shows bytes in the largest unit with a short number. The result always reads back as the same bytes. */
export const toQuotaValue = (bytes: number): QuotaValue => {
    const units = bytes < BYTES_PER_GIGABYTE ? (['MB'] as const) : (['GB', 'MB'] as const)
    const short = units
        .map((unit) => ({ amount: String(Number((bytes / BYTES_BY_UNIT[unit]).toFixed(SHORT_FRACTION_DIGITS))), unit }))
        .find((value) => readQuota(value).bytes === bytes)

    return short ?? { amount: (bytes / BYTES_PER_MEGABYTE).toFixed(EXACT_FRACTION_DIGITS).replace(TRAILING_ZEROS, ''), unit: 'MB' }
}
