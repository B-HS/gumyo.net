import { describe, expect, test } from 'bun:test'
import { createWebResume } from '@tests/support/create-web-resume'
import { LOGIN_COOKIE, setUpFakeHub, TIMESTAMP } from '@tests/support/fake-hub'

const { getWebResume, WEB_RESUME_CACHE_TAG } = await import('@entities/web-resume/web-resume.server')
const { updateWebResumeAction } = await import('@entities/web-resume/web-resume.action')

const hub = setUpFakeHub()

const webResume = createWebResume()

test('공개 이력서를 쿠키 없이 읽고 web-resume 태그로 60초 저장한다', async () => {
    const resume = { webResume, updatedAt: TIMESTAMP, revision: '1.1' }
    hub.answer(resume)

    expect(await getWebResume()).toEqual(resume)
    expect(hub.requests).toEqual([{ method: 'GET', url: '/api/resume/public/web', cookie: null, visitor: null }])
    expect(hub.readFetchOptions()).toMatchObject({ next: { revalidate: 60, tags: ['web-resume'] } })
})

describe('updateWebResumeAction', () => {
    test('검사한 이력서를 보내고 hub 가 성공을 답하면 태그를 비운다', async () => {
        hub.answer({ success: true })

        expect(await updateWebResumeAction({ ...webResume, role: 'admin' })).toEqual({ success: true, data: { success: true } })
        expect(hub.requests).toMatchObject([{ method: 'PATCH', url: '/api/resume/web', cookie: LOGIN_COOKIE }])
        expect(hub.requests[0]?.body).toEqual(webResume)
        expect(hub.readExpiredTags()).toEqual([WEB_RESUME_CACHE_TAG])
    })

    test('편집을 시작한 revision 을 함께 보내고, hub 가 충돌로 거절하면 태그를 비우지 않는다', async () => {
        hub.reject('RESUME_CONFLICT', 409)

        expect(await updateWebResumeAction({ ...webResume, revision: '1.1' })).toMatchObject({
            success: false,
            error: { code: 'RESUME_CONFLICT', status: 409 },
        })
        expect(hub.requests[0]?.body).toEqual({ ...webResume, revision: '1.1' })
        expect(hub.readExpiredTags()).toEqual([])
    })

    test('형식이 틀리면 보내지 않는다', async () => {
        expect(await updateWebResumeAction({ ...webResume, labels: {} })).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
        expect(hub.requests).toEqual([])
    })

    test.each([{ blog: 'javascript:alert(1)' }, { github: 'example.com/a' }, { email: 'user@' }])('%j 는 보내지 않는다', async (changes) => {
        const input = createWebResume({ profile: { ...webResume.profile, ...changes } })

        expect(await updateWebResumeAction(input)).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
        expect(hub.requests).toEqual([])
        expect(hub.readExpiredTags()).toEqual([])
    })

    test('hub 가 거절하면 태그를 비우지 않는다', async () => {
        hub.reject('FORBIDDEN', 403)

        expect(await updateWebResumeAction(webResume)).toMatchObject({ success: false, error: { code: 'FORBIDDEN', status: 403 } })
        expect(hub.readExpiredTags()).toEqual([])
    })
})
