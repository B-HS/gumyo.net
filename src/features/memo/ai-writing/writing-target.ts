import type { Editor, JSONContent } from '@tiptap/core'
import { Fragment, type Node, Slice } from '@tiptap/pm/model'
import { readAiBlock } from '@entities/memo/body/ai-block'
import type { BodyNode } from '@entities/memo/transfer/body-node'
import { writeMarkdown } from '@entities/memo/transfer/write-markdown'
import { insertBlocks } from '@features/memo/attachment/insert-blocks'
import { isBlockSelection } from '@features/memo/body-editor/block-selection'
import { readMarkdownBlocks } from '@features/memo/body-editor/read-markdown-blocks'

/** The text that an AI works on: what is chosen, or everything. The places are those of the moment when it was read. */
export type WritingTarget = { kind: 'text' | 'blocks' | 'memo'; from: number; to: number; markdown: string }

const PARAGRAPH = 'paragraph'

/** What an AI has written for a block of its own is no material for the next answer. */
const isWritten = ({ attrs }: JSONContent) => readAiBlock(attrs ?? {}) === null

const toBodyNode = ({ type = '', attrs, content, text, marks }: JSONContent): BodyNode => ({
    type,
    text,
    attrs,
    content: content?.filter(isWritten).map(toBodyNode),
    marks: marks?.map(({ type: name, attrs: looks }) => ({ type: name, href: typeof looks?.href === 'string' ? looks.href : undefined })),
})

const readNodes = (content: Fragment) => {
    const nodes = Array.from({ length: content.childCount }, (_, index) => content.child(index).toJSON() as JSONContent)
    return content.firstChild?.isInline === true ? [{ type: PARAGRAPH, content: nodes }] : nodes
}

const readMarkdown = (doc: Node, from: number, to: number) =>
    writeMarkdown(readNodes(doc.slice(from, to).content).filter(isWritten).map(toBodyNode)).trim()

/** Everything that a memo says, as Markdown. */
export const readWholeMemo = ({ state: { doc } }: Pick<Editor, 'state'>) => readMarkdown(doc, 0, doc.content.size)

/** Reads what is chosen. Without a choice it is the whole memo. */
export const readWritingTarget = ({ state: { doc, selection } }: Pick<Editor, 'state'>): WritingTarget => {
    const { from, to, empty } = selection
    const markdown = empty ? '' : readMarkdown(doc, from, to)
    if (markdown === '') return { kind: 'memo', from: 0, to: doc.content.size, markdown: readMarkdown(doc, 0, doc.content.size) }
    return { kind: isBlockSelection(selection) ? 'blocks' : 'text', from, to, markdown }
}

/** Whether nobody has changed the text since it was read. */
const isSame = ({ state: { doc } }: Editor, { from, to, markdown }: WritingTarget) =>
    to <= doc.content.size && readMarkdown(doc, from, to) === markdown

/** Writes an answer over the chosen text. Resolves to `false` when the text is no longer the one that was asked about. */
export const replaceTarget = async (editor: Editor, target: WritingTarget, answer: string) => {
    const blocks = await readMarkdownBlocks(answer)
    if (editor.isDestroyed || !editor.isEditable || blocks.length === 0 || !isSame(editor, target)) return false
    const { state, view } = editor
    const nodes = blocks.map((block) => state.schema.nodeFromJSON(block))
    const { tr } = state
    if (target.kind === 'text') tr.replaceRange(target.from, target.to, Slice.maxOpen(Fragment.from(nodes)))
    else tr.replaceWith(target.from, target.to, nodes)
    view.dispatch(tr.scrollIntoView())
    view.focus()
    return true
}

/** Puts an answer below the chosen text, or at the cursor when it is about the whole memo. */
export const insertAnswer = async (editor: Editor, { kind, to }: WritingTarget, answer: string) => {
    const blocks = await readMarkdownBlocks(answer)
    if (editor.isDestroyed) return
    const end = editor.state.doc.resolve(Math.min(to, editor.state.doc.content.size))
    insertBlocks(editor, blocks, kind === 'memo' ? null : end.depth === 0 ? end.pos : end.after())
}
