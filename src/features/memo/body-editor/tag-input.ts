import { type ChainedCommands, Extension, InputRule, type Range } from '@tiptap/core'
import { isTagName } from '@entities/memo/tag/tag-name'
import { readWritingChoices } from '@features/memo/body-editor/writing-choices'

const TAG_PATTERN = /(?:^|\s)#([\p{L}\p{N}_/-]{1,100})\s$/u

/** Puts a tag in the place of what was typed, and a space behind it to go on with. */
export const insertTag = (chain: ChainedCommands, name: string, range: Range) =>
    chain.insertContentAt(range, [
        { type: 'tag', attrs: { name } },
        { type: 'text', text: ' ' },
    ])

/** Makes a tag of `#word` when a space follows, unless the user wants none. The menu of tags still makes them. */
export const TagInput = Extension.create({
    name: 'tagInput',
    addInputRules() {
        const { editor } = this
        return [
            new InputRule({
                find: TAG_PATTERN,
                handler: ({ chain, range, match: [, name = ''] }) => {
                    if (!isTagName(name) || !readWritingChoices(editor).detectsTags) return null
                    insertTag(chain(), name, { from: range.to - name.length - 1, to: range.to }).run()
                },
            }),
        ]
    },
})
