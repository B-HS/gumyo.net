import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { getBookmarkedArticles, getMarks, markArticleViewed, setBookmark } from '@entities/trender/mark/mark.api'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const createMarks = (viewedArticleIds: number[] = []) => ({ viewedArticleIds, bookmarkedArticleIds: [], bookmarkedReportIds: [] })

const readPath = (path: string | undefined) => decodeURIComponent(path ?? '')

afterEach(() => {
    mock.restore()
})

describe('표시 조회', () => {
    test('기사와 리포트를 요청 하나로 묻고 로그인 쿠키를 함께 보낸다', async () => {
        const calls = stubHub(() => createDataResponse(createMarks([1])))

        expect(await getMarks({ articleIds: [1, 2], reportIds: [3] })).toEqual(createMarks([1]))
        expect(calls.map(({ path }) => readPath(path))).toEqual(['/api/trender/marks?articleIds=1,2&reportIds=3'])
        expect(calls[0]?.init.credentials).toBe('include')
    })

    test('100개를 넘으면 나누어 묻고 합친다', async () => {
        const articleIds = Array.from({ length: 101 }, (_, index) => index + 1)
        const calls = stubHub(({ path }) => createDataResponse(createMarks(readPath(path).includes('articleIds=101') ? [101] : [1])))

        expect(await getMarks({ articleIds, reportIds: [3] })).toEqual(createMarks([1, 101]))
        expect(calls.map(({ path }) => readPath(path))).toEqual([
            `/api/trender/marks?articleIds=${articleIds.slice(0, 100).join(',')}&reportIds=3`,
            '/api/trender/marks?articleIds=101',
        ])
    })

    test('응답의 모양이 다르면 실패한다', async () => {
        spyOn(console, 'error').mockImplementation(() => undefined)
        stubHub(() => createDataResponse({ viewedArticleIds: ['1'] }))

        await expect(getMarks({ articleIds: [1] })).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
    })
})

test('북마크 목록은 커서를 그대로 돌려보낸다', async () => {
    const calls = stubHub(() => createDataResponse({ articles: [], nextCursor: null }))

    await getBookmarkedArticles('')
    await getBookmarkedArticles('1798081200000_1234')
    expect(calls.map(({ path }) => path)).toEqual(['/api/trender/bookmarks', '/api/trender/bookmarks?cursor=1798081200000_1234'])
})

describe('표시 변경', () => {
    test('종류와 켜고 끔에 맞는 주소와 방법으로 본문 없이 보낸다', async () => {
        const calls = stubHub(({ method, path }) => createDataResponse(path.endsWith('/view') ? { viewed: true } : { bookmarked: method === 'PUT' }))

        await setBookmark({ type: 'article', id: 7 }, true)
        await setBookmark({ type: 'report', id: 7 }, false)
        await markArticleViewed(7)
        expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([
            ['PUT', '/api/trender/articles/7/bookmark', undefined],
            ['DELETE', '/api/trender/reports/7/bookmark', undefined],
            ['PUT', '/api/trender/articles/7/view', undefined],
        ])
    })

    test('hub 가 거절하면 실패한다', async () => {
        stubHub(() => createErrorResponse(401, 'UNAUTHORIZED', '로그인이 필요합니다'))

        await expect(setBookmark({ type: 'article', id: 7 }, true)).rejects.toMatchObject({ status: 401 })
    })
})
