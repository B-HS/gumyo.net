const isBlank = (value: string | null | undefined) => value === null || value === undefined || value.trim() === ''

const emptyToNull = (value: string | null) => (isBlank(value) ? null : value)

const emptyToUndefined = (value: string | null | undefined) => (isBlank(value) ? undefined : value)

const emptyToNullNumber = (value: string | number | null | undefined) => {
    const text = String(value ?? '').trim()
    return text === '' ? null : Number(text)
}

export const EMPTY_TO_NULL = { setValueAs: emptyToNull }

export const EMPTY_TO_NULL_NUMBER = { setValueAs: emptyToNullNumber }

export const EMPTY_TO_UNDEFINED = { setValueAs: emptyToUndefined }

export const FORM_TEXTAREA_CLASS = 'min-h-16'

export const FORM_GRID_CLASS = 'grid gap-3 sm:grid-cols-2'

export const FORM_SECTION_CONTENT_CLASS = 'gap-4 px-3.5 py-4'
