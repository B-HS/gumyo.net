export const parensAreBalanced = (document: string) => {
    let depth = 0
    let insideString = false
    for (let index = 0; index < document.length; index++) {
        const character = document[index]
        if (insideString) {
            if (character === '\\') {
                index++
                continue
            }
            if (character === '"') insideString = false
            continue
        }
        if (character === '"') {
            insideString = true
            continue
        }
        if (character === '(') depth++
        else if (character === ')') {
            depth--
            if (depth < 0) return false
        }
    }
    return depth === 0 && !insideString
}

export const findMatchingParen = (source: string, openIndex: number) => {
    let depth = 0
    let insideString = false
    for (let index = openIndex; index < source.length; index++) {
        const character = source[index]
        if (insideString) {
            if (character === '\\') {
                index++
                continue
            }
            if (character === '"') insideString = false
            continue
        }
        if (character === '"') {
            insideString = true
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

export const readFootprintBlock = (document: string, header: string) => {
    const start = document.indexOf(`(footprint "${header}`)
    if (start === -1) return ''
    return document.slice(start, findMatchingParen(document, start) + 1)
}
