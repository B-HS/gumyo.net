import { type Editor, Extension } from '@tiptap/core'
import type { Slice } from '@tiptap/pm/model'
import { type EditorState, Plugin, PluginKey } from '@tiptap/pm/state'
import type { CursorQuery } from '@features/memo/body-editor/cursor-menu'
import { toBodyLink } from '@features/memo/body-schema/body-link'

type PastedAddress = { from: number; to: number; href: string }

const LINK = 'link'
const WEB_ADDRESS = /^https?:\/\/\S+$/i

const addressKey = new PluginKey<PastedAddress | null>('pastedAddress')

const readAddress = (text: string) => {
    const address = text.trim()
    return WEB_ADDRESS.test(address) ? toBodyLink(address, window.location.origin) : null
}

const readText = (event: ClipboardEvent, slice: Slice) =>
    event.clipboardData?.getData('text/plain') || slice.content.textBetween(0, slice.content.size)

/** Remembers an address that was just pasted by itself, until the user goes on writing. */
export const PastedAddresses = Extension.create({
    name: 'pastedAddresses',
    /** Before the links take an address over. */
    priority: 1100,
    addProseMirrorPlugins: () => [
        new Plugin<PastedAddress | null>({
            key: addressKey,
            state: {
                init: () => null,
                apply: (transaction, address) => {
                    const next: PastedAddress | null | undefined = transaction.getMeta(addressKey)
                    if (next !== undefined) return next
                    const isOwnChange = transaction.docChanged && transaction.getMeta('appendedTransaction') === undefined
                    return address === null || isOwnChange || transaction.selection.from !== address.to ? null : address
                },
            },
            props: {
                handlePaste: ({ state, dispatch, editable }, event, slice) => {
                    const { $from, empty, from } = state.selection
                    const href = readAddress(readText(event, slice))
                    const isCode = $from.parent.type.spec.code === true || $from.marks().some(({ type }) => type.name === 'code')
                    if (!editable || !empty || href === null || isCode || !$from.parent.inlineContent) return false
                    const link = state.schema.marks[LINK]!.create({ href })
                    const tr = state.tr.replaceSelectionWith(
                        state.schema.text(href, [...$from.marks().filter(({ type }) => type.name !== LINK), link]),
                        false,
                    )
                    const address: PastedAddress = { from, to: from + href.length, href }
                    dispatch(tr.removeStoredMark(link).setMeta(addressKey, address).scrollIntoView())
                    return true
                },
            },
        }),
    ],
})

export const readPastedAddress = (state: EditorState) => addressKey.getState(state) ?? null

/** The address as the menu at the cursor takes it. */
export const readAddressQuery = (state: EditorState): CursorQuery | null => {
    const address = readPastedAddress(state)
    return address === null ? null : { text: '', from: address.from, to: address.to }
}

export const forgetAddress = ({ state, view }: Editor) => view.dispatch(state.tr.setMeta(addressKey, null))
