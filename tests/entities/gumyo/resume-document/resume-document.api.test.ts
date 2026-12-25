import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { resumeListQueryOptions, resumeQueryOptions } from '@entities/gumyo/resume-document/resume-document.query'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const SUMMARY = {
    id: 7,
    userId: 'user-1',
    type: 'web',
    title: '시험용 이력서',
    isPublic: false,
    isShownOnSite: true,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.123Z',
} as const
const ANY_SUMMARY = { ...SUMMARY, userEmail: 'user@example.com' } as const
const PAGINATION = { page: 2, limit: 20, total: 21, totalPages: 2 }

const createClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } })
const answerPage = (item: unknown) => () => Response.json({ success: true, data: [item], pagination: PAGINATION })

afterEach(() => {
    mock.restore()
})

test('내 목록은 내용을 뺀 요약을 조건과 함께 읽는다', async () => {
    const calls = stubHub(answerPage(SUMMARY))

    const page = await createClient().fetchQuery(resumeListQueryOptions('own', { q: '시험', type: 'web', page: 2 }))

    expect(page).toEqual({ data: [SUMMARY], pagination: PAGINATION })
    expect(calls.map(({ path }) => path)).toEqual([`/api/resume?q=${encodeURIComponent('시험')}&type=web&page=2&view=summary`])
})

test('전체 목록은 공개 여부와 사용자로 거르고 이메일을 함께 받는다', async () => {
    const calls = stubHub(answerPage(ANY_SUMMARY))

    const page = await createClient().fetchQuery(resumeListQueryOptions('all', { isPublic: false, userId: 'user-1', page: 1 }))

    expect(page.data[0]?.userEmail).toBe('user@example.com')
    expect(calls.map(({ path }) => path)).toEqual(['/api/resume/admin?isPublic=false&userId=user-1&page=1'])
})

test('상세는 스키마에 맞지 않는 옛 내용도 그대로 읽는다', async () => {
    const data = { profile: { firstName: '가상' }, count: 1.5 }
    const calls = stubHub(({ path }) => createDataResponse(path.includes('admin') ? { ...ANY_SUMMARY, data } : { ...SUMMARY, data, revision: '7.1' }))
    const client = createClient()

    expect(await client.fetchQuery(resumeQueryOptions('own', 7))).toEqual({ ...SUMMARY, data, revision: '7.1' })
    expect(await client.fetchQuery(resumeQueryOptions('all', 7))).toEqual({ ...ANY_SUMMARY, data })
    expect(calls.map(({ path }) => path)).toEqual(['/api/resume/7', '/api/resume/admin/7'])
})

test('본인과 관리자의 조회는 저장 자리가 다르다', () => {
    expect(resumeListQueryOptions('own', { page: 1 }).queryKey).not.toEqual(resumeListQueryOptions('all', { page: 1 }).queryKey)
    expect(resumeQueryOptions('own', 7).queryKey).not.toEqual(resumeQueryOptions('all', 7).queryKey)
})
