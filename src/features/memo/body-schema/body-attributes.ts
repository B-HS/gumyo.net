import { Extension } from '@tiptap/core'
import { createBlockAttributes, readBodyAlign, readBodyColor, readBodyDirection, readListStyle } from '@entities/memo/body/body-style'

/**
 * What the hub keeps on blocks beyond what Tiptap knows, as `contract/memo/schema.json` of the hub lists it.
 * The editor removes from a shared body every attribute that is not in its schema, so none may be missing here.
 */
const ATTRIBUTES_BY_TYPE = {
    paragraph: ['id', 'color', 'background', 'textAlign', 'dir'],
    heading: ['id', 'isCollapsible', 'color', 'background', 'textAlign', 'dir'],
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

/** How the looks of a block are read from what the editor itself has written, so that they survive a copy. */
const STYLE_READERS: Readonly<Record<string, (element: HTMLElement) => string | null>> = {
    color: (element) => readBodyColor(element.dataset.ink),
    background: (element) => readBodyColor(element.dataset.paint),
    textAlign: (element) => readBodyAlign(element.dataset.align),
    dir: (element) => readBodyDirection(element.getAttribute('dir')),
    style: (element) => readListStyle(element.dataset.listStyle),
}

/** Text of other programs brings none of them. A block gets a new id, and colors go by the names of the hub. */
const createAttribute = (name: string) => ({
    default: null,
    keepOnSplit: name !== ID,
    parseHTML: STYLE_READERS[name] ?? (() => null),
    renderHTML: (attributes: Record<string, unknown>) => {
        const value = attributes[name]
        if (name === ID) return typeof value === 'string' ? { 'data-block-id': value } : {}
        return name in STYLE_READERS ? createBlockAttributes({ [name]: value }) : {}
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
