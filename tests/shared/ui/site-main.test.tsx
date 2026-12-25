import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { SiteMain } from '@shared/ui/site-main'

test('배치 클래스는 안쪽 틀에, 나머지 속성은 main 에 붙는다', () => {
    render(
        <SiteMain id='content' className='gap-4'>
            본문
        </SiteMain>,
    )
    const main = screen.getByRole('main')

    expect([main.id, main.classList.contains('gap-4')]).toEqual(['content', false])
    expect(screen.getByText('본문').classList.contains('gap-4')).toBe(true)
})
