import { expect, test } from 'bun:test'
import { listEmptyCells } from '@shared/lib/list-empty-cells'

const LAYOUTS = [
    { columns: 2, className: 'two' },
    { columns: 3, className: 'three' },
]

test('열 수마다 마지막 줄에 남는 자리만큼 빈칸을 만든다', () => {
    expect(listEmptyCells(4, LAYOUTS)).toEqual([
        { id: '3-0', className: 'three' },
        { id: '3-1', className: 'three' },
    ])
    expect(listEmptyCells(6, LAYOUTS)).toEqual([])
    expect(listEmptyCells(5, LAYOUTS)).toEqual([
        { id: '2-0', className: 'two' },
        { id: '3-0', className: 'three' },
    ])
})
