import { type Editor, Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { toggleItem } from '@features/memo/body-editor/checklists'

const orderKey = new PluginKey<boolean>('checklistOrder')

/** Knows whether a checked item goes to the end of its list. */
export const ChecklistOrder = Extension.create({
    name: 'checklistOrder',
    addProseMirrorPlugins: () => [
        new Plugin<boolean>({
            key: orderKey,
            state: {
                init: () => false,
                apply: (transaction, isSorted) => {
                    const next: unknown = transaction.getMeta(orderKey)
                    return typeof next === 'boolean' ? next : isSorted
                },
            },
        }),
    ],
})

export const sortChecklists = ({ state, view }: Editor, isSorted: boolean) => {
    if (orderKey.getState(state) !== isSorted) view.dispatch(state.tr.setMeta(orderKey, isSorted))
}

export const pressCheckbox = ({ state, view }: Editor, pos: number) => view.dispatch(toggleItem(state, pos, orderKey.getState(state) === true))
