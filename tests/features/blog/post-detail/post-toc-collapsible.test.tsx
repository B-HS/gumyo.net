import { expect, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { PostTocCollapsible } from '@features/blog/post-detail/post-toc-collapsible.client'

const ITEMS = [
    { id: 'start', text: '시작', level: 3 },
    { id: 'detail', text: '자세히', level: 4 },
]

test('폭만으로 숨기지 않아 넓은 터치 화면에서도 보인다', () => {
    const { container } = render(<PostTocCollapsible items={ITEMS} />)
    const classNames = [...(container.querySelector('[data-slot="post-toc"]')?.classList ?? [])]

    expect(classNames).toContain('lg:not-pointer-coarse:hidden')
    expect(classNames).not.toContain('lg:hidden')
})

test('펼치면 제목마다 본문으로 가는 링크가 있다', () => {
    render(<PostTocCollapsible items={ITEMS} />)
    fireEvent.click(screen.getByRole('button', { name: /목차/ }))

    expect(screen.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
        ['시작', '#start'],
        ['자세히', '#detail'],
    ])
})

test('제목이 하나뿐이면 그리지 않는다', () => {
    const { container } = render(<PostTocCollapsible items={ITEMS.slice(0, 1)} />)

    expect(container.innerHTML).toBe('')
})
