import { describe, expect, test } from 'bun:test'
import { DEFAULT_SITE_PROFILE } from '@entities/site-settings/site-settings.constant'
import { type AdminSiteSettings, siteSettingsSaveRequestSchema } from '@entities/site-settings/site-settings.schema'
import {
    getSiteSettingsErrorText,
    siteSettingsFormSchema,
    type SiteSettingsFormValues,
    toSiteSettingsFormValues,
    toSiteSettingsSaveRequest,
} from '@features/site-settings-form/site-settings-form.schema'
import { SITE_SETTINGS_LABELS } from '@tests/support/site-settings-form'

const VERSION = 'v1'
const LINK: SiteSettingsFormValues['about'][number] = {
    rowKey: 'link-1',
    linkId: 1,
    label: '코드 저장소',
    href: 'https://example.com/haneul',
    icon: 'github',
    isHide: false,
    isRemoved: false,
}
const VALUES: SiteSettingsFormValues = {
    profile: { name: 'Haneul Kim', handle: '@haneul', roleLabel: 'Developer', tagline: '화면', logBio: '', startedOn: '2023-04-01', location: '' },
    about: [LINK],
    tools: [{ ...LINK, rowKey: 'link-2', linkId: 2 }],
}

const readErrors = (values: SiteSettingsFormValues) =>
    siteSettingsFormSchema.safeParse(values).error?.issues.map(({ path, message }) => `${path.join('.')}: ${message}`) ?? []

const withProfile = (profile: Partial<SiteSettingsFormValues['profile']>) => ({ ...VALUES, profile: { ...VALUES.profile, ...profile } })
const withAbout = (...rows: Partial<typeof LINK>[]) => ({ ...VALUES, about: rows.map((row) => ({ ...LINK, ...row })) })

describe('siteSettingsFormSchema', () => {
    test('맞는 값은 저장 요청의 검사도 통과한다', () => {
        expect(readErrors(VALUES)).toEqual([])
        expect(siteSettingsSaveRequestSchema.safeParse(toSiteSettingsSaveRequest(VALUES, VERSION)).success).toBe(true)
    })

    test.each([
        ['필수 값이 빈칸뿐이면', { name: '   ' }, 'profile.name: profileEmpty'],
        ['한도를 넘으면', { handle: 'x'.repeat(51) }, 'profile.handle: profileTooLong'],
        ['줄바꿈이 있으면', { tagline: '한 줄\n두 줄' }, 'profile.tagline: profileControlCharacter'],
        ['없는 날이면', { startedOn: '2023-02-31' }, 'profile.startedOn: startedOnInvalid'],
    ])('프로필은 %s 막는다', (_, profile, error) => {
        expect(readErrors(withProfile(profile))).toEqual([error])
    })

    test('비울 수 있는 값과 글자 수는 저장 요청과 같게 센다', () => {
        expect(readErrors(withProfile({ logBio: '', location: '', startedOn: null, handle: '😀'.repeat(50) }))).toEqual([])
    })

    test.each([
        ['이름이 비면', { label: ' ' }, 'about.0.label: linkLabelEmpty'],
        ['이름이 길면', { label: 'x'.repeat(101) }, 'about.0.label: linkLabelTooLong'],
        ['주소가 비면', { href: '' }, 'about.0.href: linkHrefEmpty'],
        ['주소가 길면', { href: `https://example.com/${'x'.repeat(500)}` }, 'about.0.href: linkHrefTooLong'],
        ['http 주소면', { href: 'http://example.com' }, 'about.0.href: aboutHrefInvalid'],
        ['mailto: 뒤가 메일 주소가 아니면', { href: 'mailto:haneul' }, 'about.0.href: aboutHrefInvalid'],
    ])('링크는 %s 막는다', (_, row, error) => {
        expect(readErrors(withAbout(row))).toEqual([error])
    })

    test('메일 주소는 소개 구역에만 쓸 수 있다', () => {
        const row = { ...LINK, href: 'mailto:haneul@example.com' }

        expect(readErrors({ ...VALUES, about: [row] })).toEqual([])
        expect(readErrors({ ...VALUES, tools: [row] })).toEqual(['tools.0.href: toolsHrefInvalid'])
    })

    test('삭제할 줄은 검사하지 않고 개수에도 넣지 않는다', () => {
        const rows = Array.from({ length: 31 }, () => ({}))

        expect(readErrors(withAbout(...rows))).toEqual(['about: sectionFull'])
        expect(readErrors(withAbout(...rows.slice(1), { label: '', href: '', isRemoved: true }))).toEqual([])
    })
})

describe('값 변환', () => {
    const SETTINGS: AdminSiteSettings = {
        version: VERSION,
        profile: null,
        about: [{ id: 7, slug: 'code', label: '코드', href: 'https://example.com', icon: 'code', sortOrder: 0, isHide: true }],
        tools: [],
    }

    test('저장된 프로필이 없으면 기본 프로필로 시작한다', () => {
        const { profile, about } = toSiteSettingsFormValues(SETTINGS)

        expect(profile).toEqual(DEFAULT_SITE_PROFILE)
        expect(about).toEqual([
            { rowKey: 'link-7', linkId: 7, label: '코드', href: 'https://example.com', icon: 'code', isHide: true, isRemoved: false },
        ])
    })

    test('저장할 때 앞뒤 빈칸과 삭제할 줄을 뺀다', () => {
        const request = toSiteSettingsSaveRequest(
            { ...withAbout({ label: ' 새 링크 ', linkId: null }, { isRemoved: true }), profile: { ...VALUES.profile, name: ' 하늘 ' } },
            VERSION,
        )

        expect(request.version).toBe(VERSION)
        expect(request.profile.name).toBe('하늘')
        expect(request.about).toEqual([{ id: null, label: '새 링크', href: LINK.href, icon: 'github', isHide: false }])
    })
})

test('오류 코드를 문구로 바꾸고 한도를 채운다', () => {
    const { errors } = SITE_SETTINGS_LABELS

    expect(getSiteSettingsErrorText(errors, 'profileTooLong', 50)).toBe('50자까지 쓸 수 있습니다')
    expect(getSiteSettingsErrorText(errors, 'profileEmpty')).toBe('값을 입력해 주세요')
    expect(getSiteSettingsErrorText(errors, undefined)).toBeUndefined()
})
