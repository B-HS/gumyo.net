type OgTextFamily = 'sans' | 'mono'

const SANS_ASCII_ADVANCE_GROUPS = [
    { advanceEm: 0.24, characters: ' ' },
    { advanceEm: 0.26, characters: `'ijlI.:;,!` },
    { advanceEm: 0.37, characters: '|f/\\t()[]{}"r' },
    { advanceEm: 0.46, characters: '-_1^`' },
    { advanceEm: 0.55, characters: '*?sJzxLkavycF7e' },
    { advanceEm: 0.62, characters: 'EounhgpqbdP$SRZ#023456789&+<=>~BT' },
    { advanceEm: 0.71, characters: 'KXYAVDUNCHGOQ' },
    { advanceEm: 0.87, characters: 'wmM@%W' },
] as const

const SANS_ASCII_ADVANCE_EM = new Map(
    SANS_ASCII_ADVANCE_GROUPS.flatMap(({ advanceEm, characters }) => [...characters].map((character) => [character, advanceEm] as const)),
)

const LATIN_ADVANCE_EM = 0.62
const WIDE_ADVANCE_EM = 0.87
const FULL_WIDTH_ADVANCE_EM = 1
const MONO_ADVANCE_EM = 0.6
const LATIN_EXTENDED_END = 0x24f
const FULL_WIDTH_PATTERN = /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\u{ff01}-\u{ff60}]/u

const isLatinCharacter = (character: string) => (character.codePointAt(0) ?? 0) <= LATIN_EXTENDED_END

const measureCharacterEm = (character: string, family: OgTextFamily, monoAdvanceEm: number) => {
    if (!isLatinCharacter(character)) return FULL_WIDTH_PATTERN.test(character) ? FULL_WIDTH_ADVANCE_EM : WIDE_ADVANCE_EM
    if (family === 'mono') return monoAdvanceEm

    return SANS_ASCII_ADVANCE_EM.get(character) ?? LATIN_ADVANCE_EM
}

export const measureOgTextEm = (text: string, family: OgTextFamily, letterSpacingEm = 0, monoAdvanceEm = MONO_ADVANCE_EM) =>
    [...text].reduce((width, character) => width + measureCharacterEm(character, family, monoAdvanceEm) + letterSpacingEm, 0)
