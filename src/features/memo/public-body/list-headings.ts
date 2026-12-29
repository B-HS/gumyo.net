import type { PublicNode } from '@entities/memo/publication/public-page.schema'
import { readNumber, readPlainText, readText } from '@features/memo/public-body/read-attributes'

export type PublicHeading = { id: string; level: number; text: string }

const LISTED_LEVELS = 3
const CONTAINERS: readonly string[] = ['columnList', 'column', 'syncedBlock', 'callout']

/** The headings to jump to, in their order. */
export const listHeadings = (nodes: readonly PublicNode[]): readonly PublicHeading[] =>
    nodes.flatMap((node) => {
        if (CONTAINERS.includes(node.type)) return listHeadings(node.content ?? [])
        const id = readText(node, 'id')
        const level = readNumber(node, 'level') ?? 1
        const text = readPlainText(node).trim()
        return node.type !== 'heading' || id === null || level > LISTED_LEVELS || text === '' ? [] : [{ id, level, text }]
    })
