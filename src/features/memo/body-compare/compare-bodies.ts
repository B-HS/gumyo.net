import { getSchema, type JSONContent } from '@tiptap/core'
import { Fragment, type Node as BodyNode } from '@tiptap/pm/model'
import { yXmlFragmentToProseMirrorRootNode } from '@tiptap/y-tiptap'
import * as Y from 'yjs'
import { BODY_FIELD } from '@entities/memo/body/body-document'
import { BODY_SCHEMA_EXTENSIONS } from '@features/memo/body-schema/body-schema-extensions'

/** `same` is on the outermost blocks in which nothing has changed. */
export type BodyChange = 'added' | 'removed' | 'same'

/** Where a block stands in the text that shows both sides. */
export type BodyChangeRange = { from: number; to: number; change: BodyChange }

export type BodyComparison = {
    /** Both texts in one, with what was removed before what took its place. */
    content: JSONContent
    ranges: readonly BodyChangeRange[]
    addedLines: number
    removedLines: number
}

type Marks = Map<BodyNode, Exclude<BodyChange, 'same'>>
type Siblings = readonly BodyNode[]

/** Their children are compared one by one. Everything else has changed as a whole. */
const CONTAINERS: readonly string[] = [
    'bulletList',
    'orderedList',
    'taskList',
    'table',
    'detailsContent',
    'columnList',
    'column',
    'tabList',
    'tab',
    'callout',
]
/** Their first line says which one they are. What is below it is compared. */
const HEADED_CONTAINERS: readonly string[] = ['listItem', 'taskItem', 'details']
/** Above this the browser would stand still, so everything between the first and the last change counts as changed. */
const MAX_CELLS = 4_000_000

const schema = getSchema([...BODY_SCHEMA_EXTENSIONS])

const listChildren = (node: BodyNode): Siblings => Array.from({ length: node.childCount }, (_, index) => node.child(index))

/** Two blocks with the same key look the same. Their ids do not matter, because a block that was typed again has a new one. */
export const createKeyReader = () => {
    const keys = new WeakMap<BodyNode, string>()
    return (node: BodyNode) => {
        const known = keys.get(node)
        if (known !== undefined) return known
        const key = JSON.stringify(node.toJSON(), (name, value: unknown) => (name === 'id' ? undefined : value))
        keys.set(node, key)
        return key
    }
}

/** The longest row of keys that both have in the same order, as pairs of places. */
export const matchKeys = (left: readonly string[], right: readonly string[]): readonly (readonly [number, number])[] => {
    if (left.length === 0 || right.length === 0 || left.length * right.length > MAX_CELLS) return []

    const width = right.length + 1
    const lengths = new Uint32Array((left.length + 1) * width)
    const at = (row: number, column: number) => lengths[row * width + column] ?? 0
    for (let row = left.length - 1; row >= 0; row -= 1)
        for (let column = right.length - 1; column >= 0; column -= 1)
            lengths[row * width + column] =
                left[row] === right[column] ? at(row + 1, column + 1) + 1 : Math.max(at(row + 1, column), at(row, column + 1))

    const pairs: [number, number][] = []
    const place = { row: 0, column: 0 }
    while (place.row < left.length && place.column < right.length) {
        if (left[place.row] === right[place.column]) {
            pairs.push([place.row, place.column])
            place.row += 1
            place.column += 1
        } else if (at(place.row + 1, place.column) >= at(place.row, place.column + 1)) place.row += 1
        else place.column += 1
    }
    return pairs
}

const createMerger = (marks: Marks) => {
    const readKey = createKeyReader()

    const isSame = (left: BodyNode | undefined, right: BodyNode | undefined) =>
        left !== undefined && right !== undefined && readKey(left) === readKey(right)

    /** Whether two blocks are the same one with other things in it. */
    const isSameContainer = (left: BodyNode, right: BodyNode) => {
        if (left.type !== right.type) return false
        if (CONTAINERS.includes(left.type.name)) return true
        if (!HEADED_CONTAINERS.includes(left.type.name) || left.attrs.checked !== right.attrs.checked) return false
        return isSame(left.firstChild ?? undefined, right.firstChild ?? undefined)
    }

    const mark = (nodes: Siblings, change: 'added' | 'removed') => nodes.forEach((node) => marks.set(node, change))

    /** Puts together what stands between two blocks that have not changed. */
    const mergeChanged = (left: Siblings, right: Siblings): Siblings => {
        const pair = right
            .map((node, rightIndex) => ({ node, rightIndex, leftIndex: left.findIndex((other) => isSameContainer(other, node)) }))
            .find(({ leftIndex }) => leftIndex >= 0)
        const former = pair === undefined ? undefined : left[pair.leftIndex]
        if (pair === undefined || former === undefined) {
            mark(left, 'removed')
            mark(right, 'added')
            return [...left, ...right]
        }

        return [
            ...mergeChanged(left.slice(0, pair.leftIndex), right.slice(0, pair.rightIndex)),
            pair.node.copy(Fragment.from([...merge(listChildren(former), listChildren(pair.node))])),
            ...mergeChanged(left.slice(pair.leftIndex + 1), right.slice(pair.rightIndex + 1)),
        ]
    }

    const merge = (left: Siblings, right: Siblings): Siblings => {
        const firstChange = right.findIndex((node, index) => !isSame(left[index], node))
        const headLength = firstChange < 0 ? right.length : firstChange
        const tailLimit = Math.min(left.length, right.length) - headLength
        const fromEnd = Array.from({ length: Math.max(0, tailLimit) }, (_, index) => index + 1)
        const tailChange = fromEnd.findIndex((distance) => !isSame(left.at(-distance), right.at(-distance)))
        const tailLength = tailChange < 0 ? fromEnd.length : tailChange

        const leftMiddle = left.slice(headLength, left.length - tailLength)
        const rightMiddle = right.slice(headLength, right.length - tailLength)
        const pairs = matchKeys(leftMiddle.map(readKey), rightMiddle.map(readKey))
        const middle = [...pairs, [leftMiddle.length, rightMiddle.length] as const].flatMap(([leftEnd, rightEnd], index) => {
            const [leftStart, rightStart] = pairs[index - 1]?.map((place) => place + 1) ?? [0, 0]
            return [
                ...mergeChanged(leftMiddle.slice(leftStart, leftEnd), rightMiddle.slice(rightStart, rightEnd)),
                ...rightMiddle.slice(rightEnd, rightEnd + 1),
            ]
        })
        return [...right.slice(0, headLength), ...middle, ...right.slice(right.length - tailLength)]
    }

    return merge
}

export const readBody = (update: Uint8Array) => {
    const document = new Y.Doc()
    Y.applyUpdate(document, update)
    const body = yXmlFragmentToProseMirrorRootNode(document.getXmlFragment(BODY_FIELD), schema)
    document.destroy()
    return body
}

/** What a changed block below it would not make sense without: the line of an item, or the names of the columns of a table. */
const isHeadOf = (parent: BodyNode | null, node: BodyNode, index: number) =>
    index === 0 && parent !== null && (HEADED_CONTAINERS.includes(parent.type.name) || node.firstChild?.type.name === 'tableHeader')

const countLines = (node: BodyNode) => {
    const isLine = (block: BodyNode) => block.isTextblock || (block.isBlock && block.isAtom) || block.type.name === 'tableRow'
    if (isLine(node)) return 1

    const counter = { value: 0 }
    node.descendants((child) => {
        if (isLine(child)) counter.value += 1
        return !isLine(child)
    })
    return counter.value
}

const hasMarkWithin = (node: BodyNode, marks: Marks): boolean =>
    marks.has(node) || listChildren(node).some((child) => !child.isInline && hasMarkWithin(child, marks))

/** Puts two states of a body together, line by line. Without `earlier` there is nothing to compare, and nothing is marked. */
export const compareBodies = (earlier: Uint8Array | null, later: Uint8Array): BodyComparison => {
    const body = readBody(later)
    if (earlier === null) return { content: body.toJSON(), ranges: [], addedLines: 0, removedLines: 0 }

    const marks: Marks = new Map()
    const merge = createMerger(marks)
    const merged = body.copy(Fragment.from([...merge(listChildren(readBody(earlier)), listChildren(body))]))
    const ranges: BodyChangeRange[] = []
    const lines = { added: 0, removed: 0 }
    merged.descendants((node, from, parent, index) => {
        const change = marks.get(node)
        const range = { from, to: from + node.nodeSize }
        if (change !== undefined) {
            ranges.push({ ...range, change })
            lines[change] += countLines(node)
            return false
        }
        if (!node.isBlock) return false
        if (hasMarkWithin(node, marks)) return true
        if (!isHeadOf(parent, node, index)) ranges.push({ ...range, change: 'same' })
        return false
    })
    return { content: merged.toJSON(), ranges, addedLines: lines.added, removedLines: lines.removed }
}
