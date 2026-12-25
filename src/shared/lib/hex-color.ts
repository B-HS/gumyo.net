const HEX_SHORTHAND_PATTERN = /^#([\da-f])([\da-f])([\da-f])$/
const HEX_FULL_PATTERN = /^#[\da-f]{6}$/

export const normalizeHexColor = (raw: string) => {
    const value = raw.trim().toLowerCase()
    const color = value.replace(HEX_SHORTHAND_PATTERN, '#$1$1$2$2$3$3')

    return HEX_FULL_PATTERN.test(color) ? color : null
}
