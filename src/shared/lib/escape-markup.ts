const SPECIAL_CHARACTER_PATTERN = /[&<>"']/g

const ESCAPED_CHARACTER = new Map([
    ['&', '&amp;'],
    ['<', '&lt;'],
    ['>', '&gt;'],
    ['"', '&quot;'],
    ["'", '&#39;'],
])

export const escapeMarkup = (value: string) => value.replace(SPECIAL_CHARACTER_PATTERN, (character) => ESCAPED_CHARACTER.get(character) ?? character)
