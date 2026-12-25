const LABEL_SYNTAX = /[\\[\]]/g

export const escapeMarkdownLabel = (label: string) => label.replace(LABEL_SYNTAX, '\\$&')
