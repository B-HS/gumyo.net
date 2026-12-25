import { describe, expect, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import en from '@shared/iidx-rank/messages/en.json'
import ja from '@shared/iidx-rank/messages/ja.json'
import ko from '@shared/iidx-rank/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { PrivacyPolicy } = await import('@widgets/iidx-rank/privacy-policy/privacy-policy')

const STORED_NAMES = [
    'better-auth.session_token',
    'better-auth.state',
    'NEXT_LOCALE',
    'sidebar_state',
    'iidx-anonymous-display',
    'iidx:anonymous-display:v1',
    'iidx-rank-theme',
    'iidx:checker-touch-hint:v1',
    'iidx:dashboard-comments-seen:v1:*',
]

describe('개인정보처리방침', () => {
    test.each([
        { locale: 'ko', messages: ko, date: '시행일: 2026년 10월 8일' },
        { locale: 'ja', messages: ja, date: '施行日: 2026年10月8日' },
        { locale: 'en', messages: en, date: 'Effective date: October 8, 2026' },
    ] as const)('$locale 문서는 제목 하나, 절 11개, 표 3개다', ({ locale, messages, date }) => {
        mockNextIntl(messages, locale)
        render(<PrivacyPolicy />)

        expect(screen.getAllByRole('heading', { level: 1 }).map(({ textContent }) => textContent)).toEqual([messages.privacy.title])
        expect(screen.getAllByRole('region')).toHaveLength(11)
        expect(screen.getAllByRole('table')).toHaveLength(3)
        expect(screen.getByText(date).getAttribute('datetime')).toBe('2026-10-08')
    })

    test('저장 이름 표는 실제로 쓰는 이름을 행 머리글로 적는다', () => {
        mockNextIntl(ko)
        render(<PrivacyPolicy />)
        const section = within(screen.getByRole('region', { name: ko.privacy.browserStorage.title }))

        expect(section.getAllByRole('rowheader').map(({ textContent }) => textContent)).toEqual(STORED_NAMES)
        expect(section.getAllByRole('columnheader')).toHaveLength(3)
        expect(section.getByText(/__Secure-/)).toBeDefined()
    })

    test('문의 링크는 메일과 지금 레포의 이슈로 간다', () => {
        mockNextIntl(ko)
        render(<PrivacyPolicy />)
        const links = within(screen.getByRole('region', { name: ko.privacy.contact.title })).getAllByRole('link')

        expect(links.map((link) => [link.getAttribute('href'), link.getAttribute('rel')])).toEqual([
            ['mailto:gumyoincirno@gmail.com', null],
            ['https://github.com/B-HS/gumyo.net/issues', 'noopener noreferrer'],
            ['https://github.com/B-HS/iidx-rank-data-parser/issues', 'noopener noreferrer'],
        ])
    })
})
