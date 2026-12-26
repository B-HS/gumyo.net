import { expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { PageContent } from '@features/rbms/page-content/page-content'

test('같은 화면의 링크가 답을 기다리면 흐려지고 초점을 받을 수 있다', () => {
    const { container } = render(<PageContent>내용</PageContent>)
    const content = container.querySelector<HTMLElement>('[data-slot=page-content]')

    expect(content?.className).toContain('in-[[data-slot=page-frame]:has([data-nav-pending])]:opacity-60')
    expect(content?.tabIndex).toBe(-1)
})
