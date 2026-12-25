import { expect, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import { FeatureGrid } from '@features/landing/feature-grid'

test('칸마다 목록 항목 하나이고 자식은 그 칸 안에 놓인다', () => {
    render(
        <FeatureGrid
            items={[
                { id: 'auth', title: '인증', description: '토큰을 만든다', children: <code>Bearer</code> },
                { id: 'scope', title: '권한' },
            ]}
            className='md:grid-cols-2'
        />,
    )
    const [authCell, scopeCell] = screen.getAllByRole('listitem')

    expect(within(authCell).getByText('Bearer').tagName).toBe('CODE')
    expect(within(scopeCell).getByRole('heading', { level: 3 }).textContent).toBe('권한')
    expect(screen.getByRole('list').classList.contains('md:grid-cols-2')).toBe(true)
})
