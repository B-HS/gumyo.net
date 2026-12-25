/** Turns every `\n` that was stored as two characters into a line break. */
export const toLineBreaks = (text: string) => text.replaceAll('\\n', '\n')
