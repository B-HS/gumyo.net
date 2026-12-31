import { mergeAttributes, Node, type NodeConfig } from '@tiptap/core'
import { Fragment } from '@tiptap/pm/model'
import { z } from 'zod'
import { createBlockAttributes, createColumnStyle } from '@entities/memo/body/body-style'
import { parseStoredJson } from '@shared/lib/parse-stored-json'

type BodyNodeOptions = {
    name: string
    attributes: readonly string[]
    content?: string
    group?: string
    isInline?: boolean
    /** What of it goes along when it is copied within the app. Without this it cannot be pasted. */
    copied?: readonly string[]
}

export const BODY_NODE_ATTRIBUTE = 'data-body-node'
const COLUMN = 'column'
const VALUES_ATTRIBUTE = 'data-body-values'
export const SOURCE_PAGE_ATTRIBUTE = 'data-source-page-id'
export const SOURCE_BLOCK_ATTRIBUTE = 'data-source-block-id'

const copiedValuesSchema = z.record(z.string(), z.union([z.string(), z.number(), z.boolean()]))

const readCopiedValues = (element: HTMLElement) => parseStoredJson(element.getAttribute(VALUES_ATTRIBUTE), copiedValuesSchema) ?? {}

const writeCopiedValues = (values: Readonly<Record<string, unknown>>, names: readonly string[]) => {
    const copied = names.flatMap((name) => ((values[name] ?? null) === null ? [] : [[name, values[name]] as const]))
    return copied.length === 0 ? {} : { [VALUES_ATTRIBUTE]: JSON.stringify(Object.fromEntries(copied)) }
}

const createBodyNode = ({ name, attributes, content, group = 'block', isInline = false, copied }: BodyNodeOptions) => {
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
        addAttributes: () =>
            Object.fromEntries(
                attributes.map((attribute) => [
                    attribute,
                    {
                        default: null,
                        rendered: false,
                        keepOnSplit: false,
                        parseHTML: (element: HTMLElement) =>
                            copied?.includes(attribute) === true ? (readCopiedValues(element)[attribute] ?? null) : null,
                    },
                ]),
            ),
        parseHTML: () => (copied === undefined ? [] : [{ tag: `${tag}[${BODY_NODE_ATTRIBUTE}=${name}]` }]),
        renderHTML: ({ HTMLAttributes, node: { attrs } }) => {
            const rendered = mergeAttributes(HTMLAttributes, createBlockAttributes(attrs), writeCopiedValues(attrs, copied ?? []), {
                [BODY_NODE_ATTRIBUTE]: name,
                ...(name === COLUMN && createColumnStyle(attrs.width) !== undefined
                    ? { style: `flex-grow: ${createColumnStyle(attrs.width)?.flexGrow}` }
                    : {}),
            })
            return content === undefined ? [tag, rendered] : [tag, rendered, 0]
        },
    }
    return Node.create(config)
}

const createSourceAttribute = (name: string, htmlName: string) => ({
    default: null,
    keepOnSplit: false,
    parseHTML: (element: HTMLElement) => element.getAttribute(htmlName),
    renderHTML: (attributes: Record<string, unknown>) => (typeof attributes[name] === 'string' ? { [htmlName]: attributes[name] } : {}),
})

/** A block whose copies show the same content. A copy is empty and points to its original. Only a copy can be pasted: the content of an original comes along without its frame. */
const SyncedBlockNode = createBodyNode({ name: 'syncedBlock', content: 'block*', attributes: ['id', 'sourcePageId', 'sourceBlockId'] }).extend({
    addAttributes() {
        return {
            ...this.parent?.(),
            sourcePageId: createSourceAttribute('sourcePageId', SOURCE_PAGE_ATTRIBUTE),
            sourceBlockId: createSourceAttribute('sourceBlockId', SOURCE_BLOCK_ATTRIBUTE),
        }
    },
    parseHTML: () => [
        {
            tag: `div[${BODY_NODE_ATTRIBUTE}=syncedBlock][${SOURCE_PAGE_ATTRIBUTE}][${SOURCE_BLOCK_ATTRIBUTE}]`,
            getContent: () => Fragment.empty,
        },
    ],
})

/** Blocks that hold other blocks. */
export const BODY_CONTAINER_NODES = [
    createBodyNode({
        name: 'callout',
        content: 'block+',
        attributes: ['id', 'icon', 'color', 'background'],
        copied: ['icon', 'color', 'background'],
    }),
    createBodyNode({ name: 'columnList', content: 'column{2,5}', attributes: [], copied: [] }),
    createBodyNode({ name: 'column', content: 'block+', group: '', attributes: ['width'], copied: ['width'] }),
    createBodyNode({ name: 'tabList', content: 'tab+', attributes: ['id'], copied: [] }),
    createBodyNode({ name: 'tab', content: 'block+', group: '', attributes: ['id', 'title', 'icon'], copied: ['title', 'icon'] }),
    SyncedBlockNode,
]

/** Blocks without text of their own. The editor shows them as cards. */
export const BODY_CARD_NODES = [
    createBodyNode({ name: 'blockMath', attributes: ['id', 'latex'], copied: ['latex'] }),
    createBodyNode({ name: 'tableOfContents', attributes: ['id', 'color'], copied: ['color'] }),
    createBodyNode({ name: 'breadcrumb', attributes: ['id'], copied: [] }),
    createBodyNode({ name: 'childPage', attributes: ['id', 'pageId'] }),
    createBodyNode({ name: 'pageLink', attributes: ['id', 'pageId', 'blockId'], copied: ['pageId', 'blockId'] }),
    createBodyNode({ name: 'image', attributes: ['id', 'fileId', 'url', 'caption', 'width', 'align'] }),
    createBodyNode({ name: 'video', attributes: ['id', 'fileId', 'url', 'caption', 'width', 'align'] }),
    createBodyNode({ name: 'audio', attributes: ['id', 'fileId', 'caption'] }),
    createBodyNode({ name: 'file', attributes: ['id', 'fileId', 'name', 'view'] }),
    createBodyNode({ name: 'drawing', attributes: ['id', 'fileId', 'sourceFileId', 'width', 'height'] }),
    createBodyNode({
        name: 'bookmark',
        attributes: ['id', 'url', 'title', 'description', 'imageUrl'],
        copied: ['url', 'title', 'description', 'imageUrl'],
    }),
    createBodyNode({ name: 'embed', attributes: ['id', 'url', 'height'], copied: ['url', 'height'] }),
    createBodyNode({
        name: 'map',
        attributes: ['id', 'latitude', 'longitude', 'placeId', 'zoom', 'name', 'height'],
        copied: ['latitude', 'longitude', 'placeId', 'zoom', 'name', 'height'],
    }),
    createBodyNode({ name: 'unsupported', attributes: ['id', 'type', 'data'] }),
]

/** What stands between the letters of a line. */
export const BODY_INLINE_NODES = [
    createBodyNode({ name: 'inlineMath', group: 'inline', isInline: true, attributes: ['latex'], copied: ['latex'] }),
    createBodyNode({ name: 'pageMention', group: 'inline', isInline: true, attributes: ['pageId', 'blockId'], copied: ['pageId', 'blockId'] }),
    createBodyNode({
        name: 'dateMention',
        group: 'inline',
        isInline: true,
        attributes: ['from', 'to', 'timeZone', 'reminder', 'reminderId'],
        copied: ['from', 'to', 'timeZone'],
    }),
    createBodyNode({ name: 'tag', group: 'inline', isInline: true, attributes: ['name'], copied: ['name'] }),
]
