import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { LineGrid } from '@shared/ui/line-grid'

test('이름과 열 클래스는 목록이, 바깥 테두리는 틀이 갖는다', () => {
    const { container } = render(
        <LineGrid aria-label='공개 여행' className='md:grid-cols-2' frameClassName='border-b'>
            <li>오사카</li>
        </LineGrid>,
    )
    const list = screen.getByRole('list', { name: '공개 여행' })
    const frame = container.querySelector('[data-slot="line-grid"]')

    expect(list.classList.contains('md:grid-cols-2')).toBe(true)
    expect(list.classList.contains('border-b')).toBe(false)
    expect(frame?.classList.contains('border-b')).toBe(true)
    expect(list.parentElement === frame).toBe(true)
})
