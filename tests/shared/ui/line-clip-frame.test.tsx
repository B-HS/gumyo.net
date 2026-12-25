import { expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { LineClipFrame } from '@shared/ui/line-clip-frame'

test('넘친 선을 자르고 남는 높이를 채우며 받은 속성을 그대로 넘긴다', () => {
    const { container } = render(<LineClipFrame data-slot='post-matrix' aria-busy className='bg-background' />)
    const frame = container.querySelector('[data-slot="post-matrix"]')

    expect(['overflow-clip', 'grow', 'min-w-0', 'bg-background'].every((name) => frame?.classList.contains(name))).toBe(true)
    expect(frame?.getAttribute('aria-busy')).toBe('true')
})
