const COORDINATE_DIGITS = 6
const WHITESPACE = /\s/

export const findMatchingParen = (source: string, openIndex: number) => {
    let depth = 0
    let isInsideString = false
    for (let index = openIndex; index < source.length; index++) {
        const character = source[index]
        if (isInsideString) {
            if (character === '\\') {
                index++
                continue
            }
            if (character === '"') isInsideString = false
            continue
        }
        if (character === '"') {
            isInsideString = true
            continue
        }
        if (character === '(') depth++
        else if (character === ')') {
            depth--
            if (depth === 0) return index
        }
    }
    return -1
}

export const replaceNodes = (source: string, name: string, replace: (node: string) => string) => {
    const opening = `(${name}`
    let result = ''
    let cursor = 0
    while (true) {
        const openIndex = source.indexOf(opening, cursor)
        if (openIndex === -1) return result + source.slice(cursor)
        const nameEnd = openIndex + opening.length
        if (!WHITESPACE.test(source.charAt(nameEnd))) {
            result += source.slice(cursor, nameEnd)
            cursor = nameEnd
            continue
        }
        const closeIndex = findMatchingParen(source, openIndex)
        if (closeIndex === -1) throw new Error(`Unbalanced parentheses in a "${name}" node`)
        result += source.slice(cursor, openIndex) + replace(source.slice(openIndex, closeIndex + 1))
        cursor = closeIndex + 1
    }
}

export const escapeString = (value: string) => value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')

export const formatNumber = (value: number) => {
    const rounded = Number(value.toFixed(COORDINATE_DIGITS))
    return Object.is(rounded, -0) ? '0' : String(rounded)
}

export const createUuidFactory = () => {
    let counter = 0
    return () => `00000000-0000-4000-8000-${String(counter++).padStart(12, '0')}`
}
