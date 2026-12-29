import { type Editor, Extension } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { readButtonId } from '@entities/memo/automation/button-link'
import { getPressKey } from '@features/memo/automation/buttons-context'

type RunningState = { running: ReadonlySet<string>; decorations: DecorationSet }

const KEY = new PluginKey<RunningState>('runningButtons')
const BUSY = { 'class': 'memo-button-busy', 'aria-busy': 'true' }

const readNodeButton = (node: Node) => {
    const href: unknown = node.marks.find(({ type }) => type.name === 'link')?.attrs.href
    return typeof href === 'string' ? readButtonId(href) : null
}

const createDecorations = (doc: Node, running: ReadonlySet<string>) => {
    const decorations: Decoration[] = []
    if (running.size > 0)
        doc.descendants((node, pos) => {
            const automationId = readNodeButton(node)
            if (automationId !== null && running.has(getPressKey({ automationId, rowId: null })))
                decorations.push(Decoration.inline(pos, pos + node.nodeSize, BUSY))
        })
    return DecorationSet.create(doc, decorations)
}

/** Shows which buttons of a text are at work. */
export const RunningButtons = Extension.create({
    name: 'runningButtons',
    addProseMirrorPlugins: () => [
        new Plugin<RunningState>({
            key: KEY,
            state: {
                init: () => ({ running: new Set(), decorations: DecorationSet.empty }),
                apply: (tr, value) => {
                    const running: ReadonlySet<string> | undefined = tr.getMeta(KEY)
                    if (running === undefined && (!tr.docChanged || value.running.size === 0)) return value
                    const now = running ?? value.running
                    return { running: now, decorations: createDecorations(tr.doc, now) }
                },
            },
            props: { decorations: (state) => KEY.getState(state)?.decorations },
        }),
    ],
})

export const showRunning = ({ view }: Editor, running: ReadonlySet<string>) => {
    if (view.isDestroyed || (running.size === 0 && KEY.getState(view.state)?.running.size === 0)) return
    view.dispatch(view.state.tr.setMeta(KEY, running).setMeta('addToHistory', false))
}

/** The button that the cursor is in. */
export const readButtonAt = ({ selection: { $from } }: Editor['state']) => {
    const node = $from.parent.maybeChild($from.index())
    return node === null ? null : readNodeButton(node)
}

/** The blocks around a button, by which the hub finds where to put something. */
export const readButtonBlock = ({ doc }: Editor['state'], pos: number) => {
    const index = doc.resolve(pos).index(0)
    const readId = (at: number): string | null => {
        const id: unknown = at < 0 || at >= doc.childCount ? null : doc.child(at).attrs.id
        return typeof id === 'string' ? id : null
    }
    return { id: readId(index), previousId: readId(index - 1) }
}
