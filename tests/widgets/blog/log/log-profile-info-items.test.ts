import { expect, test } from 'bun:test'
import { DEFAULT_SITE_PROFILE } from '@entities/site-settings/site-settings.constant'
import { buildLogProfileInfoItems } from '@widgets/blog/log/log-profile-info-items'

const GITHUB_HREF = 'https://github.com/example'

const readItems = (settings: Parameters<typeof buildLogProfileInfoItems>[0]) =>
    buildLogProfileInfoItems(settings).map(({ id, value, href }) => [id, value, href])

test('직함, 시작한 날, GitHub, 위치를 차례로 만들고 날짜는 점으로 나눈다', () => {
    const profile = { ...DEFAULT_SITE_PROFILE, roleLabel: '개발자', startedOn: '2024-03-01', location: '서울' }

    expect(readItems({ profile, githubHref: GITHUB_HREF })).toEqual([
        ['role', '개발자', undefined],
        ['started', '2024.03.01', undefined],
        ['github', GITHUB_HREF, GITHUB_HREF],
        ['location', '서울', undefined],
    ])
})

test('값이 없는 칸은 만들지 않는다', () => {
    const profile = { ...DEFAULT_SITE_PROFILE, roleLabel: '개발자', startedOn: null, location: '' }

    expect(readItems({ profile, githubHref: null })).toEqual([['role', '개발자', undefined]])
})
