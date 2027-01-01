const TAG_NAME = /^(?=.*[\p{L}_])[\p{L}\p{N}_/-]+/u

const isWordLetter = (letter: string) => /[\p{L}\p{N}]/u.test(letter)

const isSpecial = (letter: string, before: string, after: string, rest: string) => {
    if ('\\`*[]<$'.includes(letter)) return true
    const isInWord = isWordLetter(before) && isWordLetter(after)
    if (letter === '_') return !isInWord
    if (letter === '~') return !isInWord && !(before === ' ' && after === ' ')
    return letter === '#' && /\s/.test(before) && TAG_NAME.test(rest)
}

/** A line that begins like a heading or a list would become one. */
const escapeBeginning = (text: string) => {
    const [word = ''] = text.split(' ', 1)
    if (/^\d+[.)]$/.test(word)) return `${word.slice(0, -1)}\\${text.slice(word.length - 1)}`
    return /^(?:[-+]|>.*|#+|-{3,})$/.test(word) ? `\\${text}` : text
}

/** Puts a backslash before letters that would mean something else otherwise. */
export const escapeMarkdown = (text: string) => {
    const letters = [...text]
    return escapeBeginning(
        letters
            .map((letter, index) => {
                const rest = letter === '#' ? letters.slice(index + 1).join('') : ''
                return isSpecial(letter, letters[index - 1] ?? ' ', letters[index + 1] ?? ' ', rest) ? `\\${letter}` : letter
            })
            .join(''),
    )
}

/** An address with spaces or brackets needs brackets of its own. */
export const writeAddress = (address: string) =>
    /[\s()<>]/.test(address) ? `<${address.replaceAll('<', '%3C').replaceAll('>', '%3E').replaceAll('\n', '')}>` : address
