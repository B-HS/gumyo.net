import { describe, expect, test } from 'bun:test'
import { siteSettingsSaveRequestSchema } from '@entities/site-settings/site-settings.schema'
import { SITE_SETTINGS } from '@tests/support/site-settings-form'
import {
    createSiteLinkChange,
    createSiteLinkRemoval,
    findSiteLink,
    listFullSections,
    readSavedLinkId,
} from '@widgets/gumyo/site-link-detail/change-site-link'
import { createSiteLinkFormSchema } from '@widgets/gumyo/site-link-detail/site-link-form.schema'

const INVALID = {
    id: 9,
    slug: 'old',
    section: 'tools',
    label: '옛 도구',
    href: 'http://old.example.com',
    icon: 'link',
    sortOrder: 5,
    isHide: false,
    reason: 'href',
}
const SETTINGS = { ...SITE_SETTINGS, invalid: [INVALID, { ...INVALID, id: 8 }] }
const VALUES = { section: 'about', label: '새 이름', href: 'https://example.com/new', icon: 'link', isHide: false } as const

const readIds = ({ about, tools }: ReturnType<typeof createSiteLinkChange>) => [about.map(({ id }) => id), tools.map(({ id }) => id)]

describe('createSiteLinkChange', () => {
    test('이 링크만 제자리에서 바꾸고 나머지와 버전은 읽은 그대로 보낸다', () => {
        const request = createSiteLinkChange(SETTINGS, 1, VALUES)

        expect(request).toEqual({
            version: 'v1',
            profile: SITE_SETTINGS.profile!,
            about: [
                { id: 1, label: '새 이름', href: 'https://example.com/new', icon: 'link', isHide: false },
                { id: 2, label: '메일', href: 'mailto:haneul@example.com', icon: 'mail', isHide: false },
            ],
            tools: [{ id: 3, label: '일정', href: 'https://calendar.example.com', icon: 'calendar', isHide: true }],
        })
        expect(siteSettingsSaveRequestSchema.safeParse(request).success).toBe(true)
    })

    test('구역을 바꾸면 번호를 지키며 새 구역의 맨 뒤로 간다', () => {
        expect(readIds(createSiteLinkChange(SETTINGS, 1, { ...VALUES, section: 'tools' }))).toEqual([[2], [3, 1]])
    })

    test('어긋난 링크는 새 링크로 넣고 그 번호만 지운다', () => {
        const request = createSiteLinkChange(SETTINGS, 9, { ...VALUES, section: 'tools' })

        expect(readIds(request)).toEqual([
            [1, 2],
            [3, null],
        ])
        expect(request.removeInvalidIds).toEqual([9])
    })

    test('그사이 지워진 링크는 새 링크로 넣는다', () => {
        const request = createSiteLinkChange(SETTINGS, 77, VALUES)
        expect([readIds(request), request.removeInvalidIds]).toEqual([[[1, 2, null], [3]], undefined])
    })
})

test('지울 때 그 링크만 뺀다', () => {
    expect(readIds(createSiteLinkRemoval(SETTINGS, 2))).toEqual([[1], [3]])
    expect(createSiteLinkRemoval(SETTINGS, 2).removeInvalidIds).toBeUndefined()

    const invalidRemoval = createSiteLinkRemoval(SETTINGS, 9)
    expect([readIds(invalidRemoval), invalidRemoval.removeInvalidIds]).toEqual([[[1, 2], [3]], [9]])
})

test('같은 구역의 앞뒤와 자리를 찾는다', () => {
    expect(findSiteLink(SETTINGS, 2)?.place).toEqual({ index: 2, total: 2, previousId: 1, nextId: null })
    expect(findSiteLink(SETTINGS, 9)).toMatchObject({ slug: 'old', reason: 'href', place: null })
    expect(findSiteLink(SETTINGS, 77)).toBeNull()
})

test('새로 넣은 링크의 번호는 구역의 마지막이다', () => {
    expect([readSavedLinkId(SITE_SETTINGS, 9, 'about'), readSavedLinkId(SITE_SETTINGS, 1, 'about')]).toEqual([2, 1])
})

test('가득 찬 구역은 그 안의 링크에게는 막히지 않는다', () => {
    const about = Array.from({ length: 30 }, (_, index) => ({ ...SITE_SETTINGS.about[0]!, id: index + 1 }))
    const full = { ...SITE_SETTINGS, about, tools: [{ ...SITE_SETTINGS.tools[0]!, id: 50 }] }
    expect([listFullSections(full, 50), listFullSections(full, 1)]).toEqual([['about'], []])
    expect(createSiteLinkFormSchema(['about']).safeParse(VALUES).error?.issues[0]?.path).toEqual(['section'])
})

test.each([
    ['about', 'https://example.com', true],
    ['about', 'mailto:me@example.com', true],
    ['about', 'mailto:me', false],
    ['about', 'http://example.com', false],
    ['about', 'javascript:alert(1)', false],
    ['tools', 'https://example.com', true],
    ['tools', 'mailto:me@example.com', false],
])('%s 구역의 %s', (section, href, isAllowed) => {
    expect(createSiteLinkFormSchema([]).safeParse({ ...VALUES, section, href }).success).toBe(isAllowed)
})
