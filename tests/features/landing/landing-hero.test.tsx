import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { LandingHero } from '@features/landing/landing-hero'

test('글자 제목은 h1 이 되고 넘긴 제목 요소는 다시 감싸지 않는다', () => {
    const { rerender } = render(<LandingHero title='여행 노트' description='설명' />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('여행 노트')

    rerender(<LandingHero title={<h1 aria-label='여행 노트'>여행</h1>} description='설명' />)
    expect(screen.getAllByRole('heading').map((heading) => heading.getAttribute('aria-label'))).toEqual(['여행 노트'])
})

test('표식, 한 줄 소개, 버튼이 없으면 빈 요소를 남기지 않는다', () => {
    const { container } = render(<LandingHero title='여행 노트' description='설명' />)

    expect([...container.querySelectorAll('p')].map((element) => element.textContent)).toEqual(['설명'])
    expect(container.querySelector('section > div:last-child')).toBeNull()
})
