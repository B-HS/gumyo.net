/** Puts the words of a text on one line, with one space between them. */
export const joinWords = (text: string) => text.split(/\s+/).filter(Boolean).join(' ')
