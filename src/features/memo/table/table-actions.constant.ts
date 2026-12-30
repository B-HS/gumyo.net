import type { ChainedCommands } from '@tiptap/core'

export const TABLE_ACTIONS = [
    { id: 'rowBefore', line: 'row', apply: (chain: ChainedCommands) => chain.addRowBefore() },
    { id: 'rowAfter', line: 'row', apply: (chain: ChainedCommands) => chain.addRowAfter() },
    { id: 'columnBefore', line: 'column', apply: (chain: ChainedCommands) => chain.addColumnBefore() },
    { id: 'columnAfter', line: 'column', apply: (chain: ChainedCommands) => chain.addColumnAfter() },
    { id: 'headerRow', line: null, apply: (chain: ChainedCommands) => chain.toggleHeaderRow() },
    { id: 'headerColumn', line: null, apply: (chain: ChainedCommands) => chain.toggleHeaderColumn() },
    { id: 'mergeOrSplit', line: null, apply: (chain: ChainedCommands) => chain.mergeOrSplit() },
    { id: 'deleteRow', line: 'row', apply: (chain: ChainedCommands) => chain.deleteRow() },
    { id: 'deleteColumn', line: 'column', apply: (chain: ChainedCommands) => chain.deleteColumn() },
    { id: 'deleteTable', line: null, apply: (chain: ChainedCommands) => chain.deleteTable() },
] as const

/** One step for a row or a column. */
export const LINE_MOVES = [
    { id: 'rowUp', line: 'row', step: -1 },
    { id: 'rowDown', line: 'row', step: 1 },
    { id: 'columnLeft', line: 'column', step: -1 },
    { id: 'columnRight', line: 'column', step: 1 },
] as const
