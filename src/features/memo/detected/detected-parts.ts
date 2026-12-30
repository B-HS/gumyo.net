import { type Editor, Extension } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import { type EditorState, Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { type Detected, findDetected } from '@features/memo/detected/find-detected'

type DetectedState = { decorations: DecorationSet; opened: Detected | null }

const detectedKey = new PluginKey<DetectedState>('detectedParts')
const OBJECT_CHARACTER = '\uFFFC'
const PLAIN_MARKS: readonly string[] = ['link', 'code']

const isPlain = (line: Node, { from, to }: Detected) => {
    const place = { isPlain: true }
    line.nodesBetween(from, to, ({ marks }) => {
        place.isPlain &&= marks.every(({ type }) => !PLAIN_MARKS.includes(type.name))
    })
    return place.isPlain
}

/** A line stays the same object until it changes, so that only the written one is read again. */
const foundInLine = new WeakMap<Node, readonly Detected[]>()

const findInLine = (line: Node) => {
    const known = foundInLine.get(line)
    if (known !== undefined) return known
    const found = findDetected(line.textBetween(0, line.content.size, undefined, OBJECT_CHARACTER)).filter((part) => isPlain(line, part))
    foundInLine.set(line, found)
    return found
}

const listDetected = (doc: Node) => {
    const parts: Detected[] = []
    doc.descendants((node, pos) => {
        if (!node.isTextblock) return true
        if (node.type.spec.code !== true)
            parts.push(...findInLine(node).map((part) => ({ ...part, from: part.from + pos + 1, to: part.to + pos + 1 })))
        return false
    })
    return parts
}

const createDecorations = (doc: Node) =>
    DecorationSet.create(
        doc,
        listDetected(doc).map((part) => Decoration.inline(part.from, part.to, { class: 'memo-detected' }, { part })),
    )

const findAt = ({ decorations }: DetectedState, pos: number): Detected | null => {
    const [decoration] = decorations.find(pos, pos)
    return decoration === undefined ? null : { ...decoration.spec.part, from: decoration.from, to: decoration.to }
}

/** Marks the dates and phone numbers of a text without changing it, and knows the one that was pressed. */
export const DetectedParts = Extension.create({
    name: 'detectedParts',
    addProseMirrorPlugins: () => [
        new Plugin<DetectedState>({
            key: detectedKey,
            state: {
                init: (_config, { doc }) => ({ decorations: createDecorations(doc), opened: null }),
                apply: (transaction, state) => {
                    const opened: Detected | null | undefined = transaction.getMeta(detectedKey)
                    if (transaction.docChanged) return { decorations: createDecorations(transaction.doc), opened: null }
                    if (opened !== undefined) return { ...state, opened }
                    return transaction.selectionSet && state.opened !== null ? { ...state, opened: null } : state
                },
            },
            props: {
                decorations: (state) => detectedKey.getState(state)?.decorations,
                handleClick: ({ state, dispatch }, pos, { button }) => {
                    const plugin = detectedKey.getState(state)
                    const part = plugin === undefined || button !== 0 ? null : findAt(plugin, pos)
                    if (part !== null) dispatch(state.tr.setMeta(detectedKey, part))
                    return false
                },
            },
        }),
    ],
})

export const readOpenedPart = (state: EditorState) => detectedKey.getState(state)?.opened ?? null

export const closeDetected = ({ state, view, isDestroyed }: Editor) => {
    if (!isDestroyed && readOpenedPart(state) !== null) view.dispatch(state.tr.setMeta(detectedKey, null))
}
