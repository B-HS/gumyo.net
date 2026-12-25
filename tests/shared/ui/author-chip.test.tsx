import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { AuthorChip } from '@shared/ui/author-chip'

test('문장 안에 놓을 수 있는 요소만 쓰고 이름 자리에 링크를 넣는다', () => {
    const { container, rerender } = render(<AuthorChip name='김하늘' avatarUrl={null} meta={<time dateTime='2026-12-25'>2026.12.25</time>} />)
    expect(container.querySelector('div, p')).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByText('김하늘')).toBeDefined()

    rerender(<AuthorChip name='김하늘' avatarUrl={null} title={<a href='/u/haneul'>김하늘</a>} />)
    expect(screen.getByRole('link', { name: '김하늘' }).getAttribute('href')).toBe('/u/haneul')
})
