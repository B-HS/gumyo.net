import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { SectionMoreLink } from '@shared/ui/section-more-link'

test('보이는 글자와 다른 이름을 줄 수 있고 새 탭 속성이 링크에 붙는다', () => {
    render(<SectionMoreLink variant='cell' href='https://example.com/' label='전체' ariaLabel='글 전체 보기' target='_blank' rel='noopener' />)
    const link = screen.getByRole('link', { name: '글 전체 보기' })

    expect([link.textContent, ...['href', 'target', 'rel'].map((name) => link.getAttribute(name))]).toEqual([
        '전체',
        'https://example.com/',
        '_blank',
        'noopener',
    ])
})
