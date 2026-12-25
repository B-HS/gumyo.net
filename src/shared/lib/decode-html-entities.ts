const ENTITY_PATTERN = /&(?:(amp|lt|gt|quot|apos|nbsp)|#(\d+)|#[xX]([\da-fA-F]+));/g
const MAX_CODE_POINT = 0x10ffff
const SURROGATE_START = 0xd800
const SURROGATE_END = 0xdfff
const DECIMAL_RADIX = 10
const HEX_RADIX = 16

const NAMED_ENTITY = new Map([
    ['amp', '&'],
    ['lt', '<'],
    ['gt', '>'],
    ['quot', '"'],
    ['apos', "'"],
    ['nbsp', ' '],
])

const isCharacter = (codePoint: number) => codePoint > 0 && codePoint <= MAX_CODE_POINT && (codePoint < SURROGATE_START || codePoint > SURROGATE_END)

/** Decodes character references in a single pass. Unknown names and numbers that are not characters stay as written. */
export const decodeHtmlEntities = (text: string) =>
    text.replace(ENTITY_PATTERN, (reference: string, name?: string, decimal?: string, hex?: string) => {
        if (name !== undefined) return NAMED_ENTITY.get(name) ?? reference

        const codePoint = decimal === undefined ? Number.parseInt(hex ?? '', HEX_RADIX) : Number.parseInt(decimal, DECIMAL_RADIX)
        return isCharacter(codePoint) ? String.fromCodePoint(codePoint) : reference
    })
