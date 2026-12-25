const EMOJI_PATTERN = /\p{Emoji_Presentation}|\p{Extended_Pictographic}|\p{Regional_Indicator}|\u{20E3}/u
const graphemeSegmenter = new Intl.Segmenter('ko', { granularity: 'grapheme' })

export const removeEmoji = (text: string) =>
    Array.from(graphemeSegmenter.segment(text), ({ segment }) => segment)
        .filter((grapheme) => !EMOJI_PATTERN.test(grapheme))
        .join('')
