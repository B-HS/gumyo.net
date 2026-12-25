import type { JSONContent } from '@tiptap/core'
import { z } from 'zod'
import { RICH_TEXT_MEDIA_NODE_TYPES, RICH_TEXT_NODE_TYPE } from '@shared/lib/rich-text/rich-text.constant'

export type RichTextDocument = JSONContent

const LINE_BREAK = '\n'
const MEDIA_NODE_TYPES: ReadonlySet<string | undefined> = new Set(RICH_TEXT_MEDIA_NODE_TYPES)

const richTextNodeSchema = z.object({
    type: z.string().optional(),
    text: z.string().optional(),
    attrs: z.object({ src: z.unknown().optional() }).optional(),
    content: z.array(z.unknown()).optional(),
})

export const EMPTY_RICH_TEXT_DOCUMENT: RichTextDocument = {
    type: RICH_TEXT_NODE_TYPE.DOCUMENT,
    content: [{ type: RICH_TEXT_NODE_TYPE.PARAGRAPH }],
}

const readRichTextNodes = (node: unknown): z.infer<typeof richTextNodeSchema>[] => {
    const parsedNode = richTextNodeSchema.safeParse(node)
    if (!parsedNode.success) return []

    return [parsedNode.data, ...(parsedNode.data.content ?? []).flatMap(readRichTextNodes)]
}

const isInlineNode = ({ type }: RichTextDocument) => type === RICH_TEXT_NODE_TYPE.TEXT || type === RICH_TEXT_NODE_TYPE.HARD_BREAK

export const isRichTextMediaNode = ({ type }: Pick<RichTextDocument, 'type'>) => MEDIA_NODE_TYPES.has(type)

/**
 * Extracts plain text from a rich text document or any node inside it. Blocks are separated by line breaks.
 * @param document - rich text document or node
 */
export const getRichTextPlainText = (document: RichTextDocument): string => {
    if (document.type === RICH_TEXT_NODE_TYPE.TEXT) return document.text ?? ''
    if (document.type === RICH_TEXT_NODE_TYPE.HARD_BREAK) return LINE_BREAK

    const children = document.content ?? []
    if (children.some(isInlineNode)) return children.map(getRichTextPlainText).join('')

    return children
        .map(getRichTextPlainText)
        .filter((text) => text !== '')
        .join(LINE_BREAK)
}

/**
 * Lists the `src` of every image node in document order. An image without a string source is reported as an empty string.
 * @param document - rich text JSON, which may not have been validated yet
 */
export const getRichTextImageSources = (document: unknown) =>
    readRichTextNodes(document)
        .filter(({ type }) => type === RICH_TEXT_NODE_TYPE.IMAGE)
        .map(({ attrs }) => (typeof attrs?.src === 'string' ? attrs.src : ''))

/**
 * Tells whether a rich text document has neither visible text nor an image or a video.
 * @param document - rich text JSON, which may not have been validated yet
 */
export const isRichTextEmpty = (document: unknown) =>
    readRichTextNodes(document).every((node) => !isRichTextMediaNode(node) && (node.text ?? '').trim() === '')

/**
 * Copies a document into plain objects. ProseMirror attributes have no prototype, and a server action breaks them when they are sent as is.
 * @param document - document returned by the editor
 */
export const toPlainDocument = (document: RichTextDocument) => structuredClone(document)
