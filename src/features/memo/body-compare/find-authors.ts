import type { JSONContent } from '@tiptap/core'
import type { Node as BodyNode } from '@tiptap/pm/model'
import { createKeyReader, matchKeys, readBody } from '@features/memo/body-compare/compare-bodies'

/** Whoever has left a version, with the text as it was then. */
export type AuthoredVersion = { userName: string | null; update: Uint8Array }

/** Where a line stands that somebody has written. `author` is a place in the list of authors. */
export type AuthorRange = { from: number; to: number; author: number }

export type AuthoredBody = { content: JSONContent; authors: readonly string[]; ranges: readonly AuthorRange[] }

type Line = { from: number; to: number; node: BodyNode }

const isLine = (node: BodyNode) => node.isTextblock || (node.isBlock && node.isAtom) || node.type.name === 'tableRow'

const listLines = (body: BodyNode): readonly Line[] => {
    const lines: Line[] = []
    body.descendants((node, from) => {
        if (isLine(node)) lines.push({ from, to: from + node.nodeSize, node })
        return !isLine(node)
    })
    return lines
}

/**
 * Tells who has written each line of the first version. A line belongs to the one who has left the version that it first stands in.
 * `readNext` gives the version before, and `null` when no more should be read. What was there already then has no author.
 */
export const findAuthors = async (newest: AuthoredVersion, readNext: () => Promise<AuthoredVersion | null>): Promise<AuthoredBody> => {
    const readKey = createKeyReader()
    const body = readBody(newest.update)
    const lines = listLines(body)
    const names = new Map<string, number>()
    const ranges: AuthorRange[] = []

    const claim = (line: Line, name: string | null) => {
        if (name === null || line.node.content.size === 0) return
        const author = names.get(name) ?? names.size
        names.set(name, author)
        ranges.push({ from: line.from, to: line.to, author })
    }

    const state = { userName: newest.userName, open: lines.map((line) => ({ line, key: readKey(line.node) })) }
    while (state.open.length > 0) {
        const earlier = await readNext()
        if (earlier === null) break
        const keys = listLines(readBody(earlier.update)).map(({ node }) => readKey(node))
        const kept = new Set(
            matchKeys(
                state.open.map(({ key }) => key),
                keys,
            ).map(([index]) => index),
        )
        state.open.filter((_line, index) => !kept.has(index)).forEach(({ line }) => claim(line, state.userName))
        state.open = state.open.filter((_line, index) => kept.has(index))
        state.userName = earlier.userName
    }
    return { content: body.toJSON(), authors: [...names.keys()], ranges: ranges.toSorted((left, right) => left.from - right.from) }
}
