import { describe, expect, test } from 'bun:test'
import { truncateText } from '@shared/lib/truncate-text'

const MAX_LENGTH = 80
const ELLIPSIS = '…'

describe('truncateText', () => {
    test('이어진 공백과 줄바꿈을 한 칸으로 줄이고 앞뒤를 다듬는다', () => {
        expect(truncateText('  첫 줄\n\n둘째\t\t줄   끝  ', MAX_LENGTH)).toBe('첫 줄 둘째 줄 끝')
        expect(truncateText(' \n\t ', MAX_LENGTH)).toBe('')
    })

    test('상한과 같은 길이는 자르지 않는다', () => {
        const text = '가'.repeat(MAX_LENGTH)

        expect(truncateText(text, MAX_LENGTH)).toBe(text)
        expect(truncateText(text, MAX_LENGTH, { ellipsis: ELLIPSIS })).toBe(text)
    })

    test('상한을 넘으면 말줄임표를 포함해 상한까지만 남긴다', () => {
        const text = '가'.repeat(MAX_LENGTH + 1)

        expect(truncateText(text, MAX_LENGTH)).toBe('가'.repeat(MAX_LENGTH))
        expect(truncateText(text, MAX_LENGTH, { ellipsis: ELLIPSIS })).toBe(`${'가'.repeat(MAX_LENGTH - 1)}${ELLIPSIS}`)
        expect(truncateText('abcdef', 5, { ellipsis: '...' })).toBe('ab...')
    })

    test('자른 끝에 빈칸을 남기지 않는다', () => {
        const head = '가'.repeat(MAX_LENGTH - 1)

        expect(truncateText(`${head} 나`, MAX_LENGTH)).toBe(head)
        expect(truncateText('가나 다라', 4, { ellipsis: ELLIPSIS })).toBe(`가나${ELLIPSIS}`)
    })

    test('이모지를 반으로 자르지 않는다', () => {
        expect(truncateText('😀'.repeat(4), 3)).toBe('😀😀😀')
        expect(truncateText('😀'.repeat(4), 3, { ellipsis: ELLIPSIS })).toBe(`😀😀${ELLIPSIS}`)
    })
})
