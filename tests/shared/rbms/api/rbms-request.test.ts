import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { z } from 'zod'
import { fetchRbms, sendRbms } from '@shared/rbms/api/rbms-request'
import { type HubCall, stubHub } from '@tests/support/stub-hub'

const LANGUAGE_HEADER = 'X-Site-Language'

let calls: HubCall[] = []

const openPage = (path: string) => window.history.replaceState(null, '', path)

beforeEach(() => {
    calls = stubHub(() => Response.json(null))
})

afterEach(() => {
    mock.restore()
    openPage('/')
    document.cookie = 'NEXT_LOCALE=; max-age=0'
})

test.each([
    ['/ja/ai?tab=report', 'ja'],
    ['/en', 'en'],
    ['/', 'ko'],
    ['/tables/ja', 'ko'],
])('%s 에서 보내는 요청은 모두 화면의 언어 %s 를 적는다', async (path, language) => {
    openPage(path)
    await fetchRbms('/fe/courses', z.null(), { page: 1 })
    await sendRbms('/fe/me/ai/report', z.null(), { method: 'POST', body: {} })

    expect(calls.map(({ method, path: sentPath, headers }) => [method, sentPath, headers.get(LANGUAGE_HEADER)])).toEqual([
        ['GET', '/api/fe/courses?page=1', language],
        ['POST', '/api/fe/me/ai/report', language],
    ])
})

test('다른 탭이 언어를 바꿔 쿠키가 달라져도 이 탭의 언어를 적는다', async () => {
    openPage('/ja/ai')
    document.cookie = 'NEXT_LOCALE=en'
    await fetchRbms('/fe/me/ai/report', z.null())

    expect(calls[0]?.headers.get(LANGUAGE_HEADER)).toBe('ja')
})

test('부르는 쪽이 넘긴 머리글을 지우지 않는다', async () => {
    await sendRbms('/fe/account/link', z.null(), { method: 'DELETE', headers: { 'X-Viewer': 'user-1' } })

    expect([calls[0]?.headers.get('X-Viewer'), calls[0]?.headers.get(LANGUAGE_HEADER)]).toEqual(['user-1', 'ko'])
})
