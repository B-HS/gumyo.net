import { type Editor, Extension } from '@tiptap/core'
import { isChangeOrigin } from '@tiptap/extension-collaboration'
import { type EditorState, Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { TextCursor } from '@entities/memo/live/presence.schema'
import { readBinding, resolvePlace, writePlace } from '@features/memo/body-editor/text-binding'
import type { ShownPeer } from '@features/memo/presence/use-peers'

type CursorsState = { peers: readonly ShownPeer[]; decorations: DecorationSet }

const KEY = new PluginKey<CursorsState>('peerCursors')
const BEHIND_OTHERS = 10

const createCaret = ({ name, tone }: ShownPeer) => {
    const caret = document.createElement('span')
    caret.className = 'memo-peer'
    caret.dataset.peerTone = String(tone)
    caret.setAttribute('aria-hidden', 'true')
    const label = document.createElement('span')
    label.className = 'memo-peer-name'
    label.dataset.name = name
    caret.append(label)
    return caret
}

const createDecorations = (state: EditorState, peers: readonly ShownPeer[]) => {
    const binding = readBinding(state)
    if (binding === null) return DecorationSet.empty
    const end = state.doc.content.size
    const decorations = peers.flatMap((peer) => {
        if (peer.cursor === null) return []
        const anchor = resolvePlace(binding, peer.cursor.anchor)
        const head = resolvePlace(binding, peer.cursor.head)
        if (anchor === null || head === null || Math.max(anchor, head) > end) return []
        /** Another key makes the name show again when the cursor has moved. */
        const caret = Decoration.widget(head, () => createCaret(peer), {
            key: `${peer.clientId}:${peer.cursor.head}`,
            side: BEHIND_OTHERS,
            ignoreSelection: true,
        })
        if (anchor === head) return [caret]
        const chosen = { 'class': 'memo-peer-choice', 'data-peer-tone': String(peer.tone) }
        return [Decoration.inline(Math.min(anchor, head), Math.max(anchor, head), chosen), caret]
    })
    return DecorationSet.create(state.doc, decorations)
}

/** Shows where the others on the page are. Their cursors are not part of the text. */
export const PeerCursors = Extension.create({
    name: 'peerCursors',
    addProseMirrorPlugins: () => [
        new Plugin<CursorsState>({
            key: KEY,
            state: {
                init: () => ({ peers: [], decorations: DecorationSet.empty }),
                apply: (tr, value, _oldState, state) => {
                    const peers: readonly ShownPeer[] | undefined = tr.getMeta(KEY)
                    if (peers !== undefined) return { peers, decorations: createDecorations(state, peers) }
                    if (!tr.docChanged) return value
                    /** What comes from elsewhere replaces whole blocks, and what was mapped would be gone with them. */
                    const decorations = isChangeOrigin(tr) ? createDecorations(state, value.peers) : value.decorations.map(tr.mapping, tr.doc)
                    return { ...value, decorations }
                },
            },
            props: { decorations: (state) => KEY.getState(state)?.decorations },
        }),
    ],
})

export const showPeers = ({ view }: Editor, peers: readonly ShownPeer[]) => {
    if (!view.isDestroyed) view.dispatch(view.state.tr.setMeta(KEY, peers).setMeta('addToHistory', false))
}

/** Where the cursor of the user stands for the others. `null` while it is not in this text. */
export const readTextCursor = ({ view }: Editor): TextCursor | null => {
    if (view.isDestroyed || !view.hasFocus()) return null
    const binding = readBinding(view.state)
    if (binding === null) return null
    const { anchor, head } = view.state.selection
    return { anchor: writePlace(binding, anchor), head: writePlace(binding, head) }
}
