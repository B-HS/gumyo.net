import { expect, test } from 'bun:test'
import type { MemoProperty } from '@entities/memo/database/database.schema'
import { canFillByAi, createFillMessages, readFillAnswer } from '@features/memo/ai-writing/fill-task'

const createProperty = (changes: Partial<MemoProperty>) =>
    ({ id: 'p', name: '분류', type: 'select', options: [], config: {}, ...changes }) as unknown as MemoProperty
const KIND = createProperty({
    options: [
        { id: 'food', name: '먹을 곳', color: 'red', group: null, position: 'a0' },
        { id: 'stay', name: '묵을 곳', color: 'blue', group: null, position: 'a1' },
    ],
})
const ROWS = [
    { id: 'a', title: '돌담 식당', facts: [{ name: '전화', value: '064' }], text: '점심이 맛있다.' },
    { id: 'b', title: '바다 민박', facts: [], text: '' },
    { id: 'c', title: '모름', facts: [], text: '' },
]

test('고를 수 있는 값과 행이 말하는 것을 번호와 함께 보낸다', () => {
    const [, request] = createFillMessages(KIND, '어떤 곳인지', ROWS)
    expect(request?.content).toContain('"먹을 곳", "묵을 곳"')
    expect(request?.content).toContain('[1] 돌담 식당\n전화: 064\n점심이 맛있다.\n\n[2] 바다 민박')
})

test('속성에 맞는 값만 읽고, 모른다고 한 행과 없는 선택지는 뺀다', () => {
    const read = (answer: string) => readFillAnswer(KIND, ROWS, answer).map(({ rowId, value }) => [rowId, value])
    expect(read('[1] 먹을 곳\n[2] 묵을 곳\n[3] -')).toEqual([
        ['a', { select: 'food' }],
        ['b', { select: 'stay' }],
    ] as never)
    expect(read('[1] 볼 곳\n설명\n[7] 먹을 곳')).toEqual([])
    const number = createProperty({ type: 'number' })
    expect(readFillAnswer(number, ROWS, '[1] 12,000\n[2] 모름')).toEqual([{ rowId: 'a', written: '12,000', value: { number: 12000 } }])
})

test('계산으로 나오는 속성과 사람, 파일은 채우지 않는다', () => {
    expect(['text', 'date', 'formula', 'person', 'files', 'title'].filter((type) => canFillByAi(createProperty({ type: type as never })))).toEqual([
        'text',
        'date',
    ])
})
