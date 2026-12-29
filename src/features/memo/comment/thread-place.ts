import type { Editor } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import type { EditorState } from '@tiptap/pm/state'
import { absolutePositionToRelativePosition, relativePositionToAbsolutePosition, ySyncPluginKey } from '@tiptap/y-tiptap'
import * as Y from 'yjs'
import type { MemoThread, ThreadPlace } from '@entities/memo/comment/comment.schema'
import { fromBase64, toBase64 } from '@shared/memo/lib/base64'

/** Where the text stands that a conversation is about. */
export type ThreadRange = { from: number; to: number; isBlock: boolean }

/** The hub takes no longer one. */
const QUOTE_MAX_LENGTH = 1000
const OBJECT_CHARACTER = '\uFFFC'

type Binding = { doc: Y.Doc; type: Y.XmlFragment; mapping: Parameters<typeof absolutePositionToRelativePosition>[2] }

const readBinding = (state: EditorState): Binding | null => ySyncPluginKey.getState(state)?.binding ?? null

const readText = (node: Node, from = 0, to = node.content.size) => node.textBetween(from, to, '\n', OBJECT_CHARACTER)

const resolvePlace = ({ doc, type, mapping }: Binding, place: string) => {
    try {
        return relativePositionToAbsolutePosition(doc, type, Y.decodeRelativePosition(fromBase64(place)), mapping)
    } catch {
        return null
    }
}

const findBlock = (doc: Node, blockId: string) => {
    const found: { pos: number; node: Node }[] = []
    doc.descendants((node, pos) => {
        if (found.length === 0 && node.attrs.id === blockId) found.push({ pos, node })
        return found.length === 0
    })
    return found[0] ?? null
}

/** Looks for the quote in one line of text after another. */
const findQuote = ({ pos, node }: { pos: number; node: Node }, quote: string): ThreadRange | null => {
    if (quote === '') return null
    const lines = [...(node.isTextblock ? [{ node, start: pos + 1 }] : [])]
    node.descendants((child, offset) => {
        if (child.isTextblock) lines.push({ node: child, start: pos + offset + 2 })
        return !child.isTextblock
    })
    const ranges = lines.flatMap(({ node: line, start }) => {
        const index = readText(line).indexOf(quote)
        return index === -1 ? [] : [{ from: start + index, to: start + index + quote.length, isBlock: false }]
    })
    return ranges[0] ?? null
}

/** Finds the text of a conversation again: by its places, then by what it said, then by its block. `null` means that the text is gone, or that the conversation is about the whole page. */
export const findThreadRange = (state: EditorState, { blockId, anchor }: Pick<MemoThread, 'blockId' | 'anchor'>): ThreadRange | null => {
    const { doc } = state
    const binding = readBinding(state)
    if (binding !== null && anchor?.start != null && anchor.end != null) {
        const from = resolvePlace(binding, anchor.start)
        const to = resolvePlace(binding, anchor.end)
        if (from !== null && to !== null && from < to && to <= doc.content.size && readText(doc, from, to).trim() !== '')
            return { from, to, isBlock: false }
    }

    const block = blockId == null ? null : findBlock(doc, blockId)
    if (block === null) return null
    if (anchor != null) return findQuote(block, anchor.quote)
    return { from: block.pos, to: block.pos + block.node.nodeSize, isBlock: true }
}

const findBlockId = ({ doc }: EditorState, pos: number): string | null => {
    const $pos = doc.resolve(pos)
    const nodes = Array.from({ length: $pos.depth }, (_, index) => $pos.node($pos.depth - index))
    const ids: readonly unknown[] = [$pos.nodeAfter?.isBlock === true ? $pos.nodeAfter.attrs.id : null, ...nodes.map(({ attrs }) => attrs.id)]
    return ids.find((id) => typeof id === 'string') ?? null
}

/** Where a conversation about the chosen text or the block of the cursor begins. */
export const readThreadPlace = ({ state }: Pick<Editor, 'state'>): ThreadPlace => {
    const { from, to } = state.selection
    const blockId = findBlockId(state, from)
    const quote = readText(state.doc, from, to).slice(0, QUOTE_MAX_LENGTH).trim()
    if (blockId === null || quote === '') return { blockId, anchor: null }

    const binding = readBinding(state)
    if (binding === null) return { blockId, anchor: { quote } }
    const write = (pos: number) => toBase64(Y.encodeRelativePosition(absolutePositionToRelativePosition(pos, binding.type, binding.mapping)))
    return { blockId, anchor: { quote, start: write(from), end: write(to) } }
}

/** What a block says, for a suggestion to change it. `null` for one that is more than a line of text. */
export const readBlockText = ({ state: { doc } }: Pick<Editor, 'state'>, blockId: string | null) => {
    const node = blockId === null ? undefined : findBlock(doc, blockId)?.node
    return node?.isTextblock === true ? readText(node).replaceAll(OBJECT_CHARACTER, '') : null
}
