const INITIALS_MAX_LENGTH = 2
const WHITESPACE = /\s+/

export const getInitials = (name: string) =>
    name
        .trim()
        .split(WHITESPACE)
        .slice(0, INITIALS_MAX_LENGTH)
        .map((word) => Array.from(word).slice(0, 1).join(''))
        .join('')
        .toUpperCase()
