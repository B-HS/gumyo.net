import { type AnyExtension, InputRule, Mark, wrappingInputRule } from '@tiptap/core'
import { Blockquote } from '@tiptap/extension-blockquote'
import { Code } from '@tiptap/extension-code'
import { Details, DetailsContent, DetailsSummary } from '@tiptap/extension-details'
import { Heading } from '@tiptap/extension-heading'
import { Highlight } from '@tiptap/extension-highlight'
import { Link } from '@tiptap/extension-link'
import { OrderedList, TaskItem, TaskList } from '@tiptap/extension-list'
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table'
import { StarterKit } from '@tiptap/starter-kit'
import { BodyAttributes } from '@features/memo/body-schema/body-attributes'
import { isBodyLink } from '@features/memo/body-schema/body-link'
import { BODY_CARD_NODES, BODY_CONTAINER_NODES, BODY_INLINE_NODES } from '@features/memo/body-schema/body-nodes'

export const BODY_HEADING_LEVELS = [1, 2, 3, 4] as const
const HIGHLIGHT_COLOR = 'yellow'
const QUOTE_MARK = /^["“]\s$/
const DETAILS_MARK = /^>\s$/
const TABLE_CELL_MIN_WIDTH_PX = 96

const HIDDEN_ATTRIBUTE = { default: null, parseHTML: () => null, rendered: false }

const omit = (attributes: object | undefined, names: readonly string[]) =>
    Object.fromEntries(Object.entries(attributes ?? {}).filter(([name]) => !names.includes(name)))

/** Keeps the colors and fonts that other programs have set. Pasted text does not bring its own. */
const BodyTextStyle = Mark.create({
    name: 'textStyle',
    addAttributes: () => ({ color: HIDDEN_ATTRIBUTE, fontFamily: HIDDEN_ATTRIBUTE, fontSize: HIDDEN_ATTRIBUTE }),
    parseHTML: () => [],
    renderHTML: () => ['span', 0],
})

const BodyHighlight = Highlight.extend({
    addAttributes: () => ({ color: { default: HIGHLIGHT_COLOR, parseHTML: () => HIGHLIGHT_COLOR, rendered: false } }),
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
        heading: false,
        blockquote: false,
        dropcursor: { width: 1, color: 'var(--sp-signal)' },
    }),
    Code.extend({ excludes: '' }),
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
