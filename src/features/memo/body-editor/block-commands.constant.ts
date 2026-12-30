import type { ChainedCommands } from '@tiptap/core'
import type { EditorState } from '@tiptap/pm/state'
import {
    CalendarDays,
    ChevronRight,
    AppWindow,
    ChartSpline,
    Code,
    Heading1,
    Heading2,
    Columns2,
    Columns3,
    Columns4,
    Heading3,
    Heading4,
    Lightbulb,
    ListTree,
    PanelTop,
    Route,
    List,
    ListChecks,
    ListOrdered,
    type LucideIcon,
    MapPin,
    Minus,
    Pi,
    Quote,
    Repeat2,
    SquareFunction,
    Table2,
    Type,
} from 'lucide-react'
import { GRAPH } from '@entities/memo/body/code-language'
import { insertUnfinished } from '@features/memo/body-editor/insert-unfinished'
import { COLUMN_COUNTS, type ColumnCount, wrapInCallout, wrapInColumns, wrapInTabs } from '@features/memo/body-layout/wrap-block'
import { toDateOnly } from '@shared/lib/date-only'

export type BlockCommandId =
    | 'heading4'
    | 'callout'
    | 'tabs'
    | 'tableOfContents'
    | 'breadcrumb'
    | `columns${ColumnCount}`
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
    | 'blockMath'
    | 'inlineMath'
    | 'map'
    | 'graph'
    | 'embed'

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

const NEW_GRAPH = 'a = 1\ny = a * x^2'
const NEW_TABLE = { rows: 3, cols: 3, withHeaderRow: true }

/** Runs a change of its own among those of Tiptap, on the text as it is by then. */
const replaceBlock = (chain: ChainedCommands, change: (state: EditorState) => unknown) => chain.command(({ state }) => change(state) !== null)

const COLUMN_ICONS: Record<ColumnCount, LucideIcon> = { 2: Columns2, 3: Columns3, 4: Columns4, 5: Columns4 }

const COLUMN_COMMANDS = COLUMN_COUNTS.map((count): BlockCommand => ({
    id: `columns${count}`,
    group: 'insert',
    Icon: COLUMN_ICONS[count],
    mark: '',
    keywords: [`${count}단`, `단${count}`, `${count}columns`, `columns${count}`, `${count}段`],
    apply: (chain) => replaceBlock(chain, (state) => wrapInColumns(state, count)),
}))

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
        id: 'heading4',
        group: 'text',
        Icon: Heading4,
        mark: '####',
        keywords: ['더작은머리말', '제목4', 'smallestheading', 'h4', '最小の見出し'],
        apply: (chain) => chain.clearNodes().setHeading({ level: 4 }),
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
    {
        id: 'callout',
        group: 'text',
        Icon: Lightbulb,
        mark: '',
        keywords: ['콜아웃', '강조', 'callout', 'コールアウト'],
        apply: (chain) => replaceBlock(chain, wrapInCallout),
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
    ...COLUMN_COMMANDS,
    {
        id: 'tabs',
        group: 'insert',
        Icon: PanelTop,
        mark: '',
        keywords: ['탭', 'tabs', 'タブ'],
        apply: (chain) => replaceBlock(chain, wrapInTabs),
    },
    {
        id: 'tableOfContents',
        group: 'insert',
        Icon: ListTree,
        mark: '',
        keywords: ['목차', 'tableofcontents', 'toc', '目次'],
        apply: (chain) => chain.insertContent({ type: 'tableOfContents' }),
    },
    {
        id: 'breadcrumb',
        group: 'insert',
        Icon: Route,
        mark: '',
        keywords: ['경로', 'breadcrumb', 'path', 'パンくず'],
        apply: (chain) => chain.insertContent({ type: 'breadcrumb' }),
    },
    {
        id: 'blockMath',
        group: 'insert',
        Icon: SquareFunction,
        mark: '',
        keywords: ['수식', '공식', 'math', 'equation', 'latex', '数式'],
        apply: (chain) => insertUnfinished(chain, 'blockMath', { latex: '' }),
    },
    {
        id: 'inlineMath',
        group: 'insert',
        Icon: Pi,
        mark: '$$x$$',
        keywords: ['줄안수식', '수식줄안', 'inlinemath', 'inlineequation', '行内数式', '数式行内'],
        apply: (chain) => insertUnfinished(chain, 'inlineMath', { latex: '' }),
    },
    {
        id: 'graph',
        group: 'insert',
        Icon: ChartSpline,
        mark: '',
        keywords: ['그래프', '함수', 'graph', 'plot', 'function', 'グラフ'],
        apply: (chain) => chain.insertContent({ type: 'codeBlock', attrs: { language: GRAPH }, content: [{ type: 'text', text: NEW_GRAPH }] }),
    },
    {
        id: 'embed',
        group: 'insert',
        Icon: AppWindow,
        mark: '',
        keywords: ['임베드', '유튜브', 'embed', 'youtube', 'vimeo', 'figma', 'spotify', 'codepen', '埋め込み'],
        apply: (chain) => insertUnfinished(chain, 'embed', { url: null }),
    },
    {
        id: 'map',
        group: 'insert',
        Icon: MapPin,
        mark: '',
        keywords: ['지도', '장소', 'map', 'place', '地図'],
        apply: (chain) => insertUnfinished(chain, 'map', { latitude: null }),
    },
]

/** The commands whose name begins with or contains the text, those that begin with it first. */
export const findBlockCommands = <Command extends Pick<BlockCommand, 'keywords'>>(text: string, commands: readonly Command[]) => {
    const query = text.toLowerCase()
    const begins = commands.filter(({ keywords }) => keywords.some((keyword) => keyword.startsWith(query)))
    const contains = commands.filter((command) => !begins.includes(command) && command.keywords.some((keyword) => keyword.includes(query)))
    return [...begins, ...contains]
}
