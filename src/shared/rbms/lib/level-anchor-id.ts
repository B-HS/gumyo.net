const SAFE_ANCHOR_PATTERN = /^[0-9A-Za-z-]+$/

/** The fragment of a level on the page of its table, such as `lv-12`. A level that is no plain word is named after its place in the table. */
export const getLevelAnchorId = (level: string, index: number) => (SAFE_ANCHOR_PATTERN.test(level) ? `lv-${level}` : `lv-other-${index}`)
