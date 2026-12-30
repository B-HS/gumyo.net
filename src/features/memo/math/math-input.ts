import { Extension, InputRule } from '@tiptap/core'

/** Two dollars on each side, so that prices stay as they are. */
const MATH_PATTERN = /\$\$([^$\n]+)\$\$$/

/** Makes a formula of `$$x$$` between the letters of a line. */
export const MathInput = Extension.create({
    name: 'mathInput',
    addInputRules: () => [
        new InputRule({
            find: MATH_PATTERN,
            handler: ({ chain, range, match }) => {
                const latex = (match[1] ?? '').trim()
                if (latex === '') return null
                chain().insertContentAt(range, { type: 'inlineMath', attrs: { latex } }).run()
                return undefined
            },
        }),
    ],
})
