import { Extension } from '@tiptap/core'

/**
 * What the hub keeps on blocks beyond what Tiptap knows, as `contract/memo/schema.json` of the hub lists it.
 * The editor removes from a shared body every attribute that is not in its schema, so none may be missing here.
 */
const ATTRIBUTES_BY_TYPE = {
    paragraph: ['id', 'color', 'background', 'textAlign'],
    heading: ['id', 'isCollapsible', 'color', 'background', 'textAlign'],
    blockquote: ['id', 'color', 'background'],
    horizontalRule: ['id'],
    codeBlock: ['id', 'caption', 'isWrapped'],
    bulletList: ['style'],
    orderedList: ['style'],
    listItem: ['id', 'color', 'background'],
    taskItem: ['id', 'color', 'background'],
    details: ['id', 'color', 'background'],
    table: ['id', 'hasHeaderRow', 'hasHeaderColumn', 'isFullWidth'],
    tableHeader: ['color', 'background'],
    tableCell: ['color', 'background'],
} as const

const ID = 'id'
const TEXT_ALIGN = 'textAlign'

/** Pasted text brings none of them. A block gets a new id, and colors go by the names of the hub. */
const createAttribute = (name: string) => ({
    default: null,
    keepOnSplit: name !== ID,
    parseHTML: () => null,
    renderHTML: (attributes: Record<string, unknown>) => {
        const value = attributes[name]
        if (name === ID && typeof value === 'string') return { 'data-block-id': value }
        if (name === TEXT_ALIGN && typeof value === 'string') return { 'data-align': value }
        return {}
    },
})

export const BodyAttributes = Extension.create({
    name: 'bodyAttributes',
    addGlobalAttributes: () =>
        Object.entries(ATTRIBUTES_BY_TYPE).map(([type, names]) => ({
            types: [type],
            attributes: Object.fromEntries(names.map((name) => [name, createAttribute(name)])),
        })),
})
