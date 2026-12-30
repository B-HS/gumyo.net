import { type Editor, Extension } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { unfoldAt } from '@features/memo/body-editor/folded-headings'
import { replaceText } from '@features/memo/body-editor/replace-text'

/** `getPageName` tells the name that a link to a memo shows, which is not in the text itself. */
export type FindQuery = { words: string; isCaseSensitive: boolean; getPageName?: (pageId: string) => string | null }

/** `isFixed` is for a place that touches the name of another memo or a tag. It is found, but other words cannot be written into it. */
type Match = { from: number; to: number; isFixed: boolean }
type Piece = { text: string; from: number; isFixed: boolean }
type FindState = FindQuery & { matches: readonly Match[]; index: number; decorations: DecorationSet }
type FindChange = Partial<FindQuery> & { index?: number }

const NOTHING: FindState = { words: '', isCaseSensitive: false, matches: [], index: 0, decorations: DecorationSet.empty }
const MATCH_CLASS = 'memo-match'
const CURRENT_CLASS = 'memo-match is-current'
/** Above this the page would only be colors. */
const MAX_MATCHES = 2_000
/** What stands between letters takes one place in the text, and so does this. */
const OBJECT_CHARACTER = '\uFFFC'
const CLOSED_DETAILS = '[data-type=detailsContent][hidden]'

const findKey = new PluginKey<FindState>('findMatches')

const readShownText = (node: Node, getPageName: FindQuery['getPageName']) => {
    if (node.type.name === 'tag') return `#${node.attrs.name}`
    const { pageId } = node.attrs
    return (node.type.name === 'pageMention' && typeof pageId === 'string' ? getPageName?.(pageId) : null) || OBJECT_CHARACTER
}

const listPieces = (block: Node, start: number, getPageName: FindQuery['getPageName']) => {
    const pieces: Piece[] = []
    block.forEach((node, offset) =>
        pieces.push({ text: node.text ?? readShownText(node, getPageName), from: start + offset, isFixed: node.text === undefined }),
    )
    return pieces
}

/** Turns a part of the shown letters of a line into places of the document. */
const findPlace = (pieces: readonly Piece[], at: number, length: number): Match => {
    const ends = pieces.reduce<number[]>((sums, { text }) => [...sums, (sums.at(-1) ?? 0) + text.length], [])
    const firstIndex = ends.findIndex((end) => end > at)
    const lastIndex = ends.findIndex((end) => end >= at + length)
    const readPlace = (index: number, letter: number, isEnd: boolean) => {
        const { from, isFixed, text } = pieces[index]
        if (isFixed) return isEnd ? from + 1 : from
        return from + letter - (ends[index] - text.length)
    }
    return {
        from: readPlace(firstIndex, at, false),
        to: readPlace(lastIndex, at + length, true),
        isFixed: pieces.slice(firstIndex, lastIndex + 1).some(({ isFixed }) => isFixed),
    }
}

/** Where the words stand. A letter that changes its length when it is written small would move the places, so such a line is compared as it is. */
export const listMatches = (doc: Node, { words, isCaseSensitive, getPageName }: FindQuery): readonly Match[] => {
    if (words === '') return []
    const wanted = isCaseSensitive ? words : words.toLowerCase()
    const matches: Match[] = []
    doc.descendants((node, pos) => {
        if (matches.length >= MAX_MATCHES) return false
        if (!node.isTextblock) return true
        const pieces = listPieces(node, pos + 1, getPageName)
        const text = pieces.map((piece) => piece.text).join('')
        const small = text.toLowerCase()
        const searched = isCaseSensitive || small.length !== text.length ? text : small
        const place = { at: searched.indexOf(wanted) }
        while (place.at !== -1 && matches.length < MAX_MATCHES) {
            const match = findPlace(pieces, place.at, wanted.length)
            if (match.to !== matches.at(-1)?.to) matches.push(match)
            place.at = searched.indexOf(wanted, place.at + wanted.length)
        }
        return false
    })
    return matches
}

const createState = (doc: Node, query: FindQuery, index: number): FindState => {
    const matches = listMatches(doc, query)
    const shownIndex = matches.length === 0 ? 0 : Math.min(index, matches.length - 1)
    const decorations = matches.map(({ from, to }, position) =>
        Decoration.inline(from, to, { class: position === shownIndex ? CURRENT_CLASS : MATCH_CLASS }),
    )
    return { ...query, matches, index: shownIndex, decorations: DecorationSet.create(doc, decorations) }
}

/** Colors what the user looks for. The colors are not part of the text. */
export const FindMatches = Extension.create({
    name: 'findMatches',
    addProseMirrorPlugins: () => [
        new Plugin<FindState>({
            key: findKey,
            state: {
                init: () => NOTHING,
                apply: (transaction, state) => {
                    const change: FindChange | undefined = transaction.getMeta(findKey)
                    if (change === undefined && (!transaction.docChanged || state.words === '')) return state
                    const { index = state.index, ...query } = change ?? {}
                    const { words, isCaseSensitive, getPageName } = state
                    return createState(transaction.doc, { words, isCaseSensitive, getPageName, ...query }, index)
                },
            },
            props: { decorations: (state) => findKey.getState(state)?.decorations },
        }),
    ],
})

export const readFound = ({ state }: Editor) => {
    const { matches, index } = findKey.getState(state) ?? NOTHING
    return { count: matches.length, index }
}

const showCurrent = ({ view }: Editor) => {
    const current = view.dom.querySelector('.memo-match.is-current')
    const closed = current?.closest(CLOSED_DETAILS)
    closed?.closest('[data-type=details]')?.querySelector<HTMLButtonElement>(':scope > button')?.click()
    current?.scrollIntoView({ block: 'center' })
}

const goTo = (editor: Editor, index: number) => {
    const { state, view } = editor
    const match = findKey.getState(state)?.matches[index]
    const tr = state.tr.setMeta(findKey, { index } satisfies FindChange)
    if (match !== undefined) tr.setSelection(TextSelection.create(state.doc, match.from, match.to))
    view.dispatch(match === undefined ? tr : unfoldAt(tr, match.from))
    showCurrent(editor)
}

/** Looks for other words, and shows the first place from the cursor on. */
export const findWords = (editor: Editor, query: FindQuery) => {
    const { state } = editor
    const first = listMatches(state.doc, query).findIndex(({ from }) => from >= state.selection.from)
    editor.view.dispatch(state.tr.setMeta(findKey, { ...query, index: Math.max(first, 0) } satisfies FindChange))
    showCurrent(editor)
}

export const stepMatch = (editor: Editor, step: -1 | 1) => {
    const { count, index } = readFound(editor)
    if (count > 0) goTo(editor, (index + step + count) % count)
}

/** Writes other words in the place that shows, in the looks of the old ones, and goes on to the next. The name of another memo stays as it is. */
export const replaceMatch = (editor: Editor, replacement: string) => {
    const { state, view } = editor
    const found = findKey.getState(state)
    const match = found?.matches[found.index]
    if (found === undefined || match === undefined) return
    if (match.isFixed) return stepMatch(editor, 1)
    view.dispatch(replaceText(state.tr, match, replacement))
    const next = findKey.getState(editor.state)?.matches.findIndex(({ from }) => from >= match.from + replacement.length) ?? -1
    goTo(editor, Math.max(next, 0))
}

/** Returns how many places were replaced. They go back in one step. */
export const replaceMatches = ({ state, view }: Editor, replacement: string) => {
    const matches = (findKey.getState(state)?.matches ?? []).filter(({ isFixed }) => !isFixed)
    const { tr } = state
    matches.toReversed().forEach((match) => replaceText(tr, match, replacement))
    if (matches.length > 0) view.dispatch(tr)
    return matches.length
}

export const stopFinding = ({ state, view, isDestroyed }: Editor) => {
    if (!isDestroyed) view.dispatch(state.tr.setMeta(findKey, { words: '', index: 0 } satisfies FindChange))
}
