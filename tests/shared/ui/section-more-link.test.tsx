import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { SectionMoreLink } from '@shared/ui/section-more-link'

test('보이는 글자와 다른 이름을 줄 수 있다', () => {
    render(<SectionMoreLink variant='cell' href='https://example.com/' label='전체' ariaLabel='글 전체 보기' />)
    const link = screen.getByRole('link', { name: '글 전체 보기' })

    expect([link.textContent, link.getAttribute('href')]).toEqual(['전체', 'https://example.com/'])
})
