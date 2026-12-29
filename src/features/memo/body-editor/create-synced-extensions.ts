import { type AnyExtension, Extension, Node } from '@tiptap/core'
import { isChangeOrigin } from '@tiptap/extension-collaboration'
import { Plugin } from '@tiptap/pm/state'
import { SYNCED_BLOCK } from '@entities/memo/body/synced-block'
import { createFoldExtension } from '@features/memo/body-editor/fold-extension'
import { createViewedExtensions } from '@features/memo/body-editor/create-viewed-extensions'

const STARTER_KIT = 'starterKit'

/** Leaves a line to write in when everything was removed. */
const KeptLine = Extension.create({
    name: 'keptLine',
    addProseMirrorPlugins: () => [
        new Plugin({
            appendTransaction: (transactions, _oldState, { doc, schema, tr }) =>
                doc.childCount > 0 || !transactions.some((transaction) => transaction.docChanged && !isChangeOrigin(transaction))
                    ? null
                    : tr.insert(0, schema.nodes.paragraph!.create()),
        }),
    ],
})

/** The schema of a body with a synced block at its top, as its shared part has that name. */
const putOnTop = (extension: AnyExtension) => {
    if (extension.name === STARTER_KIT) return extension.configure({ document: false })
    return extension instanceof Node && extension.name === SYNCED_BLOCK ? extension.extend({ topNode: true }) : extension
}

/** What an editor needs that shows only the content of a synced block. */
export const createSyncedExtensions = (t: Parameters<typeof createViewedExtensions>[0]) => [
    ...createViewedExtensions(t).map(putOnTop),
    createFoldExtension({ isRemembered: false }),
    KeptLine,
]
