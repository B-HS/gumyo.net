import { expect, test } from 'bun:test'
import { createBlockRows } from '@entities/memo/body/body-rows'
import type { MemoBlock } from '@entities/memo/body/body.schema'

const createBlock = (id: string, type: string, parentId: string | null = null): MemoBlock => ({ id, type, parentId, text: id, props: {} })

test('numbers each list on its own and moves in what is inside an item', () => {
    const rows = createBlockRows([
        createBlock('one', 'orderedListItem'),
        createBlock('inner', 'orderedListItem', 'one'),
        createBlock('deeper', 'paragraph', 'inner'),
        createBlock('two', 'orderedListItem'),
        createBlock('text', 'paragraph'),
        createBlock('again', 'orderedListItem'),
    ])

    expect(rows.map(({ block, depth, order }) => [block.id, depth, order])).toEqual([
        ['one', 0, 1],
        ['inner', 1, 1],
        ['deeper', 2, null],
        ['two', 0, 2],
        ['text', 0, null],
        ['again', 0, 1],
    ])
})
