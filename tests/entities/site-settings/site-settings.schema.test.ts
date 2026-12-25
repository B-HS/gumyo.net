import { describe, expect, test } from 'bun:test'
import { SITE_LINK_ICONS, SITE_LINK_INPUT_SCHEMA, type SiteLinkSection } from '@entities/site-settings/site-link.schema'
import { DEFAULT_SITE_PROFILE } from '@entities/site-settings/site-settings.constant'
import { adminSiteSettingsApiSchema, hasControlCharacter, siteSettingsSaveRequestSchema } from '@entities/site-settings/site-settings.schema'

const LINK = { id: null, label: '링크', href: 'https://example.com', icon: 'link', isHide: false }
const REQUEST = { version: 'v1', profile: DEFAULT_SITE_PROFILE, about: [], tools: [] }

const isAccepted = (changes: Record<string, unknown>) => siteSettingsSaveRequestSchema.safeParse({ ...REQUEST, ...changes }).success
const isProfileAccepted = (changes: Record<string, unknown>) => isAccepted({ profile: { ...DEFAULT_SITE_PROFILE, ...changes } })

describe('링크 입력', () => {
    test.each<[string, Record<SiteLinkSection, boolean>]>([
        ['https://example.com/a', { about: true, tools: true }],
        ['mailto:hong@example.com', { about: true, tools: false }],
        ['MAILTO:hong@example.com', { about: true, tools: false }],
        ['http://example.com', { about: false, tools: false }],
        ['javascript:alert(1)', { about: false, tools: false }],
        ['/relative', { about: false, tools: false }],
    ])('%s 는 구역마다 정해진 대로 받는다', (href, expected) => {
        expect({
            about: SITE_LINK_INPUT_SCHEMA.about.safeParse({ ...LINK, href }).success,
            tools: SITE_LINK_INPUT_SCHEMA.tools.safeParse({ ...LINK, href }).success,
        }).toEqual(expected)
    })

    test.each(['about', 'tools'] as const)('%s 구역의 주소는 500자까지다', (section) => {
        const isHrefAccepted = (length: number) =>
            SITE_LINK_INPUT_SCHEMA[section].safeParse({ ...LINK, href: 'https://example.com/'.padEnd(length, 'a') }).success

        expect(isHrefAccepted(500)).toBe(true)
        expect(isHrefAccepted(501)).toBe(false)
    })

    test('정해진 아이콘 22개만 받는다', () => {
        expect(SITE_LINK_ICONS).toHaveLength(22)
        expect(SITE_LINK_INPUT_SCHEMA.about.safeParse({ ...LINK, icon: 'rocket' }).success).toBe(false)
    })

    test('이름은 앞뒤 공백을 빼고 1자부터 100자까지다', () => {
        const parseLabel = (label: string) => SITE_LINK_INPUT_SCHEMA.about.safeParse({ ...LINK, label }).data?.label

        expect(parseLabel(' 링크 ')).toBe('링크')
        expect(parseLabel('  ')).toBeUndefined()
        expect(parseLabel('a'.repeat(100))).toHaveLength(100)
        expect(parseLabel('a'.repeat(101))).toBeUndefined()
    })

    test.each(['about', 'tools'] as const)('%s 구역은 30개까지다', (section) => {
        expect(isAccepted({ [section]: Array(30).fill(LINK) })).toBe(true)
        expect(isAccepted({ [section]: Array(31).fill(LINK) })).toBe(false)
    })
})

describe('프로필 입력', () => {
    test('시작일은 비우거나 실제로 있는 날짜여야 한다', () => {
        expect(['2024-02-29', null, '2023-02-29', '2023-2-1', ''].map((startedOn) => isProfileAccepted({ startedOn }))).toEqual([
            true,
            true,
            false,
            false,
            false,
        ])
    })

    test('로그 소개와 위치만 비울 수 있다', () => {
        const fields = ['name', 'handle', 'roleLabel', 'tagline', 'logBio', 'location']

        expect(fields.filter((field) => isProfileAccepted({ [field]: ' ' }))).toEqual(['logBio', 'location'])
    })

    test.each([
        ['name', 100],
        ['handle', 50],
        ['roleLabel', 100],
        ['tagline', 200],
        ['logBio', 200],
        ['location', 100],
    ])('%s 는 %d자까지다', (field, max) => {
        expect(isProfileAccepted({ [field]: 'a'.repeat(max) })).toBe(true)
        expect(isProfileAccepted({ [field]: 'a'.repeat(max + 1) })).toBe(false)
    })

    test.each([0x09, 0x0a, 0x7f, 0x2028, 0x2029])('글자 사이의 줄바꿈과 제어 문자(%d)를 받지 않는다', (codePoint) => {
        const value = `가${String.fromCodePoint(codePoint)}나`

        expect(hasControlCharacter(value)).toBe(true)
        expect(isProfileAccepted({ tagline: value })).toBe(false)
    })
})

describe('관리자용 설정', () => {
    test('규칙에 어긋난 링크의 slug, 순서, 숨김을 버리지 않는다', () => {
        const invalid = [
            {
                id: 4,
                slug: 'old',
                section: 'etc',
                label: '옛 링크',
                href: 'ftp://example.com',
                icon: 'rocket',
                sortOrder: 2,
                isHide: true,
                reason: 'section',
            },
        ]
        const data = { version: 'v1', profile: null, about: [], tools: [], invalid }

        expect(adminSiteSettingsApiSchema.parse({ success: true, data })).toEqual(data)
    })
})
