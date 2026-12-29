import { combineTransactionSteps, Extension, getChangedRanges } from '@tiptap/core'
import { isChangeOrigin } from '@tiptap/extension-collaboration'
import { Plugin } from '@tiptap/pm/state'

const ID = 'id'

/** Gives an id to every new block. Links, the history and other programs point to blocks by it. A block that came from another device has its own. */
export const BlockIds = Extension.create({
    name: 'blockIds',
    addProseMirrorPlugins: () => [
        new Plugin({
            appendTransaction: (transactions, oldState, { doc, tr }) => {
                const isWritten = transactions.some(({ docChanged }) => docChanged)
                if (!isWritten || transactions.some(isChangeOrigin)) return null

                const transform = combineTransactionSteps(oldState.doc, [...transactions])
                getChangedRanges(transform).forEach(({ newRange: { from, to } }) =>
                    doc.nodesBetween(from, Math.min(to, doc.content.size), ({ attrs }, pos) => {
                        if (ID in attrs && attrs[ID] === null) tr.setNodeAttribute(pos, ID, crypto.randomUUID())
                    }),
                )
                return tr.docChanged ? tr : null
            },
        }),
    ],
})
