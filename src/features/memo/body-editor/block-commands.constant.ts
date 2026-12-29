import type { ChainedCommands } from '@tiptap/core'
import {
    CalendarDays,
    ChevronRight,
    Code,
    Heading1,
    Heading2,
    Heading3,
    List,
    ListChecks,
    ListOrdered,
    type LucideIcon,
    Minus,
    Quote,
    Repeat2,
    Table2,
    Type,
} from 'lucide-react'
import { toDateOnly } from '@shared/lib/date-only'

export type BlockCommandId =
    | 'paragraph'
    | 'heading1'
    | 'heading2'
    | 'heading3'
    | 'taskList'
    | 'bulletList'
    | 'orderedList'
    | 'details'
    | 'blockquote'
    | 'codeBlock'
    | 'table'
    | 'divider'
    | 'date'
    | 'syncedBlock'

export type BlockCommand = {
    id: BlockCommandId
    group: 'text' | 'insert'
    Icon: LucideIcon
    /** What makes the same block when it is typed at the beginning of a line. */
    mark: string
    /** Names in every language, so that `/표` and `/table` find the same whatever the language of the screen is. */
    keywords: readonly string[]
    apply: (chain: ChainedCommands) => ChainedCommands
}

const NEW_TABLE = { rows: 3, cols: 3, withHeaderRow: true }

export const BLOCK_COMMANDS: readonly BlockCommand[] = [
    { id: 'paragraph', group: 'text', Icon: Type, mark: '', keywords: ['본문', 'text', 'body', '本文'], apply: (chain) => chain.clearNodes() },
    {
        id: 'heading1',
        group: 'text',
        Icon: Heading1,
        mark: '#',
        keywords: ['머리말', '제목1', 'heading', 'h1', '見出し'],
        apply: (chain) => chain.clearNodes().setHeading({ level: 1 }),
    },
    {
        id: 'heading2',
        group: 'text',
        Icon: Heading2,
        mark: '##',
        keywords: ['부머리말', '제목2', 'subheading', 'h2', '小見出し'],
        apply: (chain) => chain.clearNodes().setHeading({ level: 2 }),
    },
    {
        id: 'heading3',
        group: 'text',
        Icon: Heading3,
        mark: '###',
        keywords: ['작은머리말', '제목3', 'smallheading', 'h3', '小さい見出し'],
        apply: (chain) => chain.clearNodes().setHeading({ level: 3 }),
    },
    {
        id: 'taskList',
        group: 'text',
        Icon: ListChecks,
        mark: '[]',
        keywords: ['체크리스트', '할일', 'checklist', 'todo', 'チェックリスト'],
        apply: (chain) => chain.clearNodes().toggleTaskList(),
    },
    {
        id: 'bulletList',
        group: 'text',
        Icon: List,
        mark: '-',
        keywords: ['목록', '글머리표', 'list', 'bullet', 'リスト', '箇条書き'],
        apply: (chain) => chain.clearNodes().toggleBulletList(),
    },
    {
        id: 'orderedList',
        group: 'text',
        Icon: ListOrdered,
        mark: '1.',
        keywords: ['번호목록', 'numberedlist', 'orderedlist', '番号リスト'],
        apply: (chain) => chain.clearNodes().toggleOrderedList(),
    },
    {
        id: 'details',
        group: 'text',
        Icon: ChevronRight,
        mark: '>',
        keywords: ['접는글', '토글', 'toggle', '折りたたみ'],
        apply: (chain) => chain.clearNodes().setDetails(),
    },
    {
        id: 'blockquote',
        group: 'text',
        Icon: Quote,
        mark: '"',
        keywords: ['인용', 'quote', '引用'],
        apply: (chain) => chain.clearNodes().setBlockquote(),
    },
    {
        id: 'codeBlock',
        group: 'text',
        Icon: Code,
        mark: '```',
        keywords: ['코드', 'code', 'コード'],
        apply: (chain) => chain.clearNodes().setCodeBlock(),
    },
    { id: 'table', group: 'insert', Icon: Table2, mark: '', keywords: ['표', 'table', '表'], apply: (chain) => chain.insertTable(NEW_TABLE) },
    {
        id: 'divider',
        group: 'insert',
        Icon: Minus,
        mark: '---',
        keywords: ['구분선', 'divider', 'line', '区切り線'],
        apply: (chain) => chain.setHorizontalRule(),
    },
    {
        id: 'date',
        group: 'insert',
        Icon: CalendarDays,
        mark: '',
        keywords: ['날짜', '오늘', '리마인더', 'date', 'today', 'reminder', '日付', '今日', 'リマインダー'],
        apply: (chain) =>
            chain.insertContent([
                { type: 'dateMention', attrs: { from: toDateOnly(new Date()) } },
                { type: 'text', text: ' ' },
            ]),
    },
    {
        id: 'syncedBlock',
        group: 'insert',
        Icon: Repeat2,
        mark: '',
        keywords: ['동기화블록', '같은내용', 'synced', 'sync', '同期ブロック'],
        apply: (chain) => chain.clearNodes().wrapIn('syncedBlock'),
    },
]

/** The commands whose name begins with or contains the text, those that begin with it first. */
export const findBlockCommands = <Command extends Pick<BlockCommand, 'keywords'>>(text: string, commands: readonly Command[]) => {
    const query = text.toLowerCase()
    const begins = commands.filter(({ keywords }) => keywords.some((keyword) => keyword.startsWith(query)))
    const contains = commands.filter((command) => !begins.includes(command) && command.keywords.some((keyword) => keyword.includes(query)))
    return [...begins, ...contains]
}
