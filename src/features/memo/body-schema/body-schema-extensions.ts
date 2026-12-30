import { type AnyExtension, InputRule, Mark, wrappingInputRule } from '@tiptap/core'
import { Blockquote } from '@tiptap/extension-blockquote'
import { Code } from '@tiptap/extension-code'
import { CodeBlock } from '@tiptap/extension-code-block'
import { Details, DetailsContent, DetailsSummary } from '@tiptap/extension-details'
import { Heading } from '@tiptap/extension-heading'
import { Highlight } from '@tiptap/extension-highlight'
import { Link } from '@tiptap/extension-link'
import { OrderedList, TaskItem, TaskList } from '@tiptap/extension-list'
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table'
import { StarterKit } from '@tiptap/starter-kit'
import { createMarkerAttributes, createTextAttributes, readBodyColor, readBodyFont, readBodyFontSize } from '@entities/memo/body/body-style'
import { BodyAttributes } from '@features/memo/body-schema/body-attributes'
import { isBodyLink } from '@features/memo/body-schema/body-link'
import { BODY_CARD_NODES, BODY_CONTAINER_NODES, BODY_INLINE_NODES } from '@features/memo/body-schema/body-nodes'

export const BODY_HEADING_LEVELS = [1, 2, 3, 4] as const
const HIGHLIGHT_COLOR = 'yellow'
const QUOTE_MARK = /^["“]\s$/
const DETAILS_MARK = /^>\s$/
const TABLE_CELL_MIN_WIDTH_PX = 96

const omit = (attributes: object | undefined, names: readonly string[]) =>
    Object.fromEntries(Object.entries(attributes ?? {}).filter(([name]) => !names.includes(name)))

const createHiddenAttribute = (parseHTML: (element: HTMLElement) => string | null, fallback: string | null = null) => ({
    default: fallback,
    parseHTML,
    rendered: false,
})

/** Colors, fonts and sizes of letters. Those that only other programs know stay in the text, and pasted text does not bring its own. */
const BodyTextStyle = Mark.create({
    name: 'textStyle',
    addAttributes: () => ({
        color: createHiddenAttribute(({ dataset }) => readBodyColor(dataset.ink)),
        fontFamily: createHiddenAttribute(({ dataset }) => readBodyFont(dataset.font)),
        fontSize: createHiddenAttribute(({ dataset }) => readBodyFontSize(dataset.size)),
    }),
    parseHTML: () => [{ tag: 'span[data-ink]' }, { tag: 'span[data-font]' }, { tag: 'span[data-size]' }],
    renderHTML: ({ mark: { attrs } }) => ['span', createTextAttributes(attrs), 0],
})

const BodyHighlight = Highlight.extend({
    addAttributes: () => ({ color: createHiddenAttribute(({ dataset }) => readBodyColor(dataset.paint) ?? HIGHLIGHT_COLOR, HIGHLIGHT_COLOR) }),
    renderHTML: ({ mark: { attrs } }) => ['mark', createMarkerAttributes(attrs), 0],
})

const BodyLink = Link.extend({
    addAttributes() {
        return omit(this.parent?.(), ['target', 'rel', 'class', 'title'])
    },
}).configure({ openOnClick: false, defaultProtocol: 'https', isAllowedUri: isBodyLink })

/** `>` makes a block that folds, as in Notion, so a quote begins with `"`. */
const BodyBlockquote = Blockquote.extend({
    addInputRules() {
        return [wrappingInputRule({ find: QUOTE_MARK, type: this.type })]
    },
})

const BodyDetails = Details.extend({
    addInputRules: () => [
        new InputRule({
            find: DETAILS_MARK,
            handler: ({ chain, range }) => void chain().deleteRange(range).setDetails().run(),
        }),
    ],
})

const BodyOrderedList = OrderedList.extend({
    addAttributes() {
        return omit(this.parent?.(), ['type'])
    },
})

const BodyTableRow = TableRow.extend({ content: '(tableCell | tableHeader)+' })

const BodyTableCell = TableCell.extend({
    addAttributes() {
        return omit(this.parent?.(), ['align'])
    },
})

const BodyTableHeader = TableHeader.extend({
    addAttributes() {
        return omit(this.parent?.(), ['align'])
    },
})

/** The schema of a body, equal to `contract/memo/schema.json` of the hub. What it lacks is removed from a shared body, so change both together. */
export const BODY_SCHEMA_EXTENSIONS: readonly AnyExtension[] = [
    StarterKit.configure({
        undoRedo: false,
        trailingNode: false,
        orderedList: false,
        link: false,
        code: false,
        codeBlock: false,
        heading: false,
        blockquote: false,
        dropcursor: { width: 1, color: 'var(--sp-signal)' },
    }),
    Code.extend({ excludes: '' }),
    CodeBlock,
    Heading.configure({ levels: [...BODY_HEADING_LEVELS] }),
    BodyBlockquote,
    BodyAttributes,
    BodyTextStyle,
    BodyHighlight,
    BodyLink,
    BodyOrderedList,
    TaskList,
    TaskItem.configure({ nested: true }),
    BodyDetails,
    DetailsSummary.extend({ content: 'inline*' }),
    DetailsContent,
    Table.configure({ resizable: true, cellMinWidth: TABLE_CELL_MIN_WIDTH_PX }),
    BodyTableRow,
    BodyTableHeader,
    BodyTableCell,
    ...BODY_CONTAINER_NODES,
    ...BODY_CARD_NODES,
    ...BODY_INLINE_NODES,
]
