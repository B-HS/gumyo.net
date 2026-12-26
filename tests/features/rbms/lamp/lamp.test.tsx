import { expect, mock, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import ko from '@shared/rbms/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))

const { LampDistribution } = await import('@features/rbms/lamp/lamp-distribution')
const { LampLabel } = await import('@features/rbms/lamp/lamp-label')
const { LampRow } = await import('@features/rbms/lamp/lamp-row')
const { LampStackBar } = await import('@features/rbms/lamp/lamp-stack-bar')

const LAMPS = [
    { lamp: 'Failed', count: 0 },
    { lamp: 'LightAssistEasy', assistGrade: 3, count: 1200 },
    { lamp: 'Max', count: 1 },
] as const

test('막대는 0 인 램프를 그리지 않고 이름에는 모두 적는다', () => {
    render(<LampStackBar lamps={LAMPS} />)
    const bar = screen.getByRole('img', { name: 'FAILED 0, ASSIST HARD 1,200, MAX 1' })

    expect([...bar.children].map((part) => (part instanceof HTMLElement ? part.style.flexGrow : ''))).toEqual(['1200', '1'])
})

test('자동 스크래치의 램프는 보조 등급의 이름과 색이다', () => {
    const { container } = render(<LampLabel lamp='LightAssistEasy' assistGrade={4} />)

    expect(screen.getByText('ASSIST EXHARD')).toBeTruthy()
    expect(container.querySelector('[data-slot=lamp-swatch]')?.getAttribute('style')).toContain('--rbms-lamp-assist-exhard')
})

test('분포는 플레이한 수와 비율, 램프마다의 수를 보인다', () => {
    render(<LampDistribution lamps={LAMPS} played={1201} total={2402} />)

    expect(screen.getByText(ko.pages.lamp.distribution.played)).toBeTruthy()
    expect(screen.getByText('50%')).toBeTruthy()
    expect(
        within(screen.getByRole('list'))
            .getAllByRole('listitem')
            .map(({ textContent }) => textContent),
    ).toEqual(['FAILED0', 'ASSIST HARD1,200', 'MAX1'])
})

test('곡이 없으면 비율은 0% 다', () => {
    render(<LampDistribution lamps={[]} played={0} total={0} />)

    expect(screen.getByText('0%')).toBeTruthy()
})

test('램프가 없는 줄은 자리만 비운다', () => {
    const { container } = render(<LampRow href='/replays/r' title='곡' lamp={null} />)

    expect(container.querySelector('[data-slot=lamp-strip]')).toBeNull()
    expect(screen.getByRole('link', { name: '곡' }).getAttribute('href')).toBe('/replays/r')
})
