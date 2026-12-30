import type { Editor } from '@tiptap/core'
import { Fragment, type Node } from '@tiptap/pm/model'
import { type EditorState, TextSelection } from '@tiptap/pm/state'
import { CellSelection, columnIsHeader, isInTable, moveTableColumn, moveTableRow, rowIsHeader, selectedRect } from '@tiptap/pm/tables'
import { findSelectedGroup } from '@features/memo/body-editor/block-group'

export type TableLine = 'row' | 'column'

const TAB = '\t'
const SEPARATORS = [/\t/, /\s*\|\s*/, /\s*,\s*/] as const
const OUTER_BARS = /^\s*\|\s*|\s*\|\s*$/g
const PARAGRAPH = 'paragraph'

/** The table of the cursor, and the rows and columns that are chosen there. */
export const readTable = (state: EditorState) => {
    if (!isInTable(state)) return null
    const { map, table, tableStart, top, left } = selectedRect(state)
    return {
        map,
        tableStart,
        row: { index: top, count: map.height, hasHeader: rowIsHeader(map, table, 0) },
        column: { index: left, count: map.width, hasHeader: columnIsHeader(map, table, 0) },
    }
}

export type TablePlace = NonNullable<ReturnType<typeof readTable>>

/** The names of a table stay where they are, so nothing goes past them. */
export const canMoveLine = ({ row, column }: TablePlace, line: TableLine, from: number, to: number) => {
    const { count, hasHeader } = line === 'row' ? row : column
    const first = hasHeader ? 1 : 0
    return from !== to && [from, to].every((index) => index >= first && index < count)
}

/** Moves a row or a column of the table of the cursor. */
export const moveLine = ({ state, view }: Editor, line: TableLine, from: number, to: number) => {
    const place = readTable(state)
    if (place === null || !canMoveLine(place, line, from, to)) return false
    const move = line === 'row' ? moveTableRow : moveTableColumn
    return move({ from, to })(state, view.dispatch)
}

/** Chooses all cells of a row or a column. */
export const chooseLine = ({ state, view }: Editor, line: TableLine, index: number) => {
    const place = readTable(state)
    if (place === null) return
    const { map, tableStart } = place
    const pos = map.map[line === 'row' ? index * map.width : index]
    if (pos === undefined) return
    const $cell = state.doc.resolve(tableStart + pos)
    view.dispatch(state.tr.setSelection(line === 'row' ? CellSelection.rowSelection($cell) : CellSelection.colSelection($cell)))
}

const joinInline = (blocks: readonly Node[], separator: string) =>
    blocks.reduce((line, block, index) => {
        const before = index === 0 ? line : line.append(Fragment.from(block.type.schema.text(separator)))
        return before.append(block.content)
    }, Fragment.empty)

const listTextblocks = (node: Node) => {
    const blocks: Node[] = []
    node.descendants((child) => {
        if (child.isTextblock) blocks.push(child)
        return !child.isTextblock
    })
    return blocks
}

/** Writes every row as a line, with tabs between its cells. */
export const turnTableIntoText = ({ state, view }: Editor) => {
    const place = readTable(state)
    if (place === null) return false
    const { schema } = state
    const from = place.tableStart - 1
    const table = state.doc.nodeAt(from)
    if (table === null) return false
    const lines = table.children.map((row) => {
        const cells = row.children.map((cell) => schema.nodes[PARAGRAPH]!.create(null, joinInline(listTextblocks(cell), ' ')))
        return schema.nodes[PARAGRAPH]!.create(null, joinInline(cells, TAB))
    })
    const tr = state.tr.replaceWith(from, from + table.nodeSize, lines)
    view.dispatch(tr.setSelection(TextSelection.create(tr.doc, from + 1)).scrollIntoView())
    view.focus()
    return true
}

/** Lines of text next to each other that are chosen, which a table can be made of. */
const readLines = (state: EditorState) => {
    if (isInTable(state)) return null
    const group = findSelectedGroup(state)
    const lines = group.map((pos) => state.doc.nodeAt(pos))
    const [first] = group
    const isText = lines.every((line) => line?.type.name === PARAGRAPH)
    return first === undefined || !isText || group.length < 2 ? null : { from: first, lines: lines.filter((line) => line !== null) }
}

export const canTurnIntoTable = (state: EditorState) => readLines(state) !== null

const cutLine = (line: Node, separator: RegExp | undefined) => {
    const text = line.textBetween(0, line.content.size, undefined, '\uFFFC')
    if (separator === undefined) return [line.content]
    const cuts = [...text.matchAll(new RegExp(separator, 'g'))]
    const starts = [0, ...cuts.map(({ 0: found, index }) => index + found.length)]
    return starts.map((start, index) => line.content.cut(start, cuts[index]?.index ?? text.length))
}

/** Makes a table of the chosen lines. Tabs, bars or commas that every line has divide the cells. */
export const turnTextIntoTable = ({ state, view }: Editor) => {
    const found = readLines(state)
    if (found === null) return false
    const { table: tableType, tableRow, tableCell, paragraph } = state.schema.nodes
    if (tableType === undefined || tableRow === undefined || tableCell === undefined || paragraph === undefined) return false

    const separator = SEPARATORS.find((pattern) => found.lines.every(({ textContent }) => pattern.test(textContent.replaceAll(OUTER_BARS, ''))))
    const rows = found.lines.map((line) => cutLine(line, separator))
    const width = Math.max(...rows.map(({ length }) => length))
    const table = tableType.create(
        null,
        rows.map((cells) =>
            tableRow.create(
                null,
                Array.from({ length: width }, (_, index) => tableCell.create(null, paragraph.create(null, cells[index]))),
            ),
        ),
    )
    const size = found.lines.reduce((sum, { nodeSize }) => sum + nodeSize, 0)
    const tr = state.tr.replaceWith(found.from, found.from + size, table)
    view.dispatch(tr.setSelection(TextSelection.near(tr.doc.resolve(found.from + 3))).scrollIntoView())
    view.focus()
    return true
}
