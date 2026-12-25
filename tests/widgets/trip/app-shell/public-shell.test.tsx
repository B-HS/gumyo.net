import { describe, expect, mock, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { mockNextIntl } from '@tests/support/next-intl'
import koMessages from '@shared/trip/messages/ko.json'

mockNextIntl(koMessages)
mock.module('@widgets/trip/site-header/trip-site-header', () => ({ TripSiteHeader: () => <header>머리글</header> }))
mock.module('@shared/i18n/navigation', () => ({ Link: 'a' }))

const { PublicShell } = await import('@widgets/trip/app-shell/public-shell')

const renderShell = () => render(<PublicShell>본문</PublicShell>)

describe('PublicShell', () => {
    test('머리글과 바닥글을 본문 밖에 둔다', () => {
        renderShell()

        expect(screen.getByRole('main').textContent).toBe('본문')
        expect(screen.getByRole('banner').textContent).toBe('머리글')
        expect(screen.getByRole('contentinfo').textContent).toContain('Hyunseok Byun')
    })

    test('바닥글의 이름 있는 묶음에 개발자 화면 링크가 있다', () => {
        renderShell()

        expect(screen.getByRole('navigation', { name: '공개 페이지' }).textContent).toBe('개발자 API')
        expect(screen.getByRole('link', { name: '개발자 API' }).getAttribute('href')).toBe('/developers')
    })

    test('제목 막대가 머리글 아래에 붙도록 공개 화면 클래스를 가장 바깥에 둔다', () => {
        const { container } = renderShell()

        expect(container.firstElementChild?.classList.contains('surface-public')).toBe(true)
    })
})
