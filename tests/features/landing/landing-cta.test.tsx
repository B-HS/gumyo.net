import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { LandingCta } from '@features/landing/landing-cta'

test('구역의 이름은 h2 제목이고 버튼과 안내가 그 안에 있다', () => {
    render(<LandingCta title='시작해 보세요' description='설명' note='안내' actions={<a href='/signup'>가입</a>} />)
    const section = screen.getByRole('region', { name: '시작해 보세요' })

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('시작해 보세요')
    expect(section.contains(screen.getByRole('link', { name: '가입' }))).toBe(true)
    expect(section.contains(screen.getByText('안내'))).toBe(true)
})
