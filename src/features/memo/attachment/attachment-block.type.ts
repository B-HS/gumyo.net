import type { NodeViewProps } from '@tiptap/react'

/** The part of a node view that a block with a file needs. */
export type AttachmentBlockProps = Pick<NodeViewProps, 'editor' | 'getPos' | 'updateAttributes' | 'deleteNode'> & {
    fileId: string
    attributes: Readonly<Record<string, unknown>>
}
