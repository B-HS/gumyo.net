import { describe, expect, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { IntroWidget } = await import('@widgets/trip/intro/intro-widget')

const { hero, features, steps, showcase, cta } = ko.intro
const { start, login } = ko.common.actions

describe('IntroWidget', () => {
    test('제목은 h1 하나이고 구역은 기능, 사용 방법, 여행 중 화면, 시작 유도 순서다', () => {
        render(<IntroWidget isEmailVerificationRequired={false} />)

        expect(screen.getByRole('heading', { level: 1 }).getAttribute('aria-label')).toBe(hero.title)
        expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
            features.eyebrow,
            steps.eyebrow,
            showcase.eyebrow,
            cta.title,
        ])
    })

    test('시작하기는 가입, 로그인은 로그인 화면으로 간다', () => {
        render(<IntroWidget isEmailVerificationRequired={false} />)
        const getHrefs = (name: string) => screen.getAllByRole('link', { name }).map((link) => link.getAttribute('href'))

        expect(getHrefs(start)).toEqual(['/signup', '/signup'])
        expect(getHrefs(login)).toEqual(['/login', '/login'])
    })

    test('예시 구역은 끝난 일정과 진행률을 보조기기에도 알린다', () => {
        render(<IntroWidget isEmailVerificationRequired={false} />)
        const section = within(screen.getByRole('region', { name: showcase.eyebrow }))

        expect(section.getAllByRole('listitem').map((item) => item.textContent?.includes(showcase.completed))).toEqual([
            true,
            true,
            true,
            true,
            false,
        ])
        expect(section.getByRole('progressbar', { name: showcase.progressLabel }).getAttribute('aria-valuenow')).toBe('80')
    })

    test('메일 확인이 필요한 서버에서는 인증 없이 가입한다는 안내를 보이지 않는다', () => {
        const { rerender } = render(<IntroWidget isEmailVerificationRequired={false} />)
        expect(screen.getByText(cta.note)).toBeDefined()

        rerender(<IntroWidget isEmailVerificationRequired />)
        expect(screen.queryByText(cta.note)).toBeNull()
    })
})
