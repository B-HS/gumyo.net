import { expect, test } from 'bun:test'
import { createBatches, type IngestItem, toIngestItem } from '@scripts/trender/batch'

const MIB = 1024 * 1024
const REPLACEMENT = String.fromCodePoint(0xfffd)
const ITEM = { url: 'https://example.com/a', titleOriginal: '제목', lang: 'ko', publishedAt: null, summary: '요약', content: '본문' } as const

const createItems = (count: number, content: string): IngestItem[] => Array.from({ length: count }, () => toIngestItem({ ...ITEM, content }))

test('hub 가 받는 칸만 보내고 제목을 자르지 않는다', () => {
    const titleOriginal = '가'.repeat(600)
    expect(toIngestItem({ ...ITEM, titleOriginal })).toEqual({
        url: ITEM.url,
        titleOriginal,
        lang: 'ko',
        publishedAt: null,
        contentOriginal: '본문',
    })
})

test('반쪽만 남은 이모지를 고친다', () => {
    const half = String.fromCodePoint(0x1f600).slice(0, 1)
    const { titleOriginal, contentOriginal } = toIngestItem({ ...ITEM, titleOriginal: `가${half}`, content: half })
    expect(titleOriginal).toBe(`가${REPLACEMENT}`)
    expect(contentOriginal).toBe(REPLACEMENT)
})

test('본문은 UTF-8 로 1MiB 까지 보내고 넘으면 null 이다', () => {
    const longest = `${'가'.repeat((MIB - 1) / 3)}a`
    expect(toIngestItem({ ...ITEM, content: longest }).contentOriginal).toBe(longest)
    expect(toIngestItem({ ...ITEM, content: `${longest}a` }).contentOriginal).toBeNull()
})

test('50개와 4MiB 를 넘지 않게 나누고 순서를 지킨다', () => {
    expect(createBatches(createItems(120, '본문')).map(({ length }) => length)).toEqual([50, 50, 20])

    const large = createItems(9, 'a'.repeat(MIB))
    const batches = createBatches(large)
    expect(batches.map(({ length }) => length)).toEqual([3, 3, 3])
    expect(batches.flat()).toEqual(large)
})

test('글이 없으면 빈 묶음 하나다', () => {
    expect(createBatches([])).toEqual([[]])
})
