import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

test('속성과 ref 는 스크롤되는 요소에, className 은 바깥 틀에 간다', () => {
    const viewportRef = createRef<HTMLDivElement>()
    const { container } = render(
        <ScrollFrame viewportRef={viewportRef} role='log' aria-label='기록' className='max-h-72' contentClassName='p-4'>
            내용
        </ScrollFrame>,
    )
    const viewport = screen.getByRole('log', { name: '기록' })

    expect(viewportRef.current === viewport).toBe(true)
    expect(viewport.classList.contains('overflow-y-auto')).toBe(true)
    expect(container.firstElementChild?.classList.contains('max-h-72')).toBe(true)
    expect(viewport.childElementCount).toBe(1)
    expect(viewport.firstElementChild?.classList.contains('p-4')).toBe(true)
})

test('막대는 스크롤되는 요소의 밖에 하나만 그린다', () => {
    render(
        <ScrollFrame role='log' orientation='horizontal'>
            내용
        </ScrollFrame>,
    )
    const viewport = screen.getByRole('log')

    expect(viewport.classList.contains('overflow-x-auto')).toBe(true)
    expect(viewport.querySelector('[data-slot=scrollbar]')).toBeNull()
    expect(viewport.nextElementSibling?.querySelector('[data-slot=virtual-scroll-track-x]')).not.toBeNull()
    expect(viewport.nextElementSibling?.querySelector('[data-slot=virtual-scroll-track-y]')).toBeNull()
})
