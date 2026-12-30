import { Extension } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { readCodeLanguage } from '@entities/memo/body/code-language'
import type { highlightCode } from '@features/memo/code/highlight-code'

type Painter = typeof highlightCode

const colorsKey = new PluginKey<DecorationSet>('codeColors')
const CODE_BLOCK = 'codeBlock'

const loaded: { painter: Painter | null } = { painter: null }

const hasCode = (doc: Node) => {
    const found = { isThere: false }
    doc.descendants(({ type, attrs }) => {
        found.isThere ||= type.name === CODE_BLOCK && readCodeLanguage(attrs.language) !== null
        return !found.isThere
    })
    return found.isThere
}

/** A block stays the same object until it changes, so that only the written one is read again. */
const piecesOf = new WeakMap<Node, ReturnType<Painter>>()

const readPieces = (block: Node, painter: Painter) => {
    const known = piecesOf.get(block)
    if (known !== undefined) return known
    const pieces = painter(block.textContent, readCodeLanguage(block.attrs.language))
    piecesOf.set(block, pieces)
    return pieces
}

const createDecorations = (doc: Node) => {
    const { painter } = loaded
    if (painter === null) return DecorationSet.empty
    const decorations: Decoration[] = []
    doc.descendants((node, pos) => {
        if (node.type.name !== CODE_BLOCK) return !node.isTextblock
        const place = { at: pos + 1 }
        readPieces(node, painter).forEach(({ text, kind }) => {
            if (kind !== null) decorations.push(Decoration.inline(place.at, place.at + text.length, { class: kind }))
            place.at += text.length
        })
        return false
    })
    return DecorationSet.create(doc, decorations)
}

/** Colors the words of a code. What knows the languages is loaded with the first code that has one. */
export const CodeColors = Extension.create({
    name: 'codeColors',
    addProseMirrorPlugins: () => [
        new Plugin<DecorationSet>({
            key: colorsKey,
            state: {
                init: (_config, { doc }) => createDecorations(doc),
                apply: (transaction, decorations) =>
                    transaction.docChanged || transaction.getMeta(colorsKey) === true ? createDecorations(transaction.doc) : decorations,
            },
            props: { decorations: (state) => colorsKey.getState(state) },
            view: (view) => {
                const load = async () => {
                    if (loaded.painter !== null || !hasCode(view.state.doc)) return
                    const { highlightCode: painter } = await import('@features/memo/code/highlight-code')
                    loaded.painter = painter
                    if (!view.isDestroyed) view.dispatch(view.state.tr.setMeta(colorsKey, true))
                }
                void load()
                return {
                    update: (_view, previous) => {
                        if (loaded.painter === null && previous.doc !== view.state.doc) void load()
                    },
                }
            },
        }),
    ],
})
