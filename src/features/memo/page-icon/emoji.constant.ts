type EmojiRange = readonly [from: number, to: number]

const listEmoji = (ranges: readonly EmojiRange[]) =>
    ranges.flatMap(([from, to]) => Array.from({ length: to - from + 1 }, (_, index) => String.fromCodePoint(from + index)))

/** Emoji that show in color by themselves, by their places in Unicode. Any other can be typed. */
export const EMOJI_GROUPS = {
    objects: listEmoji([
        [0x1f4a1, 0x1f4a1],
        [0x1f4bb, 0x1f4dd],
        [0x1f4e3, 0x1f4e9],
        [0x1f4f0, 0x1f4f2],
        [0x1f4f7, 0x1f4fb],
        [0x1f511, 0x1f517],
        [0x1f525, 0x1f52e],
    ]),
    faces: listEmoji([[0x1f600, 0x1f64f]]),
    nature: listEmoji([
        [0x1f400, 0x1f43e],
        [0x1f330, 0x1f335],
        [0x1f337, 0x1f343],
    ]),
    food: listEmoji([
        [0x1f345, 0x1f37c],
        [0x1f950, 0x1f96f],
    ]),
    activities: listEmoji([
        [0x1f380, 0x1f393],
        [0x1f3a0, 0x1f3c6],
    ]),
    places: listEmoji([
        [0x1f3e0, 0x1f3f0],
        [0x1f680, 0x1f6a5],
    ]),
} as const
