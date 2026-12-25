import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { BarLink } from '@shared/ui/bar-link'

test('자식 링크가 스스로 정한 aria-current 를 덮지 않는다', () => {
    render(
        <BarLink isActive>
            <a href='/article' aria-current='page'>
                글
            </a>
        </BarLink>,
    )

    expect(screen.getByRole('link', { name: '글' }).getAttribute('aria-current')).toBe('page')
})
