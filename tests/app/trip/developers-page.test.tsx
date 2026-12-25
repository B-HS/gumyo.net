import { describe, expect, mock, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { mockNextIntl } from '@tests/support/next-intl'
import koMessages from '@shared/trip/messages/ko.json'

mockNextIntl(koMessages)
mock.module('@shared/i18n/navigation', () => ({ Link: 'a' }))

const { default: DevelopersPage } = await import('@app/sites/trip/[locale]/(public)/developers/page')

describe('DevelopersPage', () => {
    test('개발자 포털에서 토큰 관리와 로그인, OpenAPI 문서로 갈 수 있다', () => {
        render(<DevelopersPage />)

        expect(screen.getByRole('link', { name: 'API 토큰 관리' }).getAttribute('href')).toBe('/settings/api')
        expect(screen.getByRole('link', { name: '시작하기' }).getAttribute('href')).toBe('/login')
        expect(screen.getByRole('link', { name: 'OpenAPI 보기' }).getAttribute('href')).toBe('/api/v1/openapi.json')
    })

    test('명령 예시는 운영 주소와 자리 표시 토큰을 쓰고 복사할 수 있다', () => {
        const { container } = render(<DevelopersPage />)

        const example = container.querySelector('pre')?.textContent
        expect(example).toContain('curl https://trip.gumyo.net/api/v1/trips')
        expect(example).toContain('Bearer trip_pat_REDACTED')
        expect(screen.getByRole('button', { name: '코드 복사' })).toBeTruthy()
    })

    test('셸이 main 을 그리므로 화면 안에 main 을 두지 않는다', () => {
        render(<DevelopersPage />)

        expect(screen.queryByRole('main')).toBeNull()
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    })
})
