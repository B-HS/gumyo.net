import { describe, expect, test } from 'bun:test'
import { getBoardListPathname, getBoardPostPathname } from '@entities/iidx-rank/board/board-page'

describe('게시판 경로', () => {
    test('첫 페이지는 쿼리 없이, 2페이지부터는 page 쿼리를 붙입니다', () => {
        expect(getBoardListPathname(1)).toBe('/board')
        expect(getBoardListPathname(2)).toBe('/board?page=2')
    })

    test('게시글 경로는 게시판 아래에 id를 붙입니다', () => {
        expect(getBoardPostPathname('abc')).toBe('/board/abc')
    })
})
