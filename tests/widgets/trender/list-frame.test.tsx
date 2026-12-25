import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { ListFrame } from '@widgets/trender/list-frame/list-frame'

test('거르기가 바쁠 때만 목록을 흐리고, 목록 안의 대기 표시는 보지 않는다', () => {
    render(<ListFrame filters={<p>거르기</p>}>목록</ListFrame>)
    const content = screen.getByText('목록')
    const busyClasses = content.className.split(' ').filter((name) => name.includes('aria-busy'))

    expect(busyClasses).toEqual(['peer-has-[[aria-busy=true]]/filters:opacity-60'])
    expect(content.previousElementSibling?.classList.contains('peer/filters')).toBe(true)
    expect(content.previousElementSibling?.textContent).toBe('거르기')
})
