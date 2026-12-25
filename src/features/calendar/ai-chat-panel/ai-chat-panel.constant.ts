export const AI_PANEL_WIDTH = { MIN: 320, DEFAULT: 400, MAX: 640 } as const

export const AI_PANEL_INLINE_MEDIA_QUERY = '(min-width: 80rem)'

/** Longest question. The hub refuses a message of more than 100,000 characters. */
export const AI_QUESTION_MAX_LENGTH = 100_000
