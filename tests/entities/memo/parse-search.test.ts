import { describe, expect, test } from 'bun:test'
import { parseSearch } from '@entities/memo/search/parse-search'

const TODAY = '2026-12-29'
const lastDays = (last: number, field = 'editedAt') => ({ field, operator: 'within', value: { last, unit: 'day' } })
const read = (text: string, kept: string[] = []): unknown[] => {
    const { words, phrases } = parseSearch(text, TODAY, kept)
    return [words, ...phrases.map(({ condition }) => condition)]
}

describe('words that stand for a condition', () => {
    test.each([
        ['회의 지난주', ['회의', lastDays(7)]],
        ['3일 안에 고친 회의', ['회의', lastDays(3)]],
        ['최근 30일 만든', ['', lastDays(30, 'createdAt')]],
        ['어제 고친', ['', { field: 'editedAt', operator: 'is', value: '2026-12-28' }]],
        ['이번 달에 쓴', ['', { field: 'createdAt', operator: 'within', value: { this: 'month' } }]],
        ['사진이 있는 여행', ['여행', { field: 'attachment', operator: 'any_of', value: ['image'] }]],
        ['체크 안 한', ['', { field: 'checklist', operator: 'is', value: 'unchecked' }]],
        ['#일/회의 고정한', ['', { field: 'pinned', operator: 'is', value: true }, { field: 'tag', operator: 'all_of', value: ['일/회의'] }]],
        ['trip edited yesterday', ['trip', { field: 'editedAt', operator: 'is', value: '2026-12-28' }]],
        ['last 14 days with photos', ['', lastDays(14), { field: 'attachment', operator: 'any_of', value: ['image'] }]],
        ['先週編集した 会議', ['会議', lastDays(7)]],
    ])('%s', (text, expected) => expect(read(text)).toEqual(expected))

    test('ordinary words stay words', () => {
        expect(read('제주 3일')).toEqual(['제주 3일'])
        expect(read('오늘 할 일')).toEqual(['오늘 할 일'])
        expect(read('지난주말')).toEqual(['지난주말'])
        expect(read('#2026 #1')).toEqual(['#2026 #1'])
    })

    test('a phrase that was taken back is words again', () => {
        expect(read('지난주 회의', ['지난주'])).toEqual(['지난주 회의'])
    })
})
