import { mergeAttributes, Node, type NodeConfig } from '@tiptap/core'

type BodyNodeOptions = { name: string; attributes: readonly string[]; content?: string; group?: string; isInline?: boolean }

export const BODY_NODE_ATTRIBUTE = 'data-body-node'

const createBodyNode = ({ name, attributes, content, group = 'block', isInline = false }: BodyNodeOptions) => {
    const tag = isInline ? 'span' : 'div'
    const config: NodeConfig = {
        name,
        content,
        group,
        inline: isInline,
        atom: content === undefined,
        selectable: content === undefined,
        draggable: false,
        isolating: content !== undefined,
        addAttributes: () => Object.fromEntries(attributes.map((attribute) => [attribute, { default: null, rendered: false, keepOnSplit: false }])),
        parseHTML: () => [],
        renderHTML: ({ HTMLAttributes }) => {
            const rendered = mergeAttributes(HTMLAttributes, { [BODY_NODE_ATTRIBUTE]: name })
            return content === undefined ? [tag, rendered] : [tag, rendered, 0]
        },
    }
    return Node.create(config)
}

/** Blocks that hold other blocks. */
export const BODY_CONTAINER_NODES = [
    createBodyNode({ name: 'callout', content: 'block+', attributes: ['id', 'icon', 'color', 'background'] }),
    createBodyNode({ name: 'columnList', content: 'column{2,5}', attributes: [] }),
    createBodyNode({ name: 'column', content: 'block+', group: '', attributes: ['width'] }),
    createBodyNode({ name: 'tabList', content: 'tab+', attributes: ['id'] }),
    createBodyNode({ name: 'tab', content: 'block+', group: '', attributes: ['id', 'title', 'icon'] }),
    createBodyNode({ name: 'syncedBlock', content: 'block*', attributes: ['id', 'sourcePageId', 'sourceBlockId'] }),
]

/** Blocks without text of their own. The editor shows them as cards. */
export const BODY_CARD_NODES = [
    createBodyNode({ name: 'blockMath', attributes: ['id', 'latex'] }),
    createBodyNode({ name: 'tableOfContents', attributes: ['id', 'color'] }),
    createBodyNode({ name: 'breadcrumb', attributes: ['id'] }),
    createBodyNode({ name: 'childPage', attributes: ['id', 'pageId'] }),
    createBodyNode({ name: 'pageLink', attributes: ['id', 'pageId', 'blockId'] }),
    createBodyNode({ name: 'image', attributes: ['id', 'fileId', 'url', 'caption', 'width', 'align'] }),
    createBodyNode({ name: 'video', attributes: ['id', 'fileId', 'url', 'caption', 'width', 'align'] }),
    createBodyNode({ name: 'audio', attributes: ['id', 'fileId', 'caption'] }),
    createBodyNode({ name: 'file', attributes: ['id', 'fileId', 'name', 'view'] }),
    createBodyNode({ name: 'drawing', attributes: ['id', 'fileId', 'sourceFileId', 'width', 'height'] }),
    createBodyNode({ name: 'bookmark', attributes: ['id', 'url', 'title', 'description', 'imageUrl'] }),
    createBodyNode({ name: 'embed', attributes: ['id', 'url', 'height'] }),
    createBodyNode({ name: 'unsupported', attributes: ['id', 'type', 'data'] }),
]

/** What stands between the letters of a line. */
export const BODY_INLINE_NODES = [
    createBodyNode({ name: 'inlineMath', group: 'inline', isInline: true, attributes: ['latex'] }),
    createBodyNode({ name: 'pageMention', group: 'inline', isInline: true, attributes: ['pageId', 'blockId'] }),
    createBodyNode({ name: 'dateMention', group: 'inline', isInline: true, attributes: ['from', 'to', 'timeZone'] }),
    createBodyNode({ name: 'tag', group: 'inline', isInline: true, attributes: ['name'] }),
]
