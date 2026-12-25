import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { createJapaneseResume, deleteJapaneseResume, updateJapaneseResume } from '@entities/japanese-resume/japanese-resume.api'
import {
    japaneseResumeContentsQueryOptions,
    japaneseResumeListQueryOptions,
    japaneseResumeQueryOptions,
} from '@entities/japanese-resume/japanese-resume.query'
import { createCareerHistoryContent, createJapaneseResumeContent, createResumeSummary } from '@tests/support/create-japanese-resume'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const TYPES = ['resume', 'cv', 'web'] as const
const UPDATED = { success: true, updatedAt: '2026-12-25T01:00:00.000Z', revision: '7.2' } as const

const createClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } })
const answerPage = (data: readonly unknown[], pagination = { page: 1, limit: 50, total: data.length, totalPages: 1 }) =>
    Response.json({ success: true, data, pagination })

afterEach(() => {
    mock.restore()
})

test('목록은 끝쪽까지 읽고 웹 이력서를 뺀다', async () => {
    const calls = stubHub(({ path }) => {
        const page = Number(new URLSearchParams(path.split('?')[1]).get('page'))
        return answerPage([createResumeSummary(page, TYPES[page - 1] ?? 'web')], { page, limit: 50, total: 101, totalPages: 3 })
    })

    const resumes = await createClient().fetchQuery(japaneseResumeListQueryOptions())

    expect(resumes.map(({ id, type }) => [id, type])).toEqual([
        [1, 'resume'],
        [2, 'cv'],
    ])
    expect(calls.map(({ path }) => path)).toEqual([1, 2, 3].map((page) => `/api/resume?view=summary&page=${page}&limit=50`))
})

test('종류로 거르는 목록은 같은 조회를 함께 쓴다', () => {
    const resumes = [createResumeSummary(1, 'resume'), createResumeSummary(2, 'cv')].map((resume) => ({
        ...resume,
        type: resume.id === 1 ? ('resume' as const) : ('cv' as const),
    }))
    const { queryKey, select } = japaneseResumeListQueryOptions('cv')

    expect(queryKey).toEqual(japaneseResumeListQueryOptions().queryKey)
    expect(select?.(resumes).map(({ id }) => id)).toEqual([2])
})

test('AI 가 읽는 내용은 첫 쪽만 받고 저장된 그대로 둔다', async () => {
    const data = { name: '見本', old_name: '모르는 칸' }
    const calls = stubHub(() => answerPage(TYPES.map((type, index) => ({ ...createResumeSummary(index + 1, type), data }))))

    const contents = await createClient().fetchQuery(japaneseResumeContentsQueryOptions())

    expect(calls.map(({ path }) => path)).toEqual(['/api/resume'])
    expect(contents.map(({ type }) => type)).toEqual(['resume', 'cv'])
    expect(contents[0]?.data).toEqual(data)
})

test('상세는 종류에 맞는 내용과 revision 을 주고 웹 이력서와 없는 문서는 같은 오류다', async () => {
    const client = createClient()
    const answers = new Map([
        [1, { ...createResumeSummary(1, 'resume'), data: { name: '見本' }, revision: '1.1' }],
        [2, { ...createResumeSummary(2, 'cv'), data: createCareerHistoryContent(), revision: '2.1' }],
        [3, { ...createResumeSummary(3, 'web'), data: {}, revision: '3.1' }],
    ])
    stubHub(({ path }) => {
        const answer = answers.get(Number(path.split('/').at(-1)))
        return answer ? createDataResponse(answer) : createErrorResponse(404, 'RESUME_NOT_FOUND', '없다')
    })

    expect(await client.fetchQuery(japaneseResumeQueryOptions(1))).toMatchObject({
        type: 'resume',
        data: { name: '見本', history: [] },
        revision: '1.1',
    })
    expect(await client.fetchQuery(japaneseResumeQueryOptions(2))).toMatchObject({ type: 'cv', data: createCareerHistoryContent() })
    await expect(client.fetchQuery(japaneseResumeQueryOptions(3))).rejects.toMatchObject({ code: 'RESUME_NOT_FOUND', status: 404 })
    await expect(client.fetchQuery(japaneseResumeQueryOptions(4))).rejects.toMatchObject({ code: 'RESUME_NOT_FOUND', status: 404 })
})

test('만들기, 고치기, 삭제는 쿠키와 함께 hub 로 바로 보낸다', async () => {
    const data = { ...createJapaneseResumeContent(), memo: '모르는 칸' }
    const calls = stubHub(({ method }) => {
        if (method === 'POST') return createDataResponse({ id: 7 })
        return createDataResponse(method === 'PATCH' ? UPDATED : { success: true })
    })

    expect(await createJapaneseResume({ type: 'resume', title: '시험', isPublic: false, data })).toEqual({ id: 7 })
    expect(await updateJapaneseResume(7, { title: '시험', data, isPublic: true, revision: '7.1' })).toEqual(UPDATED)
    await deleteJapaneseResume(7)

    expect(calls.map(({ method, path }) => `${method} ${path}`)).toEqual(['POST /api/resume', 'PATCH /api/resume/7', 'DELETE /api/resume/7'])
    expect(calls[0]?.body).toEqual({ type: 'resume', title: '시험', isPublic: false, data })
    expect(calls[1]?.body).toEqual({ title: '시험', data, isPublic: true, revision: '7.1' })
    expect(calls.every(({ init }) => init.credentials === 'include')).toBe(true)
})

test('틀린 번호는 보내지 않는다', async () => {
    const calls = stubHub(() => createDataResponse({ success: true }))

    await expect(deleteJapaneseResume(Number.NaN)).rejects.toThrow()
    expect(calls).toEqual([])
})
