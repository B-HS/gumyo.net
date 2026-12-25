import { describe, expect, test } from 'bun:test'
import { createEmptyResumeContent } from '@entities/gumyo/resume-document/resume-content.schema'
import { RESUME_TYPES } from '@entities/japanese-resume/own-resume.schema'
import { LOGIN_COOKIE, setUpFakeHub, TIMESTAMP } from '@tests/support/fake-hub'

const { createResumeAction, deleteAnyResumeAction, deleteResumeAction, setResumeVisibilityAction, updateResumeAction } =
    await import('@entities/gumyo/resume-document/resume-document.action')

const hub = setUpFakeHub()

const WEB_TAGS = ['web-resume']
const UPDATED = { success: true, updatedAt: TIMESTAMP, revision: '7.2' } as const

const listExpectedTags = (type: string) => (type === 'web' ? WEB_TAGS : [])

describe.each(RESUME_TYPES)('%s 의 캐시', (type) => {
    const data = createEmptyResumeContent(type)

    test('만들기, 내용 고치기, 삭제는 웹 이력서일 때만 비운다', async () => {
        hub.answer({ id: 7 })
        expect(await createResumeAction({ type, title: '시험', isPublic: false, data })).toEqual({ success: true, data: { id: 7 } })
        expect(hub.requests[0]).toMatchObject({ method: 'POST', url: '/api/resume', cookie: LOGIN_COOKIE })
        expect(hub.requests[0]?.body).toEqual({ type, title: '시험', isPublic: false, data })
        expect(hub.readExpiredTags()).toEqual(listExpectedTags(type))

        hub.answer(UPDATED)
        expect(await updateResumeAction(7, { type, data, revision: '7.1' })).toEqual({ success: true, data: UPDATED })
        expect(hub.requests[1]?.body).toEqual({ data, revision: '7.1' })
        expect(hub.readExpiredTags()).toEqual([...listExpectedTags(type), ...listExpectedTags(type)])

        hub.answer({ success: true })
        expect(await deleteResumeAction(7, type)).toMatchObject({ success: true })
        expect(hub.requests[2]).toMatchObject({ method: 'DELETE', url: '/api/resume/7' })
        expect(hub.readExpiredTags()).toHaveLength(listExpectedTags(type).length * 3)
    })
})

test('제목과 공개 여부만 고치면 내용을 보내지 않고 캐시를 비우지 않는다', async () => {
    hub.answer(UPDATED)

    await updateResumeAction(7, { type: 'web', title: ' 새 제목 ', isPublic: true, revision: '7.1', force: true })

    expect(hub.requests).toMatchObject([{ method: 'PATCH', url: '/api/resume/7' }])
    expect(hub.requests[0]?.body).toEqual({ title: '새 제목', isPublic: true, revision: '7.1', force: true })
    expect(hub.readExpiredTags()).toEqual([])
})

test('관리자의 공개 전환은 받은 값을 보내고 캐시를 비우지 않는다', async () => {
    const resume = {
        id: 7,
        userId: 'user-1',
        userEmail: 'user@example.com',
        type: 'web',
        title: '시험',
        isPublic: false,
        isShownOnSite: true,
        createdAt: TIMESTAMP,
        updatedAt: TIMESTAMP,
    }
    hub.answer(resume)

    expect(await setResumeVisibilityAction(7, false)).toMatchObject({ success: true, data: resume })
    expect(hub.requests).toMatchObject([{ method: 'PATCH', url: '/api/resume/admin/7', body: { isPublic: false } }])
    expect(hub.readExpiredTags()).toEqual([])
})

test('표시 중인 이력서의 관리자 삭제는 force 를 고른 때만 보낸다', async () => {
    hub.reject('RESUME_SHOWN_ON_SITE', 409)
    expect(await deleteAnyResumeAction(7, 'web')).toMatchObject({ success: false, error: { code: 'RESUME_SHOWN_ON_SITE', status: 409 } })
    expect(hub.readExpiredTags()).toEqual([])

    hub.answer({ id: 7 })
    expect(await deleteAnyResumeAction(7, 'web', true)).toEqual({ success: true, data: { id: 7 } })
    expect(hub.requests.map(({ url }) => url)).toEqual(['/api/resume/admin/7', '/api/resume/admin/7?force=true'])
    expect(hub.readExpiredTags()).toEqual(WEB_TAGS)
})

test('저장이 충돌하면 코드를 전하고 캐시를 비우지 않는다', async () => {
    hub.reject('RESUME_CONFLICT', 409)

    expect(await updateResumeAction(7, { type: 'web', data: createEmptyResumeContent('web'), revision: '7.0' })).toMatchObject({
        success: false,
        error: { code: 'RESUME_CONFLICT', status: 409 },
    })
    expect(hub.readExpiredTags()).toEqual([])
})

test.each([
    ['다른 종류의 내용', () => updateResumeAction(7, { type: 'web', data: createEmptyResumeContent('cv') })],
    ['빈 제목', () => createResumeAction({ type: 'cv', title: ' ', isPublic: false, data: createEmptyResumeContent('cv') })],
    ['틀린 번호', () => deleteAnyResumeAction(0, 'web', true)],
    ['boolean 이 아닌 force', () => deleteAnyResumeAction(7, 'web', JSON.parse('"true"'))],
])('%s 은 hub 에 보내지 않는다', async (_, action) => {
    expect(await action()).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR', status: 400 } })
    expect(hub.requests).toEqual([])
})
