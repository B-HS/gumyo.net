export const LABEL_SLOT_COUNT = 12

export const parseNumericInput = (raw: string) => {
    const trimmed = raw.trim()
    if (trimmed === '') return null
    const value = Number(trimmed)
    if (!Number.isFinite(value)) return null
    return value
}

export const formatNumeric = (value: number) => (Object.is(value, -0) ? '0' : String(value))

export const setLabelSlot = <TValue>(source: (TValue | null)[], index: number, value: TValue | null) =>
    Array.from({ length: Math.max(LABEL_SLOT_COUNT, source.length) }, (_, slot) => (slot === index ? value : (source[slot] ?? null)))

export const sharedValue = <TValue>(values: TValue[]) => {
    if (values.length === 0) return null
    const first = values[0]
    for (let index = 1; index < values.length; index++) if (values[index] !== first) return null
    return first
}
