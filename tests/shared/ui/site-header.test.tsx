import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { SiteHeader } from '@shared/ui/site-header'

test('브랜드와 메뉴만 가로로 스크롤되고 끝 칸은 그 밖에 늘 보인다', () => {
    render(
        <SiteHeader brand={<a href='/'>Sample</a>} end={<button type='button'>계정</button>}>
            <a href='/log'>로그</a>
        </SiteHeader>,
    )
    const header = screen.getByRole('banner')
    const scrollArea = header.querySelector('[data-slot=site-header-scroll]')

    expect(header.dataset.stickyChrome).toBe('header')
    expect(scrollArea?.textContent).toBe('Sample로그')
    expect(screen.getByRole('button', { name: '계정' }).closest('[data-slot=site-header-scroll]')).toBeNull()
})

test('끝 칸이 없으면 그 자리를 그리지 않는다', () => {
    render(<SiteHeader brand='Sample' />)

    expect(screen.getByRole('banner').childElementCount).toBe(1)
})
