import { type Editor, Extension } from '@tiptap/core'
import { isChangeOrigin } from '@tiptap/extension-collaboration'
import { type EditorState, Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { MemoThread, ThreadPlace } from '@entities/memo/comment/comment.schema'
import { THREAD_ATTRIBUTE } from '@features/memo/comment/thread-element'
import { findThreadRange } from '@features/memo/comment/thread-place'

export type MarkedThreads = {
    threads: readonly MemoThread[]
    activeId: string | null
    /** Something is being said about this place, but nobody else sees it yet. */
    draft: ThreadPlace | null
}
type MarksState = MarkedThreads & { decorations: DecorationSet }

const KEY = new PluginKey<MarksState>('threadMarks')
const NOTHING: MarkedThreads = { threads: [], activeId: null, draft: null }

const createDecorations = (state: EditorState, { threads, activeId, draft }: MarkedThreads) => {
    const places = [
        ...threads.map((thread) => ({ place: thread, id: thread.id, isActive: thread.id === activeId })),
        ...(draft === null ? [] : [{ place: draft, id: null, isActive: true }]),
    ]
    const decorations = places.flatMap(({ place, id, isActive }) => {
        const range = findThreadRange(state, place)
        if (range === null) return []
        const attributes = {
            class: ['memo-thread', range.isBlock && 'is-block', isActive && 'is-active'].filter(Boolean).join(' '),
            ...(id === null ? {} : { [THREAD_ATTRIBUTE]: id }),
        }
        return [range.isBlock ? Decoration.node(range.from, range.to, attributes) : Decoration.inline(range.from, range.to, attributes)]
    })
    return DecorationSet.create(state.doc, decorations)
}

/** Colors the text that people talk about. The colors are not part of the text. */
export const ThreadMarks = Extension.create({
    name: 'threadMarks',
    addProseMirrorPlugins: () => [
        new Plugin<MarksState>({
            key: KEY,
            state: {
                init: () => ({ ...NOTHING, decorations: DecorationSet.empty }),
                apply: (tr, value, _oldState, state) => {
                    const marked: MarkedThreads | undefined = tr.getMeta(KEY)
                    if (marked !== undefined) return { ...marked, decorations: createDecorations(state, marked) }
                    if (!tr.docChanged) return value
                    /** What comes from elsewhere replaces whole blocks, and what was mapped would be gone with them. */
                    const decorations = isChangeOrigin(tr) ? createDecorations(state, value) : value.decorations.map(tr.mapping, tr.doc)
                    return { ...value, decorations }
                },
            },
            props: { decorations: (state) => KEY.getState(state)?.decorations },
        }),
    ],
})

export const showThreads = ({ view }: Editor, marked: MarkedThreads) => {
    if (!view.isDestroyed) view.dispatch(view.state.tr.setMeta(KEY, marked).setMeta('addToHistory', false))
}

export const showThreadText = ({ view }: Editor, threadId: string) => {
    view.dom.querySelector(`[${THREAD_ATTRIBUTE}="${CSS.escape(threadId)}"]`)?.scrollIntoView({ block: 'center' })
}
