import { Extension } from '@tiptap/core'
import type { Node, ResolvedPos } from '@tiptap/pm/model'
import { type EditorState, Plugin, PluginKey, Selection, type Transaction } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

/** The tab that is open in each group of tabs, by their ids. */
type OpenTabs = ReadonlyMap<string, string>
type TabsState = { openTabs: OpenTabs; decorations: DecorationSet }

export type TabItem = { id: string; title: string }

export const TAB_ACTIONS = ['tabLeft', 'tabRight', 'tabRemove'] as const
export type TabAction = (typeof TAB_ACTIONS)[number]

const TAB_LIST = 'tabList'
const HIDDEN_CLASS = 'is-closed-tab'

const tabsKey = new PluginKey<TabsState>('tabs')

export const listTabs = (list: Node): readonly TabItem[] =>
    Array.from({ length: list.childCount }, (_, index) => {
        const { id, title }: Record<string, unknown> = list.child(index).attrs
        return { id: typeof id === 'string' ? id : String(index), title: typeof title === 'string' ? title.trim() : '' }
    })

const findOpen = (list: Node, openTabs: OpenTabs) => {
    const tabs = listTabs(list)
    const openId = openTabs.get(String(list.attrs.id))
    return tabs.find(({ id }) => id === openId)?.id ?? tabs[0]?.id ?? null
}

const createDecorations = (doc: Node, openTabs: OpenTabs) => {
    const decorations: Decoration[] = []
    doc.descendants((node, pos) => {
        if (node.type.name !== TAB_LIST) return !node.isTextblock
        const openId = findOpen(node, openTabs)
        const tabs = listTabs(node)
        node.forEach((tab, offset, index) => {
            const start = pos + 1 + offset
            const isOpen = tabs[index]?.id === openId
            decorations.push(
                Decoration.node(start, start + tab.nodeSize, {
                    'role': 'tabpanel',
                    'aria-label': tabs[index]?.title ?? '',
                    ...(isOpen ? {} : { class: HIDDEN_CLASS }),
                }),
            )
        })
        return true
    })
    return DecorationSet.create(doc, decorations)
}

/** The tabs around a place, so that the place can be seen. */
const listAround = ($pos: ResolvedPos) =>
    Array.from({ length: $pos.depth }, (_, index) => index + 1).flatMap((depth) => {
        const list = $pos.node(depth)
        if (list.type.name !== TAB_LIST) return []
        const tab = listTabs(list)[$pos.index(depth)]
        return tab === undefined ? [] : [[String(list.attrs.id), tab.id] as const]
    })

const openAround = (openTabs: OpenTabs, $pos: ResolvedPos): OpenTabs => {
    const around = listAround($pos)
    return around.every(([listId, tabId]) => openTabs.get(listId) === tabId) ? openTabs : new Map([...openTabs, ...around])
}

/** The tab that shows. Without the extension, as in an earlier version of a memo, all of them do. */
export const readOpenTab = (state: EditorState, list: Node) => {
    const tabs = tabsKey.getState(state)
    return tabs === undefined ? null : findOpen(list, tabs.openTabs)
}

/** Shows one tab of each group: the one that was pressed, or the one that the cursor is in. */
export const Tabs = Extension.create({
    name: 'tabs',
    addProseMirrorPlugins: () => [
        new Plugin<TabsState>({
            key: tabsKey,
            state: {
                init: (_config, { doc }) => ({ openTabs: new Map(), decorations: createDecorations(doc, new Map()) }),
                apply: (transaction, state) => {
                    const openTabs = transaction.selectionSet ? openAround(state.openTabs, transaction.selection.$head) : state.openTabs
                    if (!transaction.docChanged && openTabs === state.openTabs) return state
                    return { openTabs, decorations: createDecorations(transaction.doc, openTabs) }
                },
            },
            props: { decorations: (state) => tabsKey.getState(state)?.decorations },
        }),
    ],
})

const findTabStart = (list: Node, pos: number, tabId: string) => {
    const index = listTabs(list).findIndex(({ id }) => id === tabId)
    const start = Array.from({ length: Math.max(index, 0) }, (_, before) => list.child(before).nodeSize).reduce((sum, size) => sum + size, pos + 1)
    return index < 0 ? null : { index, start }
}

/** Opens a tab by putting the cursor at its beginning. */
export const openTab = (tr: Transaction, pos: number, tabId: string) => {
    const list = tr.doc.nodeAt(pos)
    const tab = list === null ? null : findTabStart(list, pos, tabId)
    return tab === null ? tr : tr.setSelection(Selection.near(tr.doc.resolve(tab.start + 1)))
}

export const addTab = ({ tr, schema, doc }: EditorState, pos: number) => {
    const list = doc.nodeAt(pos)
    if (list === null) return tr
    const id = crypto.randomUUID()
    tr.insert(pos + list.nodeSize - 1, schema.nodes.tab!.create({ id }, schema.nodes.paragraph!.create()))
    return openTab(tr, pos, id)
}

export const renameTab = ({ tr, doc }: EditorState, pos: number, tabId: string, title: string) => {
    const list = doc.nodeAt(pos)
    const tab = list === null ? null : findTabStart(list, pos, tabId)
    return tab === null ? tr : tr.setNodeAttribute(tab.start, 'title', title === '' ? null : title)
}

const TAB_STEP: Record<Exclude<TabAction, 'tabRemove'>, -1 | 1> = { tabLeft: -1, tabRight: 1 }

export const changeTab = ({ tr, doc }: EditorState, pos: number, tabId: string, action: TabAction) => {
    const list = doc.nodeAt(pos)
    const place = list === null ? null : findTabStart(list, pos, tabId)
    if (list === null || place === null) return tr
    const tab = list.child(place.index)
    if (action === 'tabRemove') {
        if (list.childCount === 1) return tr
        const neighbor = listTabs(list)[place.index === 0 ? 1 : place.index - 1]
        tr.delete(place.start, place.start + tab.nodeSize)
        return neighbor === undefined ? tr : openTab(tr, pos, neighbor.id)
    }
    const nextIndex = place.index + TAB_STEP[action]
    if (nextIndex < 0 || nextIndex >= list.childCount) return tr
    tr.delete(place.start, place.start + tab.nodeSize)
    tr.insert(tr.doc.resolve(pos + 1).posAtIndex(nextIndex), tab)
    return openTab(tr, pos, tabId)
}
