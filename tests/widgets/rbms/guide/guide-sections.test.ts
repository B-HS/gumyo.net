import { expect, test } from 'bun:test'
import { createTranslator } from 'next-intl'
import ko from '@shared/rbms/messages/ko.json'
import { createGuideAdvancedSections, createGuideSections } from '@widgets/rbms/guide/guide-sections'

const SERVER_URL = 'https://bms.example.test/api'

test('다른 화면이 거는 자리의 이름과 서버의 주소가 들어간다', () => {
    const t = createTranslator({ locale: 'ko', messages: ko, namespace: 'browse.guide' })
    const sections = [...createGuideSections(t, SERVER_URL), ...createGuideAdvancedSections(t, SERVER_URL)]

    expect(sections.map(({ id }) => id)).toEqual([
        'connect',
        'account',
        'ranked',
        'ranking-panel',
        'replay',
        'sync',
        'rivals',
        'api-token',
        'cli-overrides',
    ])
    expect(sections.filter(({ code }) => code?.includes(SERVER_URL)).map(({ id }) => id)).toEqual(['connect', 'api-token', 'cli-overrides'])
})
