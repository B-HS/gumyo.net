import { type Editor, Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import type { ShortcutSet } from '@entities/memo/settings/settings.schema'

type WritingChoices = { detectsTags: boolean; shortcuts: ShortcutSet }

const choicesKey = new PluginKey<WritingChoices>('writingChoices')
const DEFAULT: WritingChoices = { detectsTags: true, shortcuts: 'notes' }

/** Knows what the user has chosen about writing, for the keys and marks that depend on it. */
export const WritingChoicesExtension = Extension.create({
    name: 'writingChoices',
    addProseMirrorPlugins: () => [
        new Plugin<WritingChoices>({
            key: choicesKey,
            state: {
                init: () => DEFAULT,
                apply: (transaction, choices) => {
                    const next: WritingChoices | undefined = transaction.getMeta(choicesKey)
                    return next ?? choices
                },
            },
        }),
    ],
})

export const readWritingChoices = ({ state }: Editor) => choicesKey.getState(state) ?? DEFAULT

export const chooseWriting = ({ state, view }: Editor, choices: WritingChoices) => view.dispatch(state.tr.setMeta(choicesKey, choices))
