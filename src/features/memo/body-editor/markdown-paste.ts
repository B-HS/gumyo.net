import { Extension, type JSONContent } from '@tiptap/core'
import { Fragment, Slice } from '@tiptap/pm/model'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import type { EditorView } from '@tiptap/pm/view'
import type { BodyNode } from '@entities/memo/transfer/body-node'
import { toBodyLink } from '@features/memo/body-schema/body-link'

const HTML = 'text/html'
const PLAIN = 'text/plain'
const SHIFT = 'Shift'
/** The signs of Markdown that nobody writes by chance. */
const SIGNS: readonly RegExp[] = [
    /^#{1,6}[ \t]+\S/m,
    /^[ \t]*[-*+][ \t]+\S/m,
    /^[ \t]*\d{1,3}[.)][ \t]+\S/m,
    /^>[ \t]?\S/m,
    /^```/m,
    /^\|?[ \t]*:?-{3,}:?[ \t]*\|/m,
    /^(?:-{3,}|\*{3,}|_{3,})[ \t]*$/m,
    /\*\*\S(?:[^\n]*?\S)?\*\*/,
    /~~\S(?:[^\n]*?\S)?~~/,
    /(?<!`)`[^`\n]+`(?!`)/,
    /\[[^\]\n]+\]\([^)\s]+\)/,
]

export const looksLikeMarkdown = (text: string) => SIGNS.some((sign) => sign.test(text))

const toContent = ({ type, attrs, content, text, marks }: BodyNode): JSONContent => ({
    type,
    text,
    attrs,
    content: content?.map(toContent),
    marks: marks?.map(({ type: name, href }) => ({ type: name, attrs: href === undefined ? {} : { href } })),
})

const insertText = ({ state, dispatch }: Pick<EditorView, 'state' | 'dispatch'>, slice: Slice) =>
    dispatch(state.tr.replaceSelection(slice).scrollIntoView().setMeta('paste', true))

const insertMarkdown = async (view: EditorView, text: string, plain: Slice) => {
    const resolve = (address: string) => toBodyLink(address, window.location.origin)
    const readSlice = async () => {
        try {
            const { readMarkdownNodes } = await import('@entities/memo/transfer/markdown-nodes')
            const nodes = readMarkdownNodes(text, resolve).map((node) => view.state.schema.nodeFromJSON(toContent(node)))
            nodes.forEach((node) => node.check())
            return nodes.length === 0 ? plain : Slice.maxOpen(Fragment.from(nodes))
        } catch (error) {
            console.warn('[memo] 붙인 Markdown 을 읽지 못해 글자로 넣는다', error)
            return plain
        }
    }
    const slice = await readSlice()
    if (!view.isDestroyed && view.editable) insertText(view, slice)
}

/** Turns a pasted Markdown text into blocks. With Shift it stays as it is, and so does a text that brings its own looks. */
export const MarkdownPaste = Extension.create({
    name: 'markdownPaste',
    addProseMirrorPlugins: () => {
        const keys = { isShiftHeld: false }
        const watchShift =
            (isHeld: boolean) =>
            (_view: EditorView, { key }: KeyboardEvent) => {
                if (key === SHIFT) keys.isShiftHeld = isHeld
                return false
            }
        return [
            new Plugin({
                key: new PluginKey('markdownPaste'),
                props: {
                    handleDOMEvents: {
                        keydown: watchShift(true),
                        keyup: watchShift(false),
                        blur: () => {
                            keys.isShiftHeld = false
                            return false
                        },
                    },
                    handlePaste: (view, { clipboardData }, slice) => {
                        const text = clipboardData?.getData(PLAIN) ?? ''
                        const hasLooks = (clipboardData?.getData(HTML) ?? '') !== ''
                        const isCode = view.state.selection.$from.parent.type.spec.code === true
                        if (hasLooks || isCode || keys.isShiftHeld || !looksLikeMarkdown(text)) return false
                        void insertMarkdown(view, text, slice)
                        return true
                    },
                },
            }),
        ]
    },
})
