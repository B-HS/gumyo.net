import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { createBadgeWithId } from '@entities/badge/badge-set/badge-set'
import { BadgeFacts } from '@features/badge/badge-facts/badge-facts'

const BADGE = createBadgeWithId('one', 'ts', 250)
const WARNING = 'Some characters cannot be drawn'

const readFacts = () => screen.getAllByRole('definition').map(({ textContent }) => textContent)

test.each([
    ['漢字', '', WARNING],
    ['Ship 🚀', '', WARNING],
    ['漢字', 'Noto Sans JP', 'Pretendard when the font has none'],
    ['한글 배지', '', 'Drawn with Pretendard'],
    ['カー Ω ж ★ ©', '', 'Pretendard when needed'],
])('%s 와 Google 글꼴 "%s" 의 글자 안내', (text, googleFont, expected) => {
    render(<BadgeFacts badge={{ ...BADGE, text, googleFont }} imageFormat='svg' />)

    expect(readFacts()[1]).toBe(expected)
})

test('글꼴, 아이콘, 그림 크기를 보인다', () => {
    const { rerender } = render(<BadgeFacts badge={BADGE} imageFormat='png-3' />)
    expect(readFacts()).toEqual(['JetBrains Mono, kept on the server', 'Pretendard when needed', 'Built in', '750 × 150 px PNG'])

    rerender(<BadgeFacts badge={{ ...BADGE, font: 'Noto Sans KR', text: '배지', iconUrl: 'https://example.com/a.svg' }} imageFormat='svg' />)
    expect(readFacts()).toEqual(['Noto Sans KR, kept on the server', 'Drawn with Noto Sans KR', 'From example.com', 'SVG'])
})
