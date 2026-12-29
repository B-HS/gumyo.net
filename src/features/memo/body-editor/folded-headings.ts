import type { Node } from '@tiptap/pm/model'
import { type EditorState, Plugin, PluginKey, TextSelection } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

type FoldState = { foldedIds: ReadonlySet<string>; decorations: DecorationSet }

const HEADING = 'heading'
const FOLDED_CLASS = 'is-folded'
const HIDDEN_CLASS = 'is-under-folded'

const foldKey = new PluginKey<FoldState>('foldedHeadings')

/** The blocks from a heading to the next one of its level or above it, at the top of the memo. */
const findSection = (doc: Node, headingIndex: number) => {
    const level = Number(doc.child(headingIndex).attrs.level)
    const indexes = Array.from({ length: doc.childCount - headingIndex - 1 }, (_, offset) => headingIndex + 1 + offset)
    const end = indexes.find((index) => doc.child(index).type.name === HEADING && Number(doc.child(index).attrs.level) <= level)
    return { first: headingIndex + 1, end: end ?? doc.childCount }
}

const createDecorations = (doc: Node, foldedIds: ReadonlySet<string>) => {
    if (foldedIds.size === 0) return DecorationSet.empty
    const decorations: Decoration[] = []
    const progress = { hiddenUntil: 0 }
    doc.forEach((node, pos, index) => {
        if (index < progress.hiddenUntil) decorations.push(Decoration.node(pos, pos + node.nodeSize, { class: HIDDEN_CLASS }))
        if (node.type.name !== HEADING || !foldedIds.has(String(node.attrs.id))) return
        decorations.push(Decoration.node(pos, pos + node.nodeSize, { class: FOLDED_CLASS }, { isFolded: true }))
        progress.hiddenUntil = Math.max(progress.hiddenUntil, findSection(doc, index).end)
    })
    return DecorationSet.create(doc, decorations)
}

export const isFoldedDecoration = ({ spec }: Decoration) => spec.isFolded === true

export const createFoldPlugin = (initialIds: readonly string[], onChange: (foldedIds: readonly string[]) => void) =>
    new Plugin<FoldState>({
        key: foldKey,
        state: {
            init: (_config, { doc }) => {
                const foldedIds = new Set(initialIds)
                return { foldedIds, decorations: createDecorations(doc, foldedIds) }
            },
            apply: (transaction, state) => {
                const toggledId: unknown = transaction.getMeta(foldKey)
                if (typeof toggledId === 'string') {
                    const foldedIds = state.foldedIds.symmetricDifference(new Set([toggledId]))
                    return { foldedIds, decorations: createDecorations(transaction.doc, foldedIds) }
                }
                return transaction.docChanged ? { ...state, decorations: createDecorations(transaction.doc, state.foldedIds) } : state
            },
        },
        view: () => ({
            update: ({ state }, previous) => {
                const foldedIds = foldKey.getState(state)?.foldedIds
                if (foldedIds !== undefined && foldedIds !== foldKey.getState(previous)?.foldedIds) onChange([...foldedIds])
            },
        }),
        props: { decorations: (state) => foldKey.getState(state)?.decorations },
    })

/** Hides or shows what is below a heading on this device. A cursor in there goes to the end of the heading. */
export const createFoldToggle = (state: EditorState, headingPos: number) => {
    const heading = state.doc.nodeAt(headingPos)
    if (heading === null || typeof heading.attrs.id !== 'string') return null

    const { tr, doc, selection } = state
    const headingIndex = doc.resolve(headingPos).index()
    const section = findSection(doc, headingIndex)
    const cursorIndex = selection.$from.index(0)
    if (cursorIndex >= section.first && cursorIndex < section.end) tr.setSelection(TextSelection.create(doc, headingPos + heading.nodeSize - 1))
    return tr.setMeta(foldKey, heading.attrs.id)
}
