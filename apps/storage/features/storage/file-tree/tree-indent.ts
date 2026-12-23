export const TREE_INDENT_PX = 16
export const TREE_BASE_PADDING_PX = 8
export const TREE_FILE_EXTRA_INDENT_PX = 18

export const getTreeIndentPx = (depth: number) => depth * TREE_INDENT_PX + TREE_BASE_PADDING_PX
