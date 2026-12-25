const INDENT_PX = 16
const BASE_PADDING_PX = 8
const FILE_EXTRA_INDENT_PX = 18

export const getFolderIndentPx = (depth: number) => depth * INDENT_PX + BASE_PADDING_PX

/** A file has no arrow, so its icon starts where the icon of a folder at the same depth does. */
export const getFileIndentPx = (depth: number) => getFolderIndentPx(depth) + FILE_EXTRA_INDENT_PX
