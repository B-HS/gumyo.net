import { expect, mock, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import ko from '@shared/rbms/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))

const { DjRankText } = await import('@features/rbms/score/dj-rank-text')
const { ScoreRow } = await import('@features/rbms/score/score-row')

const PLAY = { href: '/charts/a', title: '곡', lamp: 'Hard', exScore: 1234, minBp: 5, playedAt: Date.UTC(2026, 0, 1) } as const

test('램프, EX, BP 와 한국 시각을 보인다', () => {
    render(<ScoreRow {...PLAY} />)
    const text = screen.getByRole('listitem').textContent

    expect(text).toContain('HARD1,234')
    expect(text).toContain('BP 5')
    expect(text).toContain('2026.01.01 09:00')
    expect(text).not.toContain('A-SCR')
    expect(screen.getAllByRole('link')).toHaveLength(1)
})

test('작곡가와 코치의 링크, 자동 스크래치 표시를 더한다', () => {
    render(<ScoreRow {...PLAY} subtitle='아무개' subtitleHref='/players/a' isScratchAuto action={{ href: '/ai/plays/s', label: '코치' }} />)

    expect(screen.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
        ['곡', '/charts/a'],
        ['아무개', '/players/a'],
        ['코치', '/ai/plays/s'],
    ])
    expect(screen.getByTitle(ko.pages.scratchAuto.badgeTitle)).toBeTruthy()
})

test('날짜가 될 수 없는 시각은 줄표로 적는다', () => {
    render(<ScoreRow {...PLAY} playedAt={9e15} />)

    expect(screen.getByRole('listitem').textContent).toContain('—')
})

test('노트 수의 두 배를 만점으로 DJ 등급을 정한다', () => {
    render(<DjRankText exScore={1600} totalNotes={900} />)

    expect(screen.getByText('AAA-')).toBeTruthy()
})
