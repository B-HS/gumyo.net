const TAG_PATTERN = /^[\p{L}\p{N}_/-]*\p{L}[\p{L}\p{N}_/-]*$/u

/** Longest name that the hub takes. */
export const TAG_NAME_MAX_LENGTH = 100

/** Whether a word can be a tag, as the hub decides it. Numbers after `#` usually mean something else. */
export const isTagName = (name: string) => name.length <= TAG_NAME_MAX_LENGTH && TAG_PATTERN.test(name)

export const isSameTag = (left: string, right: string) => left.toLowerCase() === right.toLowerCase()

export const hasTag = (tags: readonly string[], name: string) => tags.some((tag) => isSameTag(tag, name))
