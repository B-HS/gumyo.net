import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { UserIdentity } from '@shared/ui/user-identity'

const USER = { name: '김하늘', avatarUrl: null }

describe('UserIdentity', () => {
    test('이름 자리에 제목이나 링크를 넣을 수 있다', () => {
        const { rerender } = render(<UserIdentity {...USER} />)
        expect(screen.getByText('김하늘').tagName).toBe('SPAN')

        rerender(<UserIdentity {...USER} title={<h2>김하늘</h2>} />)
        expect(screen.getAllByText('김하늘')).toHaveLength(1)
        expect(screen.getByRole('heading', { level: 2, name: '김하늘' })).toBeDefined()
    })

    test('이름 링크를 행 크기로 넓힐 수 있게 바깥에 기준 위치를 두지 않는다', () => {
        const { container } = render(
            <UserIdentity {...USER} title={<a href='/u/haneul'>김하늘</a>} badge={<span>공개</span>} description='haneul@example.com' />,
        )

        expect(container.querySelectorAll('.relative:not([data-slot="user-avatar"])')).toHaveLength(0)
    })
})
