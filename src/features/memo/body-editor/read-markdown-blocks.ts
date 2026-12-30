import type { JSONContent } from '@tiptap/core'
import type { BodyNode } from '@entities/memo/transfer/body-node'
import { toBodyLink } from '@features/memo/body-schema/body-link'

const toContent = ({ type, attrs, content, text, marks }: BodyNode): JSONContent => ({
    type,
    text,
    attrs,
    content: content?.map(toContent),
    marks: marks?.map(({ type: name, href }) => ({ type: name, attrs: href === undefined ? {} : { href } })),
})

/** Turns Markdown into blocks of a text. */
export const readMarkdownBlocks = async (text: string) => {
    const { readMarkdownNodes } = await import('@entities/memo/transfer/markdown-nodes')
    return readMarkdownNodes(text, (address) => toBodyLink(address, window.location.origin)).map(toContent)
}
