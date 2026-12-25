import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { PageBar } from '@shared/ui/page-bar'

describe('PageBar', () => {
    test('제목은 h1 이고 본문에 제목이 있으면 제목 요소가 아닌 글자로 바꾼다', () => {
        const { rerender } = render(<PageBar title='글 목록' titleId='page-title' />)
        expect(screen.getByRole('heading', { level: 1, name: '글 목록' }).id).toBe('page-title')

        rerender(<PageBar title='글 목록' titleTag='p' />)
        expect(screen.queryByRole('heading')).toBeNull()
        expect(screen.getByText('글 목록').tagName).toBe('P')
    })

    test('휴대폰의 주 머리로 쓸 때만 위에 붙고 고정 크롬 표시를 갖는다', () => {
        const { container, rerender } = render(<PageBar title='글 목록' />)
        const readBar = () => container.querySelector('[data-slot="page-bar"]')
        expect(readBar()?.hasAttribute('data-sticky-chrome')).toBe(false)
        expect(readBar()?.classList.contains('sticky')).toBe(false)

        rerender(<PageBar title='글 목록' isSticky />)
        expect(readBar()?.getAttribute('data-sticky-chrome')).toBe('header')
        expect(readBar()?.classList.contains('sticky')).toBe(true)
        expect(readBar()?.classList.contains('md:static')).toBe(true)
    })

    test('제목이 없으면 좁은 화면에서 가운데 칸을 비운다', () => {
        const { container, rerender } = render(<PageBar>위치</PageBar>)
        const isHiddenOnMobile = () => container.querySelector('[data-slot="page-bar-content"]')?.classList.contains('max-md:hidden')
        expect(isHiddenOnMobile()).toBe(true)

        rerender(<PageBar title='글 목록'>위치</PageBar>)
        expect(isHiddenOnMobile()).toBe(false)
    })
})
