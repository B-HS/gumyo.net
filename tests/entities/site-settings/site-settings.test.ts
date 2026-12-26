import { afterAll, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import type { SiteLink } from '@entities/site-settings/site-link.schema'
import { DEFAULT_SITE_PROFILE } from '@entities/site-settings/site-settings.constant'
import { LOGIN_COOKIE, setUpFakeHub } from '@tests/support/fake-hub'

const { getAdminSiteSettings, getSiteSettings } = await import('@entities/site-settings/site-settings')
const { saveSiteSettingsAction } = await import('@entities/site-settings/site-settings.action')
const { fetchAdminSiteSettings } = await import('@entities/site-settings/site-settings.client')

const hub = setUpFakeHub()

const PROFILE = { ...DEFAULT_SITE_PROFILE, name: '홍길동', startedOn: null }
const MAIL_LINK = { id: 1, slug: 'about-1', label: '메일', href: 'mailto:hong@example.com', icon: 'mail', sortOrder: 10 } satisfies SiteLink
const GITHUB_LINK = { id: 2, slug: 'about-2', label: 'GitHub', href: 'https://example.com/hong', icon: 'github', sortOrder: 20 } satisfies SiteLink
const TOOL_LINK = { id: 3, slug: 'tools-1', label: '도구', href: 'https://example.com/tool', icon: 'box', sortOrder: 10 } satisfies SiteLink
const ADMIN_SETTINGS = { version: 'v1', profile: PROFILE, about: [{ ...MAIL_LINK, isHide: true }], tools: [{ ...TOOL_LINK, isHide: false }] }
const EMPTY_SETTINGS = { profile: DEFAULT_SITE_PROFILE, about: [], tools: [], githubHref: null }

const consoleError = spyOn(console, 'error').mockImplementation(mock())

beforeEach(() => consoleError.mockClear())

afterAll(() => consoleError.mockRestore())

describe('공개 설정', () => {
    test('쿠키 없이 받아 캐시하고 GitHub 주소를 소개 링크에서 찾는다', async () => {
        hub.answer({ profile: PROFILE, about: [MAIL_LINK, GITHUB_LINK], tools: [TOOL_LINK] })

        expect(await getSiteSettings()).toEqual({
            profile: PROFILE,
            about: [MAIL_LINK, GITHUB_LINK],
            tools: [TOOL_LINK],
            githubHref: GITHUB_LINK.href,
        })
        expect(hub.requests).toEqual([{ method: 'GET', url: '/api/blog/site-settings', cookie: null, visitor: null }])
        expect(hub.readFetchOptions()).toMatchObject({ next: { tags: ['site-settings'] } })
        expect(hub.readPageLifetimes()).toEqual([])
    })

    test('저장된 프로필이 없으면 기본 프로필이고 도구의 GitHub 링크는 쓰지 않는다', async () => {
        hub.answer({ profile: null, about: [], tools: [GITHUB_LINK] })

        expect(await getSiteSettings()).toEqual({ ...EMPTY_SETTINGS, tools: [GITHUB_LINK] })
    })

    test('모르는 아이콘은 link 로 바꾼다', async () => {
        hub.answer({ profile: PROFILE, about: [{ ...MAIL_LINK, icon: 'rocket' }], tools: [] })

        expect((await getSiteSettings()).about).toEqual([{ ...MAIL_LINK, icon: 'link' }])
    })

    test.each(['javascript:alert(1)', 'http://example.com'])('응답의 링크 주소가 %s 이면 어느 구역에서도 내보내지 않는다', async (href) => {
        hub.answer({ profile: PROFILE, about: [{ ...GITHUB_LINK, href }], tools: [] })
        expect(JSON.stringify(await getSiteSettings())).not.toContain(href)

        hub.answer({ profile: PROFILE, about: [], tools: [{ ...TOOL_LINK, href }] })
        expect(JSON.stringify(await getSiteSettings())).not.toContain(href)
        expect(hub.requests).toHaveLength(2)
    })

    test('불러오지 못하면 기본값으로 그리고 기록하며 화면을 30초만 저장한다', async () => {
        hub.reject('INTERNAL_ERROR', 500)

        expect(await getSiteSettings()).toEqual(EMPTY_SETTINGS)
        expect(consoleError).toHaveBeenCalledTimes(1)
        expect(hub.readPageLifetimes()).toEqual([30])
    })

    test('Next 가 쓰는 오류는 기본값으로 바꾸지 않고 다시 던진다', async () => {
        const signal = Object.assign(new Error('Dynamic server usage'), { digest: 'DYNAMIC_SERVER_USAGE' })
        const fetchSpy = spyOn(globalThis, 'fetch').mockRejectedValueOnce(signal)

        await expect(getSiteSettings()).rejects.toBe(signal)
        expect(consoleError).not.toHaveBeenCalled()
        fetchSpy.mockClear()
    })
})

describe('관리자 설정', () => {
    test('서버와 브라우저가 같은 주소에서 규칙에 어긋난 링크까지 받는다', async () => {
        const invalid = [
            {
                id: 9,
                slug: 'old',
                section: 'tools',
                label: '옛 링크',
                href: 'http://example.com',
                icon: 'rocket',
                sortOrder: 40,
                isHide: true,
                reason: 'href',
            },
        ]
        hub.answer({ ...ADMIN_SETTINGS, invalid })

        expect(await getAdminSiteSettings()).toEqual({ ...ADMIN_SETTINGS, invalid })
        expect(hub.requests[0]).toMatchObject({ url: '/api/blog/admin/site-settings', cookie: LOGIN_COOKIE })
        expect(await fetchAdminSiteSettings()).toEqual({ ...ADMIN_SETTINGS, invalid })
        expect(hub.requests[1]?.url).toBe('/api/blog/admin/site-settings')
        expect(hub.readFetchOptions()).toMatchObject({ credentials: 'include' })
    })

    test('읽은 version 을 보내 저장하고 site-settings 태그를 비운다', async () => {
        hub.answer({ ...ADMIN_SETTINGS, version: 'v2' })
        const input = {
            version: 'v1',
            profile: PROFILE,
            about: [{ id: 1, label: '메일', href: MAIL_LINK.href, icon: 'mail', isHide: true }],
            tools: [{ id: null, label: '새 도구', href: 'https://example.com/new', icon: 'code', isHide: false }],
        } as const

        expect(await saveSiteSettingsAction({ ...input, about: [...input.about], tools: [...input.tools] })).toEqual({
            success: true,
            data: { ...ADMIN_SETTINGS, version: 'v2' },
        })
        expect(hub.requests[0]).toMatchObject({ method: 'PUT', url: '/api/blog/admin/site-settings', body: input })
        expect(hub.readExpiredTags()).toEqual(['site-settings'])
    })

    test('덮어쓰기와 어긋난 링크 지우기를 함께 보낸다', async () => {
        hub.answer(ADMIN_SETTINGS)
        const input = { version: 'v1', force: true, removeInvalidIds: [9], profile: PROFILE, about: [], tools: [] }
        await saveSiteSettingsAction(input)

        expect(hub.requests[0]?.body).toEqual(input)
    })

    test('먼저 저장한 곳이 있으면 충돌 코드가 오고 태그를 비우지 않는다', async () => {
        hub.reject('BLOG_SITE_LINK_CONFLICT', 409)

        expect(await saveSiteSettingsAction({ version: 'v1', profile: PROFILE, about: [], tools: [] })).toMatchObject({
            success: false,
            error: { code: 'BLOG_SITE_LINK_CONFLICT', status: 409 },
        })
        expect(hub.readExpiredTags()).toEqual([])
    })
})
