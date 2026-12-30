/** The first thing that a reader sees as one letter, however many code points an emoji has. */
export const readFirstLetter = (text: string) => [...new Intl.Segmenter().segment(text.trim())][0]?.segment ?? null
